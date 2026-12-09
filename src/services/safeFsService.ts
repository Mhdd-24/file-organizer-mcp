import fs from 'node:fs';
import path from 'node:path';
import { assertAllowed } from '../utils/paths.js';

export function pathExists(p: string): boolean {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

export function ensureUniquePath(dest: string): string {
  if (!pathExists(dest)) return dest;
  const dir = path.dirname(dest);
  const ext = path.extname(dest);
  const base = path.basename(dest, ext);
  let n = 1;
  let candidate = dest;
  while (pathExists(candidate)) {
    candidate = path.join(dir, `${base} (${n})${ext}`);
    n += 1;
  }
  return candidate;
}

export function mkdirSafe(dirPath: string): { created: boolean; path: string } {
  assertAllowed(dirPath);
  if (pathExists(dirPath)) {
    const st = fs.statSync(dirPath);
    if (!st.isDirectory()) throw new Error(`Not a directory: ${dirPath}`);
    return { created: false, path: dirPath };
  }
  fs.mkdirSync(dirPath, { recursive: true });
  return { created: true, path: dirPath };
}

export type MoveOp = { from: string; to: string };

export function planMove(from: string, toDir: string, newBaseName?: string): MoveOp {
  assertAllowed(from);
  assertAllowed(toDir);
  const base = newBaseName ?? path.basename(from);
  const dest = ensureUniquePath(path.join(toDir, base));
  assertAllowed(dest);
  return { from, to: dest };
}

export function executeMove(op: MoveOp): void {
  assertAllowed(op.from);
  assertAllowed(op.to);
  fs.mkdirSync(path.dirname(op.to), { recursive: true });
  fs.renameSync(op.from, op.to);
}