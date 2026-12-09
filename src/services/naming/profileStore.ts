import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getWorkdir } from '../workspaceService.js';
import type { NamingProfile, NamingProfileId } from './types.js';
import { defaultProfile } from './profileRegistry.js';

type GlobalNamingState = {
  defaultProfileId: NamingProfileId;
  profiles: Record<string, NamingProfile>;
};

type WorkspaceNamingState = {
  profileId?: NamingProfileId;
  profile?: Partial<NamingProfile>;
};

function globalConfigPath(): string {
  const base =
    process.platform === 'win32'
      ? path.join(process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'), 'file-organizer-mcp')
      : path.join(os.homedir(), '.config', 'file-organizer-mcp');
  fs.mkdirSync(base, { recursive: true });
  return path.join(base, 'naming-profiles.json');
}

export function workspaceNamingPath(root?: string): string {
  return path.join(root ?? getWorkdir(), '.file-organizer-naming.json');
}

function loadGlobal(): GlobalNamingState {
  const fallback: GlobalNamingState = {
    defaultProfileId: 'professional',
    profiles: { professional: defaultProfile('professional') },
  };
  try {
    const raw = JSON.parse(fs.readFileSync(globalConfigPath(), 'utf8')) as GlobalNamingState;
    return {
      defaultProfileId: raw.defaultProfileId ?? 'professional',
      profiles: { professional: defaultProfile('professional'), ...raw.profiles },
    };
  } catch {
    return fallback;
  }
}

function saveGlobal(state: GlobalNamingState): void {
  fs.writeFileSync(globalConfigPath(), JSON.stringify(state, null, 2), 'utf8');
}

export function getActiveProfile(root?: string): NamingProfile {
  const global = loadGlobal();
  let profile = { ...defaultProfile(global.defaultProfileId), ...global.profiles[global.defaultProfileId] };
  const wsFile = workspaceNamingPath(root);
  try {
    const ws = JSON.parse(fs.readFileSync(wsFile, 'utf8')) as WorkspaceNamingState;
    if (ws.profileId) {
      profile = { ...defaultProfile(ws.profileId), ...global.profiles[ws.profileId], ...ws.profile, id: ws.profileId };
    } else if (ws.profile) {
      profile = { ...profile, ...ws.profile };
    }
  } catch {
    /* no workspace override */
  }
  return profile;
}

export function setGlobalProfile(id: NamingProfileId, patch?: Partial<NamingProfile>): GlobalNamingState {
  const state = loadGlobal();
  state.defaultProfileId = id;
  const current = state.profiles[id] ?? defaultProfile(id);
  state.profiles[id] = { ...current, ...patch, id };
  saveGlobal(state);
  return state;
}

export function setWorkspaceProfile(
  patch: WorkspaceNamingState,
  root?: string,
): string {
  const file = workspaceNamingPath(root);
  let existing: WorkspaceNamingState = {};
  try {
    existing = JSON.parse(fs.readFileSync(file, 'utf8')) as WorkspaceNamingState;
  } catch {
    /* new */
  }
  const merged = { ...existing, ...patch };
  fs.writeFileSync(file, JSON.stringify(merged, null, 2), 'utf8');
  return file;
}

export function getNamingConfigSummary(root?: string): {
  globalPath: string;
  workspacePath: string;
  active: NamingProfile;
} {
  return {
    globalPath: globalConfigPath(),
    workspacePath: workspaceNamingPath(root),
    active: getActiveProfile(root),
  };
}