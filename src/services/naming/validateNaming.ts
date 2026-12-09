import fs from 'node:fs';
import path from 'node:path';
import type { NameValidationIssue, NamingProfile } from './types.js';
import { FO } from '../../config/fileOrganizer.config.js';
import {
  detectDuplicateFolderNumbers,
  folderNameAlreadyCorrect,
  professionalNameAlreadyCorrect,
} from './professionalNaming.js';
import { isNumberedFolder, parseNumberedFolder } from './parseNames.js';
import { validateSegment } from './pathSafe.js';
import { getActiveProfile } from './profileStore.js';
import { isValidIsoDate } from './dateExtract.js';

const MEANINGLESS = /\b(untitled|document\s*0*\d+|scan\s*0*\d+|new\s+copy|asdf)\b/i;

export function validateFileName(
  filePath: string,
  profile: NamingProfile = getActiveProfile(),
): NameValidationIssue[] {
  const issues: NameValidationIssue[] = [];
  const base = path.basename(filePath);
  for (const msg of validateSegment(base)) {
    issues.push({ path: filePath, kind: 'reserved', message: msg, severity: 'error' });
  }
  if (MEANINGLESS.test(base)) {
    issues.push({
      path: filePath,
      kind: 'meaningless-name',
      message: 'Filename looks generic or temporary',
      severity: 'warn',
    });
  }
  if (base.includes('_') && profile.id === 'professional') {
    issues.push({
      path: filePath,
      kind: 'underscore',
      message: 'Professional profile avoids underscores in filenames',
      severity: 'warn',
    });
  }
  if (/\s{2,}/.test(base)) {
    issues.push({ path: filePath, kind: 'spacing', message: 'Repeated spaces', severity: 'warn' });
  }
  const dateM = base.match(/^(\d{4}-\d{2}-\d{2})\s-\s/);
  if (dateM && !isValidIsoDate(dateM[1])) {
    issues.push({ path: filePath, kind: 'date-format', message: 'Invalid date prefix', severity: 'error' });
  }
  if (profile.id === 'professional' && professionalNameAlreadyCorrect(filePath, profile)) {
    issues.push({
      path: filePath,
      kind: 'already-correct',
      message: 'Matches professional convention',
      severity: 'info',
    });
  }
  return issues;
}

export function validateFolderName(
  parentDir: string,
  folderName: string,
  profile: NamingProfile = getActiveProfile(),
): NameValidationIssue[] {
  const issues: NameValidationIssue[] = [];
  const full = path.join(parentDir, folderName);
  for (const msg of validateSegment(folderName)) {
    issues.push({ path: full, kind: 'reserved', message: msg, severity: 'error' });
  }
  if (profile.folderNumbering && !isNumberedFolder(folderName) && !looksUnnumberedOk(folderName)) {
    issues.push({
      path: full,
      kind: 'folder-numbering',
      message: 'Folder lacks NN - prefix',
      severity: 'warn',
    });
  }
  const parsed = parseNumberedFolder(folderName);
  if (parsed && /[a-z]/.test(parsed.title) && /[A-Z]/.test(parsed.title) === false && profile.id === 'professional') {
    issues.push({
      path: full,
      kind: 'capitalization',
      message: 'Folder title should use Title Case',
      severity: 'warn',
    });
  }
  if (folderName.includes('_') && profile.id === 'professional') {
    issues.push({
      path: full,
      kind: 'underscore',
      message: 'Use spaces instead of underscores',
      severity: 'warn',
    });
  }
  if (folderNameAlreadyCorrect(parentDir, folderName, profile)) {
    issues.push({
      path: full,
      kind: 'already-correct',
      message: 'Matches professional convention',
      severity: 'info',
    });
  }
  return issues;
}

function looksUnnumberedOk(name: string): boolean {
  return /^[A-Z][a-z]+ [A-Z]/.test(name) && name.split(' ').length >= 2;
}

export function validateTree(
  root: string,
  profile: NamingProfile = getActiveProfile(),
  maxFiles = FO.DEFAULTS.MAX_WALK_FILES,
): NameValidationIssue[] {
  const issues: NameValidationIssue[] = [];
  let count = 0;
  function walk(dir: string) {
    if (count > maxFiles) return;
    for (const dup of detectDuplicateFolderNumbers(dir)) {
      issues.push({
        path: path.join(dir, dup),
        kind: 'duplicate-number',
        message: 'Duplicate folder sequence number in same directory',
        severity: 'error',
      });
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.name.startsWith('.file-organizer')) continue;
      if (FO.SKIP_DIR_NAMES.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        issues.push(...validateFolderName(dir, ent.name, profile));
        walk(full);
      } else if (ent.isFile()) {
        count += 1;
        issues.push(...validateFileName(full, profile));
      }
    }
  }
  walk(root);
  return issues;
}