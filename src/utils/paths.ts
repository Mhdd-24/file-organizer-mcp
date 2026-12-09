import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { getWorkdir } from '../services/workspaceService.js';

export function resolvePath(input: string): string {
  const trimmed = input.trim();
  const work = getWorkdir();
  const resolved = path.isAbsolute(trimmed)
    ? path.normalize(trimmed)
    : path.normalize(path.join(work, trimmed));
  assertAllowed(resolved);
  return resolved;
}

export function resolvePathAllowAbsolute(input: string): string {
  const trimmed = input.trim();
  if (path.isAbsolute(trimmed)) {
    const resolved = path.normalize(trimmed);
    assertAllowed(resolved);
    return resolved;
  }
  return resolvePath(trimmed);
}

export function assertAllowed(absPath: string): void {
  if (env.FO_ALLOW_OUTSIDE_WORKDIR) return;
  const work = path.normalize(getWorkdir());
  const target = path.normalize(absPath);
  const rel = path.relative(work, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`${FO.MESSAGES.PATH_OUTSIDE_WORKDIR}\n  workdir: ${work}\n  path: ${target}`);
  }
}