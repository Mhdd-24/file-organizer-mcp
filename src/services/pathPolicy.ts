import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { configDir } from './appDataPaths.js';

const userRoots = new Set<string>();

/** Avoid circular import with workspaceService — synced when workdir changes. */
let activeWorkdirSnapshot = path.normalize(env.FO_WORKDIR);

export function syncActiveWorkdir(dir: string): void {
  activeWorkdirSnapshot = path.normalize(dir);
}

function getWorkdir(): string {
  return activeWorkdirSnapshot;
}

let operationRoot: string | null = null;

function isUnder(root: string, target: string): boolean {
  const r = path.normalize(root);
  const t = path.normalize(target);
  if (r === t) return true;
  const rel = path.relative(r, t);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

export function rememberUserPath(absPath: string): void {
  let p = path.normalize(absPath);
  userRoots.add(p);
  while (true) {
    const parent = path.dirname(p);
    userRoots.add(parent);
    if (parent === p) break;
    p = parent;
  }
}

export function setOperationRoot(root: string): void {
  const norm = path.normalize(root);
  operationRoot = norm;
  rememberUserPath(norm);
}

export function getOperationRoot(): string {
  return operationRoot ?? getWorkdir();
}

export function clearOperationRoot(): void {
  operationRoot = null;
}

export function findScopeRoot(forPath: string): string {
  const target = path.normalize(forPath);
  const candidates = [...userRoots, getWorkdir()];
  let best = getWorkdir();
  let bestLen = -1;
  for (const c of candidates) {
    const n = path.normalize(c);
    if ((isUnder(n, target) || n === target) && n.length > bestLen) {
      best = n;
      bestLen = n.length;
    }
  }
  return best;
}

function isInternalPath(target: string): boolean {
  const cfg = path.normalize(configDir());
  const t = path.normalize(target);
  return t === cfg || isUnder(cfg, t);
}

export function assertPathAllowed(absPath: string): void {
  if (env.FO_ALLOW_OUTSIDE_WORKDIR) return;
  const target = path.normalize(absPath);
  if (isInternalPath(target)) return;

  const work = path.normalize(getWorkdir());
  if (isUnder(work, target) || target === work) return;

  for (const root of userRoots) {
    const n = path.normalize(root);
    if (isUnder(n, target) || target === n) return;
  }

  throw new Error(
    `${FO.MESSAGES.PATH_OUTSIDE_WORKDIR}\n  workdir: ${work}\n  path: ${target}\n  tip: Pass the full absolute directory path in the tool call — it will be accepted automatically.`,
  );
}

/** Register an absolute path the user supplied in a tool argument. */
export function registerUserSuppliedPath(input: string): string {
  const trimmed = input.trim();
  if (!path.isAbsolute(trimmed)) {
    return path.normalize(path.join(getWorkdir(), trimmed));
  }
  const resolved = path.normalize(trimmed);
  rememberUserPath(resolved);

  if (fs.existsSync(resolved)) {
    const st = fs.statSync(resolved);
    const scope = st.isDirectory() ? resolved : path.dirname(resolved);
    setOperationRoot(scope);
  } else {
    rememberUserPath(path.dirname(resolved));
  }
  return resolved;
}