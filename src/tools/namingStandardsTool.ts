import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { getNamingConfigSummary, setGlobalProfile, setWorkspaceProfile, getActiveProfile } from '../services/naming/profileStore.js';
import { listProfileIds, defaultProfile } from '../services/naming/profileRegistry.js';
import { validateTree } from '../services/naming/validateNaming.js';
import { buildNormalizePlan, formatNormalizePlan } from '../services/naming/normalizePlan.js';
import { buildRenumberPlan } from '../services/naming/renumberFolders.js';
import { applyRenameBatch } from '../services/naming/renameBatch.js';
import { findReferenceUpdates, applyReferenceUpdates } from '../services/naming/referenceIntegrity.js';
import { suggestName } from '../services/namingService.js';
import { suggestFileNameWithProfile, suggestFolderNameWithProfile } from '../services/naming/profileRegistry.js';
import { extractDocumentContent } from '../services/extractService.js';
import { suggestNameFromContent } from '../services/contentNamingService.js';
import { requireExecute } from '../utils/confirm.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

const profileIdSchema = z.enum([
  'professional',
  'kebab-case',
  'snake_case',
  'title-case',
  'original',
  'custom',
]);

export function registerNamingStandardsTools(server: McpServer): void {
  server.tool(FO.TOOLS.NAMING_GET.NAME, FO.TOOLS.NAMING_GET.DESCRIPTION, {}, async () => {
    try {
      const summary = getNamingConfigSummary();
      return toolText(
        [
          `Global config: ${summary.globalPath}`,
          `Workspace override: ${summary.workspacePath}`,
          `Active profile: ${summary.active.id}`,
          `Available: ${listProfileIds().join(', ')}`,
          '',
          JSON.stringify(summary.active, null, 2),
        ].join('\n'),
      );
    } catch (error) {
      return toolError(error);
    }
  });

  server.tool(
    FO.TOOLS.NAMING_SET.NAME,
    FO.TOOLS.NAMING_SET.DESCRIPTION,
    {
      scope: z.enum(['global', 'workspace']).describe('global default or workspace override'),
      profileId: profileIdSchema,
      properNouns: z.array(z.string()).optional(),
      useMtimeForDate: z.boolean().optional(),
      customFileTemplate: z.string().optional(),
      customFolderTemplate: z.string().optional(),
      root: z.string().optional().describe('Workspace root for workspace scope'),
    },
    async ({ scope, profileId, properNouns, useMtimeForDate, customFileTemplate, customFolderTemplate, root }) => {
      try {
        const patch = {
          properNouns,
          useMtimeForDate,
          customFileTemplate,
          customFolderTemplate,
        };
        if (scope === 'global') {
          setGlobalProfile(profileId, { ...defaultProfile(profileId), ...patch, id: profileId });
          return toolText(`Global default profile set to ${profileId}`);
        }
        const abs = root ? resolvePath(root) : resolvePath('.');
        const file = setWorkspaceProfile({ profileId, profile: patch }, abs);
        return toolText(`Workspace profile ${profileId} saved: ${file}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.NAMING_PREVIEW.NAME,
    FO.TOOLS.NAMING_PREVIEW.DESCRIPTION,
    {
      paths: z.union([z.string(), z.array(z.string()).min(1)]),
      profileId: profileIdSchema.optional(),
      folders: z.boolean().optional().describe('Treat paths as folder titles under parent'),
    },
    async ({ paths, profileId, folders }) => {
      try {
        const profile = profileId
          ? { ...defaultProfile(profileId), id: profileId }
          : getActiveProfile();
        const list = (Array.isArray(paths) ? paths : [paths]).map(resolvePath);
        const lines: string[] = [];
        for (const p of list) {
          if (folders) {
            const parent = path.dirname(p);
            const title = path.basename(p);
            const suggested = suggestFolderNameWithProfile(parent, title, profile);
            lines.push(`Folder: ${title}\n  → ${suggested}`);
          } else {
            let text: string | undefined;
            try {
              const ext = path.extname(p).toLowerCase();
              if (['.txt', '.md', '.pdf', '.docx'].includes(ext)) {
                text = (await extractDocumentContent(p, 6000)).text;
              }
            } catch {
              /* skip */
            }
            const suggested = suggestFileNameWithProfile(p, profile, text);
            lines.push(`${p}\n  → ${suggested}`);
          }
        }
        return toolText(lines.join('\n\n'));
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.VALIDATE_NAMES.NAME,
    FO.TOOLS.VALIDATE_NAMES.DESCRIPTION,
    {
      root: z.string().optional(),
      profileId: profileIdSchema.optional(),
    },
    async ({ root, profileId }) => {
      try {
        const abs = root ? resolvePath(root) : resolvePath('.');
        const profile = profileId ? { ...defaultProfile(profileId), id: profileId } : getActiveProfile(abs);
        const issues = validateTree(abs, profile).filter((i) => i.kind !== 'already-correct');
        if (!issues.length) return toolText(`All checked paths conform (${profile.id}) under ${abs}`);
        const lines = issues.slice(0, 200).map((i) => `[${i.severity}] ${i.kind}: ${i.path}\n  ${i.message}`);
        return toolText(`Issues: ${issues.length}\n\n${lines.join('\n\n')}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.NORMALIZE_NAMES.NAME,
    FO.TOOLS.NORMALIZE_NAMES.DESCRIPTION,
    {
      root: z.string().optional(),
      recursive: z.boolean().optional(),
      topLevelOnly: z
        .boolean()
        .optional()
        .describe('Only rename immediate child folders; do not recurse or rename files'),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
      updateReferences: z.boolean().optional(),
    },
    async ({ root, recursive, topLevelOnly, dryRun, confirm, updateReferences }) => {
      try {
        const abs = root ? resolvePath(root) : resolvePath('.');
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const plan = await buildNormalizePlan(abs, {
          recursive: topLevelOnly ? false : (recursive ?? true),
          topLevelOnly: topLevelOnly ?? false,
        });
        let refText = '';
        if (plan.renames.length) {
          const { updates, unsupported } = findReferenceUpdates(abs, plan.renames);
          refText = `\n\nReference updates (preview):\n${updates
            .slice(0, 50)
            .map((u) => `  ${u.file}: ${u.oldRef} → ${u.newRef}`)
            .join('\n')}\nUnsupported/broken: ${unsupported.length}`;
          if (!canExecute) {
            return toolText(`${formatNormalizePlan(plan)}${refText}`);
          }
          applyRenameBatch(plan.renames);
          if (updateReferences) {
            applyReferenceUpdates(updates, false);
          }
          return toolText(`Applied ${plan.renames.length} renames.\n${formatNormalizePlan(plan)}${refText}`);
        }
        return toolText(formatNormalizePlan(plan));
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.RENAME_FILES.NAME,
    FO.TOOLS.RENAME_FILES.DESCRIPTION,
    {
      paths: z.union([z.string(), z.array(z.string()).min(1)]),
      recursive: z.boolean().optional(),
      fromContent: z.boolean().optional(),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
    },
    async ({ paths, recursive, fromContent, dryRun, confirm }) => {
      try {
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const seeds = (Array.isArray(paths) ? paths : [paths]).map(resolvePath);
        const targets: string[] = [];
        function collect(dirOrFile: string) {
          if (!fs.existsSync(dirOrFile)) return;
          const st = fs.statSync(dirOrFile);
          if (st.isFile()) {
            targets.push(dirOrFile);
            return;
          }
          if (!recursive) return;
          for (const ent of fs.readdirSync(dirOrFile, { withFileTypes: true })) {
            if (ent.name.startsWith('.')) continue;
            collect(path.join(dirOrFile, ent.name));
          }
        }
        for (const s of seeds) collect(s);

        const renames: { from: string; to: string }[] = [];
        for (const file of targets) {
          if (!fs.statSync(file).isFile()) continue;
          const profile = getActiveProfile(path.dirname(file));
          let suggested: string;
          if (fromContent) {
            const r = await suggestNameFromContent(file, false);
            suggested = r.suggested;
          } else {
            suggested = suggestName(file, false, undefined, profile).suggested;
          }
          if (suggested !== path.basename(file)) {
            renames.push({ from: file, to: path.join(path.dirname(file), suggested) });
          }
        }
        const preview = renames
          .slice(0, 100)
          .map((r) => `  ${path.basename(r.from)} → ${path.basename(r.to)}`)
          .join('\n');
        if (!canExecute) {
          return toolText(`DRY RUN — ${renames.length} file(s)\n${preview}`);
        }
        applyRenameBatch(renames);
        return toolText(`Renamed ${renames.length} file(s)\n${preview}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.RENAME_FOLDERS.NAME,
    FO.TOOLS.RENAME_FOLDERS.DESCRIPTION,
    {
      parentDir: z.string(),
      recursive: z.boolean().optional(),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
    },
    async ({ parentDir, recursive, dryRun, confirm }) => {
      try {
        const parent = resolvePath(parentDir);
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const profile = getActiveProfile(parent);
        const ops: { from: string; to: string }[] = [];
        function processDir(dir: string) {
          const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.'));
          for (const ent of entries) {
            const full = path.join(dir, ent.name);
            const suggested = suggestFolderNameWithProfile(dir, ent.name, profile);
            if (suggested !== ent.name) {
              ops.push({ from: full, to: path.join(dir, suggested) });
            }
            if (recursive) processDir(full);
          }
        }
        processDir(parent);
        const preview = ops.map((o) => `  ${path.basename(o.from)} → ${path.basename(o.to)}`).join('\n');
        if (!canExecute) return toolText(`DRY RUN — ${ops.length} folder(s)\n${preview}`);
        applyRenameBatch(ops);
        return toolText(`Renamed ${ops.length} folder(s)\n${preview}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  server.tool(
    FO.TOOLS.RENUMBER_FOLDERS.NAME,
    FO.TOOLS.RENUMBER_FOLDERS.DESCRIPTION,
    {
      parentDir: z.string(),
      dryRun: z.boolean().optional(),
      confirm: z.boolean().optional(),
    },
    async ({ parentDir, dryRun, confirm }) => {
      try {
        const parent = resolvePath(parentDir);
        const { canExecute } = requireExecute(dryRun ?? env.FO_DRY_RUN_DEFAULT, confirm);
        const profile = getActiveProfile(parent);
        const ops = buildRenumberPlan(parent, profile);
        const preview = ops.map((o) => `  ${path.basename(o.from)} → ${path.basename(o.to)}`).join('\n');
        if (!canExecute) return toolText(`DRY RUN — ${ops.length} renumber(s)\n${preview}`);
        applyRenameBatch(ops);
        return toolText(`Renumbered ${ops.length} folder(s)\n${preview}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );
}