import fs from 'node:fs';
import path from 'node:path';
import type { NamingProfile, NamingProfileId } from './types.js';
import { toTitleCasePhrase } from './titleCase.js';
import { suggestProfessionalFileName, suggestProfessionalFolderName } from './professionalNaming.js';
import { sanitizePathSegment } from './pathSafe.js';

export const DEFAULT_PROPER_NOUNS: string[] = ['Star Health', 'Mohammed Rafi'];

export function defaultProfile(id: NamingProfileId = 'professional'): NamingProfile {
  const base: NamingProfile = {
    id,
    folderNumbering: id === 'professional',
    fileNumbering: false,
    separator: ' - ',
    dateFormat: 'YYYY-MM-DD',
    preserveExtensions: true,
    preserveAcronyms: true,
    preserveProperNouns: true,
    useMtimeForDate: id !== 'professional',
    properNouns: [...DEFAULT_PROPER_NOUNS],
  };
  return base;
}

function kebabBase(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 120);
}

export function suggestFileNameWithProfile(
  filePath: string,
  profile: NamingProfile,
  contentText?: string,
): string {
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);

  switch (profile.id) {
    case 'professional':
      return suggestProfessionalFileName(filePath, profile, contentText);
    case 'original':
      return path.basename(filePath);
    case 'kebab-case': {
      const k = kebabBase(base) || 'file';
      return `${k}${ext.toLowerCase()}`;
    }
    case 'snake_case': {
      const s = kebabBase(base).replace(/-/g, '_') || 'file';
      return `${s}${ext.toLowerCase()}`;
    }
    case 'title-case': {
      const t = toTitleCasePhrase(base.replace(/[-_]+/g, ' '), {
        properNouns: profile.properNouns,
        preserveAcronyms: profile.preserveAcronyms,
      });
      return `${sanitizePathSegment(t)}${ext.toLowerCase()}`;
    }
    case 'custom': {
      if (profile.customFileTemplate) {
        return profile.customFileTemplate
          .replace('{base}', base)
          .replace('{ext}', ext)
          .replace('{name}', base + ext);
      }
      return suggestProfessionalFileName(filePath, profile, contentText);
    }
    default:
      return suggestProfessionalFileName(filePath, profile, contentText);
  }
}

export function suggestFolderNameWithProfile(
  parentDir: string,
  rawTitle: string,
  profile: NamingProfile,
): string {
  switch (profile.id) {
    case 'professional':
      return suggestProfessionalFolderName(parentDir, rawTitle, profile);
    case 'original':
      return sanitizePathSegment(rawTitle);
    case 'kebab-case':
      return kebabBase(rawTitle) || 'folder';
    case 'snake_case':
      return kebabBase(rawTitle).replace(/-/g, '_') || 'folder';
    case 'title-case':
      return toTitleCasePhrase(rawTitle.replace(/[-_]+/g, ' '), {
        properNouns: profile.properNouns,
        preserveAcronyms: profile.preserveAcronyms,
      });
    case 'custom':
      if (profile.customFolderTemplate) {
        return profile.customFolderTemplate.replace('{title}', rawTitle);
      }
      return suggestProfessionalFolderName(parentDir, rawTitle, profile);
    default:
      return suggestProfessionalFolderName(parentDir, rawTitle, profile);
  }
}

export function listProfileIds(): NamingProfileId[] {
  return ['professional', 'kebab-case', 'snake_case', 'title-case', 'original', 'custom'];
}

export function isProfessionalProfile(profile: NamingProfile): boolean {
  return profile.id === 'professional';
}