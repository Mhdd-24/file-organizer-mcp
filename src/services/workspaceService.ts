import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env } from '../env.js';

export type WorkspaceEntry = {
  name: string;
  path: string;
};

type WorkspaceState = {
  active: string;
  workspaces: WorkspaceEntry[];
};

function configDir(): string {
  const base =
    process.platform === 'win32'
      ? path.join(process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'), 'file-organizer-mcp')
      : path.join(os.homedir(), '.config', 'file-organizer-mcp');
  fs.mkdirSync(base, { recursive: true });
  return base;
}

function statePath(): string {
  return path.join(configDir(), 'workspaces.json');
}

function loadState(): WorkspaceState {
  const initial = env.FO_WORKDIR;
  const fallback: WorkspaceState = {
    active: initial,
    workspaces: [{ name: 'default', path: initial }],
  };
  try {
    const raw = fs.readFileSync(statePath(), 'utf8');
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed.active || !Array.isArray(parsed.workspaces)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function saveState(state: WorkspaceState): void {
  fs.writeFileSync(statePath(), JSON.stringify(state, null, 2), 'utf8');
}

let cache = loadState();

export function getWorkdir(): string {
  return path.normalize(cache.active);
}

export function getTrashDir(): string {
  return path.join(getWorkdir(), '.file-organizer-trash');
}

export function refreshWorkspaceFromDisk(): void {
  cache = loadState();
}

export function listWorkspaces(): (WorkspaceEntry & { active: boolean })[] {
  const active = path.normalize(cache.active);
  return cache.workspaces.map((w) => ({
    ...w,
    path: path.normalize(w.path),
    active: path.normalize(w.path) === active,
  }));
}

export function setActiveWorkspace(by: { name?: string; path?: string }): WorkspaceState {
  let next: string | undefined;
  if (by.path) {
    next = path.normalize(by.path);
  } else if (by.name) {
    const found = cache.workspaces.find((w) => w.name === by.name);
    if (!found) throw new Error(`Unknown workspace: ${by.name}`);
    next = path.normalize(found.path);
  }
  if (!next) throw new Error('Provide workspace name or path');
  if (!fs.existsSync(next)) throw new Error(`Workspace path does not exist: ${next}`);
  cache.active = next;
  saveState(cache);
  return cache;
}

export function addWorkspace(name: string, workspacePath: string, makeActive = false): WorkspaceState {
  const norm = path.normalize(workspacePath);
  if (!fs.existsSync(norm)) throw new Error(`Path does not exist: ${norm}`);
  const existing = cache.workspaces.find((w) => w.name === name);
  if (existing) {
    existing.path = norm;
  } else {
    cache.workspaces.push({ name, path: norm });
  }
  if (makeActive) cache.active = norm;
  saveState(cache);
  return cache;
}

export function workspacesConfigPath(): string {
  return statePath();
}