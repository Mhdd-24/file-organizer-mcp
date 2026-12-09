import fs from 'node:fs';
import path from 'node:path';
import { assertAllowed } from '../utils/paths.js';
import { findScopeRoot } from './pathPolicy.js';
import { getTrashDir } from './workspaceService.js';
import { ensureUniquePath, executeMove, mkdirSafe } from './safeFsService.js';

export function trashPathFor(source: string): string {
  assertAllowed(source);
  const trashDir = getTrashDir(findScopeRoot(source));
  mkdirSafe(trashDir);
  assertAllowed(trashDir);
  const base = path.basename(source);
  const stamped = `${Date.now()}-${base}`;
  return ensureUniquePath(path.join(trashDir, stamped));
}

export function planTrash(sources: string[]): { from: string; to: string }[] {
  return sources.map((src) => {
    const to = trashPathFor(src);
    return { from: src, to };
  });
}

export function applyTrash(ops: { from: string; to: string }[]): void {
  mkdirSafe(getTrashDir());
  for (const op of ops) {
    if (!fs.existsSync(op.from)) {
      throw new Error(`Not found: ${op.from}`);
    }
    fs.mkdirSync(path.dirname(op.to), { recursive: true });
    executeMove(op);
  }
}