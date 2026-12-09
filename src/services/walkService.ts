import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { categorizeByExtension } from './categorizeService.js';

export type WalkEntry = {
  abs: string;
  rel: string;
  size: number;
  ext: string;
  category: string;
};

export function walkFiles(
  root: string,
  options: { maxDepth?: number; maxFiles?: number } = {},
): WalkEntry[] {
  const maxDepth = options.maxDepth ?? 20;
  const maxFiles = options.maxFiles ?? FO.DEFAULTS.MAX_WALK_FILES;
  const out: WalkEntry[] = [];
  const rootNorm = path.normalize(root);

  function walk(dir: string, depth: number) {
    if (out.length >= maxFiles) return;
    if (depth > maxDepth) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (out.length >= maxFiles) break;
      if (ent.name.startsWith('.')) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (FO.SKIP_DIR_NAMES.has(ent.name)) continue;
        walk(full, depth + 1);
      } else if (ent.isFile()) {
        const st = fs.statSync(full);
        const ext = path.extname(ent.name).toLowerCase();
        out.push({
          abs: full,
          rel: path.relative(rootNorm, full),
          size: st.size,
          ext,
          category: categorizeByExtension(ext),
        });
      }
    }
  }

  walk(rootNorm, 0);
  return out;
}