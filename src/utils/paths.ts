import fs from 'node:fs';
import path from 'node:path';
import { assertPathAllowed, registerUserSuppliedPath } from '../services/pathPolicy.js';
import { ensureWorkspaceForPath, getWorkdir } from '../services/workspaceService.js';

/**
 * Resolve a tool path: relative → active workdir; absolute → accepted dynamically (no pre-registration).
 */
export function resolvePath(input: string): string {
  const trimmed = input.trim();
  let resolved: string;

  if (path.isAbsolute(trimmed)) {
    resolved = registerUserSuppliedPath(trimmed);
    const scope =
      fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()
        ? resolved
        : path.dirname(resolved);
    ensureWorkspaceForPath(scope);
  } else {
    resolved = path.normalize(path.join(getWorkdir(), trimmed));
  }

  assertPathAllowed(resolved);
  return resolved;
}

export function resolvePathAllowAbsolute(input: string): string {
  return resolvePath(input);
}

export function assertAllowed(absPath: string): void {
  assertPathAllowed(absPath);
}