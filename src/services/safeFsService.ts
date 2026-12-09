import fs from 'node:fs';
import path from 'node:path';
import { assertAllowed } from '../utils/paths.js';
import { ensureUniqueLegacyPath, ensureUniqueProfessionalPath, pathExists } from './naming/collision.js';
import { getActiveProfile } from './naming/profileStore.js';
import { isProfessionalProfile } from './naming/profileRegistry.js';

export { pathExists };

export function ensureUniquePath(dest: string): string {
  const profile = getActiveProfile(path.dirname(dest));
  if (isProfessionalProfile(profile)) {
    return ensureUniqueProfessionalPath(dest);
  }
  return ensureUniqueLegacyPath(dest);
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