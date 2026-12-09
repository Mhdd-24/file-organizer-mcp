import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { buildFolderTreeText, folderTreeToMarkdown } from '../services/docPortal/folderTreeIndex.js';
import {
  ensureMarkdownHtmlLink,
  formatPublishResult,
  publishDocPortal,
} from '../services/docPortal/publishDocs.js';
import { organizeWorkspaceEndToEnd } from '../services/docPortal/organizeWorkspace.js';
import { resolveHtmlOutputDir } from '../services/docPortal/htmlPaths.js';
import { listWorkspaces } from '../services/workspaceService.js';
import { requireExecute } from '../utils/confirm.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerDocPortalTools(server: McpServer): void {
  server.tool(
    FO.TOOLS.PUBLISH_DOCS.NAME,
    FO.TOOLS.PUBLISH_DOCS.DESCRIPTION,
    {
      root: z.string().optional().describe('Workspace folder (default: active WORKDIR)'),
      convertTxt: z.boolean().optional().describe('Convert .txt files to .md first (default true)'),
      removeTxtAfterConvert: z
        .boolean()
        .optional()
        .describe('Delete .txt after successful .md write (default false)'),
      recursive: z.boolean().optional().describe('Include nested folders (default true)'),
      addBrowserLinks: z
        .boolean()
        .optional()
        .describe('Append ## View in browser section to each .md (default false)'),
      allWorkspaces: z
        .boolean()
        .optional()
        .describe('Run publish for every registered workspace (ignores root)'),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
    },
    async ({
      root,
      convertTxt,
      removeTxtAfterConvert,
      recursive,
      addBrowserLinks,
      allWorkspaces,
      dryRun,
      confirm,
    }) => {
      try {
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const roots = allWorkspaces
          ? listWorkspaces().map((w) => w.path)
          : [root ? resolvePath(root) : resolvePath('.')];

        const previews: string[] = [];
        for (const abs of roots) {
          if (!fs.existsSync(abs)) {
            previews.push(`Skip (missing): ${abs}`);
            continue;
          }
          if (!canExecute) {
            const layout = resolveHtmlOutputDir(abs);
            previews.push(`DRY RUN — would publish ${abs} → ${layout.absDir}`);
            continue;
          }
          const result = publishDocPortal(abs, {
            convertTxt: convertTxt ?? true,
            removeTxtAfterConvert: removeTxtAfterConvert ?? false,
            recursive: recursive ?? true,
          });
          if (addBrowserLinks) {
            const layout = resolveHtmlOutputDir(abs);
            const stack: string[] = [abs];
            while (stack.length) {
              const dir = stack.pop()!;
              for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, ent.name);
                if (ent.isDirectory()) {
                  if (
                    !FO.SKIP_DIR_NAMES.has(ent.name) &&
                    ent.name !== FO.DOC_PORTAL.HTML_DIR_PLAIN &&
                    ent.name !== FO.DOC_PORTAL.HTML_DIR_NUMBERED
                  ) {
                    stack.push(full);
                  }
                } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.md')) {
                  ensureMarkdownHtmlLink(full, abs, layout);
                }
              }
            }
            publishDocPortal(abs, { convertTxt: false, recursive: recursive ?? true });
          }
          previews.push(formatPublishResult(result));
        }
        return toolText(previews.join('\n\n---\n\n'));
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.WRITE_FOLDER_INDEX.NAME,
    FO.TOOLS.WRITE_FOLDER_INDEX.DESCRIPTION,
    {
      root: z.string().optional(),
      title: z.string().optional().describe('H1 title for the index markdown'),
      outputName: z
        .string()
        .optional()
        .describe('Output .md filename (default: 00 - Document Index.md)'),
      publishHtml: z
        .boolean()
        .optional()
        .describe('After write, refresh html/ portal for this root (default true)'),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
    },
    async ({ root, title, outputName, publishHtml, dryRun, confirm }) => {
      try {
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const abs = root ? resolvePath(root) : resolvePath('.');
        const outName = outputName ?? FO.DOC_PORTAL.DOCUMENT_INDEX;
        const outPath = path.join(abs, outName.endsWith('.md') ? outName : `${outName}.md`);
        const treeTitle = title ?? `${path.basename(abs)} — Document Index`;
        const treeText = buildFolderTreeText(abs);
        const md = folderTreeToMarkdown(treeTitle, treeText, `${path.basename(outPath, '.md')}.txt`);

        if (!canExecute) {
          return toolText(`DRY RUN — would write ${outPath}\n\n${md.slice(0, 1200)}…`);
        }
        fs.writeFileSync(outPath, md, 'utf8');
        let extra = '';
        if (publishHtml !== false) {
          const result = publishDocPortal(abs, { convertTxt: false });
          extra = `\n\n${formatPublishResult(result)}`;
        }
        return toolText(`Wrote ${outPath}${extra}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.ORGANIZE_WORKSPACE.NAME,
    FO.TOOLS.ORGANIZE_WORKSPACE.DESCRIPTION,
    {
      root: z.string().describe('Absolute path to the directory to organize and publish'),
      strategy: z
        .enum(['professional', 'category', 'extension', 'hierarchy'])
        .optional()
        .describe('Organization strategy (default: professional)'),
      recursiveOrganize: z
        .boolean()
        .optional()
        .describe('Organize files in nested folders too (default: false)'),
      convertTxt: z.boolean().optional().describe('Convert .txt files to .md (default: true)'),
      removeTxtAfterConvert: z
        .boolean()
        .optional()
        .describe('Remove .txt after .md conversion (default: false)'),
      openInSublime: z
        .boolean()
        .optional()
        .describe('Open the generated 00 - Document Index.md in Sublime Text (default: false)'),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
    },
    async ({
      root,
      strategy,
      recursiveOrganize,
      convertTxt,
      removeTxtAfterConvert,
      openInSublime,
      dryRun,
      confirm,
    }) => {
      try {
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const abs = resolvePath(root);
        const res = organizeWorkspaceEndToEnd(abs, {
          strategy,
          recursiveOrganize,
          convertTxt,
          removeTxtAfterConvert,
          openInSublime,
          dryRun: !canExecute,
        });
        if (res.dryRun) {
          return toolText(
            `DRY RUN — ${res.root}\nPlanned file moves: ${res.plannedMoves}\nWould write: ${res.indexPath}\nWould publish: ${path.join(res.root, FO.DOC_PORTAL.HTML_DIR_PLAIN)}`,
          );
        }
        return toolText(
          [
            `Organized workspace: ${res.root}`,
            `Files moved: ${res.movedFiles}`,
            `Document index: ${res.indexPath}`,
            res.publishResult ? formatPublishResult(res.publishResult) : '',
          ]
            .filter(Boolean)
            .join('\n'),
        );
      } catch (error) {
        return toolError(error);
      }
    },
  );
}