import fs from 'node:fs';
import path from 'node:path';
import type { NamingProfile } from './types.js';
import { toTitleCasePhrase } from './titleCase.js';
import {
  isNumberedFolder,
  looksLikePersonNameFolder,
  parseNumberedFolder,
  parseProfessionalFileBase,
  stripNoiseFromDescription,
} from './parseNames.js';
import { sanitizePathSegment } from './pathSafe.js';
import { extractDocumentDateFromText } from './dateExtract.js';

const SEP = ' - ';

export function formatFolderNumber(n: number, siblingCount?: number): string {
  const digits = (siblingCount ?? n) > 99 ? 3 : 2;
  return String(n).padStart(digits, '0');
}

export function listSiblingFolderNumbers(parentDir: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!fs.existsSync(parentDir)) return map;
  for (const ent of fs.readdirSync(parentDir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const parsed = parseNumberedFolder(ent.name);
    if (parsed) map.set(parsed.number, ent.name);
  }
  return map;
}

export function nextFolderSequence(parentDir: string): number {
  const used = listSiblingFolderNumbers(parentDir);
  let max = 0;
  for (const num of used.keys()) {
    max = Math.max(max, parseInt(num, 10));
  }
  return max + 1;
}

export function suggestProfessionalFolderName(
  parentDir: string,
  rawTitle: string,
  profile: NamingProfile,
  options: { forceNumber?: boolean; preferIndexZero?: boolean } = {},
): string {
  const title = toTitleCasePhrase(stripNoiseFromDescription(rawTitle), {
    properNouns: profile.properNouns,
    preserveAcronyms: profile.preserveAcronyms,
  });
  const safeTitle = sanitizePathSegment(title);

  if (isNumberedFolder(safeTitle)) {
    return safeTitle;
  }

  if (options.preferIndexZero || /^index|overview|intro/i.test(safeTitle)) {
    return `00${SEP}${safeTitle}`;
  }

  const shouldSkipNumber =
    !profile.folderNumbering ||
    (!options.forceNumber && looksLikePersonNameFolder(safeTitle));

  if (shouldSkipNumber) {
    return safeTitle;
  }

  const seq = nextFolderSequence(parentDir);
  const num = formatFolderNumber(seq);
  return `${num}${SEP}${safeTitle}`;
}

export function suggestProfessionalFileName(
  filePath: string,
  profile: NamingProfile,
  contentText?: string,
): string {
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);
  const parsed = parseProfessionalFileBase(base);

  if (profile.id === 'professional') {
    const rebuilt = [parsed.date, ...parsed.segments].filter(Boolean).join(SEP);
    const currentBase = base.replace(/\s+/g, ' ').trim();
    if (rebuilt && rebuilt.replace(/\s+/g, ' ').trim() === currentBase) {
      return path.basename(filePath);
    }
    if (parsed.segments.length >= 2 && parsed.date && !contentText) {
      return sanitizePathSegment(rebuilt, 220) + ext.toLowerCase();
    }
  }

  let date = parsed.date;
  if (!date && contentText) {
    date = extractDocumentDateFromText(contentText);
  }
  if (!date && profile.useMtimeForDate) {
    const mtime = fs.statSync(filePath).mtime;
    date = `${mtime.getFullYear()}-${String(mtime.getMonth() + 1).padStart(2, '0')}-${String(mtime.getDate()).padStart(2, '0')}`;
  }

  let description = stripNoiseFromDescription(
    parsed.segments.length ? parsed.segments.join(' ') : base.replace(/[-_]+/g, ' '),
  );
  description = toTitleCasePhrase(description, {
    properNouns: profile.properNouns,
    preserveAcronyms: profile.preserveAcronyms,
  });

  let org = '';
  if (parsed.segments.length >= 2) {
    org = parsed.segments[0];
    description = parsed.segments.slice(1).join(' ');
  } else if (parsed.segments.length === 1) {
    description = parsed.segments[0];
  }

  org = org ? toTitleCasePhrase(org, { properNouns: profile.properNouns }) : '';

  const parts: string[] = [];
  if (/^index|overview|converted index/i.test(description)) {
    parts.push(`00${SEP}${description}`);
  } else if (date) {
    parts.push(date);
    if (org) parts.push(org);
    if (description) parts.push(description);
  } else {
    if (org) parts.push(org);
    if (description) parts.push(description);
  }

  const name = sanitizePathSegment(parts.filter(Boolean).join(SEP), 220);
  return profile.preserveExtensions ? name + ext.toLowerCase() : name + ext;
}

export function professionalNameAlreadyCorrect(
  filePath: string,
  profile: NamingProfile,
  contentText?: string,
): boolean {
  const suggested = suggestProfessionalFileName(filePath, profile, contentText);
  return path.basename(filePath).toLowerCase() === suggested.toLowerCase();
}

export function folderNameAlreadyCorrect(
  parentDir: string,
  folderName: string,
  profile: NamingProfile,
): boolean {
  const rawTitle = parseNumberedFolder(folderName)?.title ?? folderName;
  const suggested = suggestProfessionalFolderName(parentDir, rawTitle, profile);
  return folderNameEquals(folderName, suggested);
}

function folderNameEquals(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function detectDuplicateFolderNumbers(parentDir: string): string[] {
  const seen = new Map<string, string[]>();
  if (!fs.existsSync(parentDir)) return [];
  for (const ent of fs.readdirSync(parentDir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const p = parseNumberedFolder(ent.name);
    if (!p) continue;
    const list = seen.get(p.number) ?? [];
    list.push(ent.name);
    seen.set(p.number, list);
  }
  const dups: string[] = [];
  for (const [, names] of seen) {
    if (names.length > 1) dups.push(...names);
  }
  return dups;
}