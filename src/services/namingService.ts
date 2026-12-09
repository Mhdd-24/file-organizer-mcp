import fs from 'node:fs';
import path from 'node:path';
import { suggestFileNameWithProfile, suggestFolderNameWithProfile } from './naming/profileRegistry.js';
import { getActiveProfile } from './naming/profileStore.js';
import type { NamingProfile } from './naming/types.js';

export type NameSuggestion = {
  current: string;
  suggested: string;
  path: string;
  profileId?: string;
  unchanged?: boolean;
};

export function suggestName(
  filePath: string,
  datePrefix?: boolean,
  contentText?: string,
  profile?: NamingProfile,
): NameSuggestion {
  const active = profile ?? getActiveProfile(path.dirname(filePath));
  const p =
    datePrefix === true && active.id !== 'professional'
      ? { ...active, useMtimeForDate: true }
      : active;
  const suggested = suggestFileNameWithProfile(filePath, p, contentText);
  const unchanged = suggested === path.basename(filePath);
  return {
    path: filePath,
    current: path.basename(filePath),
    suggested,
    profileId: p.id,
    unchanged,
  };
}

export function suggestFolderName(
  parentDir: string,
  rawTitle: string,
  profile?: NamingProfile,
): NameSuggestion {
  const active = profile ?? getActiveProfile(parentDir);
  const suggested = suggestFolderNameWithProfile(parentDir, rawTitle, active);
  const virtualPath = path.join(parentDir, suggested);
  return {
    path: virtualPath,
    current: rawTitle,
    suggested,
    profileId: active.id,
    unchanged: rawTitle === suggested,
  };
}

/** @deprecated Legacy kebab helper — use profile kebab-case instead */
export function suggestNameLegacyKebab(filePath: string, datePrefix: boolean): NameSuggestion {
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);
  const slug = base
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 120);
  let prefix = '';
  if (datePrefix) {
    const mtime = fs.statSync(filePath).mtime;
    prefix = `${mtime.getFullYear()}-${String(mtime.getMonth() + 1).padStart(2, '0')}-${String(mtime.getDate()).padStart(2, '0')} - `;
  }
  const suggested = `${prefix}${slug || 'file'}${ext.toLowerCase()}`;
  return { path: filePath, current: path.basename(filePath), suggested, profileId: 'kebab-case' };
}