import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../../config/fileOrganizer.config.js';

const SKIP = new Set([...FO.SKIP_DIR_NAMES, FO.DOC_PORTAL.HTML_DIR_PLAIN, FO.DOC_PORTAL.HTML_DIR_NUMBERED]);

export function buildFolderTreeText(
  root: string,
  options: { maxDepth?: number; generatedIso?: string } = {},
): string {
  const maxDepth = options.maxDepth ?? 12;
  const generated = options.generatedIso ?? new Date().toISOString();
  const rootNorm = path.resolve(root);
  const lines: string[] = [
    `${path.basename(rootNorm)} — Document Index`,
    `Generated: ${generated}`,
    `Root: ${rootNorm}`,
    '',
  ];

  function walk(dir: string, prefix: string, depth: number) {
    if (depth > maxDepth) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      if (SKIP.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        lines.push(`${prefix}${ent.name}/`);
        walk(full, `${prefix}  `, depth + 1);
      } else if (ent.isFile()) {
        lines.push(`${prefix}${ent.name}`);
      }
    }
  }

  walk(rootNorm, '  ', 0);
  return lines.join('\n');
}

export function folderTreeToMarkdown(treeTitle: string, treeText: string, sourceLabel?: string): string {
  const lines = [`# ${treeTitle}`, ''];
  if (sourceLabel) {
    lines.push(`> **Source:** converted from \`${sourceLabel}\``, '');
  }
  lines.push('## Original content (preserved)', '', '```text', treeText, '```', '');
  return lines.join('\n');
}