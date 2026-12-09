import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../../config/fileOrganizer.config.js';
import { applyOrganizePlan, buildOrganizePlan, type OrganizeStrategy } from '../organizeService.js';
import { ensureWorkspaceForPath } from '../workspaceService.js';
import { buildFolderTreeText, folderTreeToMarkdown } from './folderTreeIndex.js';
import { resolveHtmlOutputDir } from './htmlPaths.js';
import {
  ensureMarkdownHtmlLink,
  publishDocPortal,
  type PublishResult,
} from './publishDocs.js';

export type OrganizeWorkspaceOptions = {
  strategy?: OrganizeStrategy;
  recursiveOrganize?: boolean;
  convertTxt?: boolean;
  removeTxtAfterConvert?: boolean;
  openInSublime?: boolean;
  dryRun?: boolean;
};

export type OrganizeWorkspaceResult = {
  root: string;
  dryRun: boolean;
  plannedMoves: number;
  movedFiles: number;
  indexPath: string;
  openedInSublime?: boolean;
  publishResult?: PublishResult;
};

const WALK_SKIP = new Set([
  ...FO.SKIP_DIR_NAMES,
  FO.DOC_PORTAL.HTML_DIR_PLAIN,
  FO.DOC_PORTAL.HTML_DIR_NUMBERED,
  FO.DOC_PORTAL.ASSETS_SUBDIR,
]);

function addBrowserLinksToAllMarkdown(root: string): void {
  const layout = resolveHtmlOutputDir(root);
  const stack: string[] = [root];
  while (stack.length) {
    const dir = stack.pop()!;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name.startsWith('.')) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!WALK_SKIP.has(ent.name)) stack.push(full);
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.md')) {
        ensureMarkdownHtmlLink(full, root, layout);
      }
    }
  }
}

export function organizeWorkspaceEndToEnd(
  workspaceRoot: string,
  options: OrganizeWorkspaceOptions = {},
): OrganizeWorkspaceResult {
  const root = path.resolve(workspaceRoot);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    throw new Error(`Directory does not exist: ${root}`);
  }

  const strategy: OrganizeStrategy = options.strategy ?? 'professional';
  const plan = buildOrganizePlan(root, strategy, options.recursiveOrganize ?? false);
  // Keep root-level index .md files in place.
  plan.operations = plan.operations.filter(
    (op) => path.basename(op.from) !== FO.DOC_PORTAL.DOCUMENT_INDEX,
  );

  const indexPath = path.join(root, FO.DOC_PORTAL.DOCUMENT_INDEX);
  if (options.dryRun) {
    return {
      root,
      dryRun: true,
      plannedMoves: plan.operations.length,
      movedFiles: 0,
      indexPath,
    };
  }

  ensureWorkspaceForPath(root, true);

  let movedFiles = 0;
  if (plan.operations.length > 0) {
    applyOrganizePlan(plan);
    movedFiles = plan.operations.length;
  }

  const treeTitle = `${path.basename(root)} — Document Index`;
  const treeText = buildFolderTreeText(root);
  const indexMd = folderTreeToMarkdown(treeTitle, treeText);
  fs.writeFileSync(indexPath, indexMd, 'utf8');

  publishDocPortal(root, {
    convertTxt: options.convertTxt ?? true,
    removeTxtAfterConvert: options.removeTxtAfterConvert ?? false,
    recursive: true,
  });

  addBrowserLinksToAllMarkdown(root);

  const publishResult = publishDocPortal(root, {
    convertTxt: false,
    recursive: true,
  });

  let openedInSublime = false;
  if (options.openInSublime) {
    const sublExe =
      process.platform === 'win32'
        ? 'C:\\Program Files\\Sublime Text\\subl.exe'
        : 'subl';
    try {
      execFile(sublExe, [indexPath], { windowsHide: true }, () => {});
      openedInSublime = true;
    } catch {
      openedInSublime = false;
    }
  }

  return {
    root,
    dryRun: false,
    plannedMoves: plan.operations.length,
    movedFiles,
    indexPath,
    openedInSublime,
    publishResult,
  };
}
