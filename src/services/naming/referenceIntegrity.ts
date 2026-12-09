import fs from 'node:fs';
import path from 'node:path';
import type { ReferenceUpdate, RenameOp } from './types.js';

const MD_LINK = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
const HTML_HREF = /\bhref\s*=\s*["']([^"']+)["']/gi;
const JSON_PATH = /"(?:path|file|href|link)"\s*:\s*"([^"]+)"/gi;

export function findReferenceUpdates(
  root: string,
  renames: RenameOp[],
  options: { maxFiles?: number } = {},
): { updates: ReferenceUpdate[]; unsupported: string[] } {
  const updates: ReferenceUpdate[] = [];
  const unsupported: string[] = [];
  const map = new Map<string, string>();
  for (const r of renames) {
    map.set(normalizeKey(r.from), r.to);
    map.set(normalizeKey(path.basename(r.from)), path.basename(r.to));
    const relFrom = path.relative(root, r.from);
    const relTo = path.relative(root, r.to);
    if (!relFrom.startsWith('..')) map.set(relFrom.replace(/\\/g, '/'), relTo.replace(/\\/g, '/'));
  }

  let scanned = 0;
  const max = options.maxFiles ?? 5000;

  function scanFile(file: string) {
    if (scanned >= max) return;
    const ext = path.extname(file).toLowerCase();
    if (!['.md', '.html', '.htm', '.json'].includes(ext)) return;
    scanned += 1;
    let text: string;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      unsupported.push(file);
      return;
    }

    const lines = text.split('\n');
    if (ext === '.md') {
      lines.forEach((line, i) => {
        for (const m of line.matchAll(MD_LINK)) {
          const ref = m[2];
          const next = resolveRefUpdate(ref, map, root, file);
          if (next && next !== ref) {
            updates.push({ file, line: i + 1, oldRef: ref, newRef: next, format: 'markdown' });
          } else if (ref.startsWith('http') || ref.startsWith('#')) {
            /* external */
          } else if (!map.has(normalizeKey(ref)) && looksRelative(ref)) {
            unsupported.push(`${file}:${i + 1} broken? ${ref}`);
          }
        }
      });
    } else if (ext === '.html' || ext === '.htm') {
      let m: RegExpExecArray | null;
      const re = new RegExp(HTML_HREF.source, HTML_HREF.flags);
      while ((m = re.exec(text)) !== null) {
        const ref = m[1];
        const next = resolveRefUpdate(ref, map, root, file);
        if (next && next !== ref) {
          updates.push({ file, oldRef: ref, newRef: next, format: 'html' });
        }
      }
    } else if (ext === '.json') {
      let m: RegExpExecArray | null;
      const re = new RegExp(JSON_PATH.source, JSON_PATH.flags);
      while ((m = re.exec(text)) !== null) {
        const ref = m[1];
        const next = resolveRefUpdate(ref, map, root, file);
        if (next && next !== ref) {
          updates.push({ file, oldRef: ref, newRef: next, format: 'json' });
        }
      }
    }
  }

  walk(root, scanFile);
  if (scanned >= max) {
    unsupported.push(`Reference scan truncated at ${max} files`);
  }
  return { updates, unsupported: [...new Set(unsupported)].slice(0, 100) };
}

function walk(dir: string, fileCb: (f: string) => void) {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    if (ent.name.startsWith('.file-organizer')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, fileCb);
    else fileCb(full);
  }
}

function normalizeKey(p: string): string {
  return p.replace(/\\/g, '/').toLowerCase();
}

function looksRelative(ref: string): boolean {
  return !ref.startsWith('http') && !ref.startsWith('data:');
}

function resolveRefUpdate(
  ref: string,
  map: Map<string, string>,
  root: string,
  fromFile: string,
): string | undefined {
  const key = normalizeKey(ref);
  if (map.has(key)) {
    const abs = map.get(key)!;
    if (ref.includes('/') || ref.includes('\\')) {
      return path.relative(path.dirname(fromFile), abs).replace(/\\/g, '/');
    }
    return path.basename(abs);
  }
  const abs = path.resolve(path.dirname(fromFile), ref);
  if (map.has(normalizeKey(abs))) {
    const target = map.get(normalizeKey(abs))!;
    return path.relative(path.dirname(fromFile), target).replace(/\\/g, '/');
  }
  const rel = path.relative(root, abs);
  if (!rel.startsWith('..') && map.has(normalizeKey(rel))) {
    return map.get(normalizeKey(rel))!.replace(/\\/g, '/');
  }
  return undefined;
}

export function applyReferenceUpdates(
  updates: ReferenceUpdate[],
  dryRun: boolean,
): string[] {
  const byFile = new Map<string, ReferenceUpdate[]>();
  for (const u of updates) {
    const list = byFile.get(u.file) ?? [];
    list.push(u);
    byFile.set(u.file, list);
  }
  const log: string[] = [];
  for (const [file, list] of byFile) {
    let text = fs.readFileSync(file, 'utf8');
    for (const u of list) {
      if (!text.includes(u.oldRef)) continue;
      text = text.split(u.oldRef).join(u.newRef);
      log.push(`${dryRun ? '[dry] ' : ''}${file}: ${u.oldRef} → ${u.newRef}`);
    }
    if (!dryRun) fs.writeFileSync(file, text, 'utf8');
  }
  return log;
}