import fs from 'node:fs';
import path from 'node:path';
import { getWorkdir } from './workspaceService.js';
import type { WalkEntry } from './walkService.js';

export type HierarchyRule = {
  match: {
    category?: string;
    ext?: string;
    extIn?: string[];
  };
  folder: string;
};

export type HierarchyConfig = {
  rules: HierarchyRule[];
  defaultFolder: string;
  namingProfileId?: string;
};

const DEFAULT_CONFIG: HierarchyConfig = {
  rules: [],
  defaultFolder: 'Other',
};

export function rulesFilePath(root?: string): string {
  const base = root ? path.resolve(root) : getWorkdir();
  return path.join(base, '.file-organizer-rules.json');
}

export function loadHierarchy(root?: string): HierarchyConfig {
  const file = rulesFilePath(root);
  if (!fs.existsSync(file)) return { ...DEFAULT_CONFIG };
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as HierarchyConfig;
    return {
      rules: raw.rules ?? [],
      defaultFolder: raw.defaultFolder ?? 'Other',
      namingProfileId: raw.namingProfileId,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveHierarchy(config: HierarchyConfig, root?: string): string {
  const file = rulesFilePath(root);
  fs.writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  return file;
}

export function resolveHierarchyFolder(file: WalkEntry, config: HierarchyConfig): string {
  for (const rule of config.rules) {
    const m = rule.match;
    if (m.category && file.category !== m.category) continue;
    if (m.ext && file.ext !== m.ext.toLowerCase()) continue;
    if (m.extIn && !m.extIn.map((e) => e.toLowerCase()).includes(file.ext)) continue;
    return rule.folder.replace(/\\/g, '/');
  }
  return config.defaultFolder.replace(/\\/g, '/');
}