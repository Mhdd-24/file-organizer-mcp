import fs from 'node:fs';
import path from 'node:path';
import type { NamingProfile, RenameOp } from './types.js';
import { formatFolderNumber, listSiblingFolderNumbers } from './professionalNaming.js';
import { parseNumberedFolder } from './parseNames.js';
import { toTitleCasePhrase } from './titleCase.js';
import { ensureUniqueProfessionalPath } from './collision.js';

const SEP = ' - ';

export function buildRenumberPlan(parentDir: string, profile: NamingProfile): RenameOp[] {
  if (!profile.folderNumbering) return [];
  const ops: RenameOp[] = [];
  if (!fs.existsSync(parentDir)) return ops;

  const folders = fs
    .readdirSync(parentDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

  let seq = 1;
  const total = folders.length;
  for (const name of folders) {
    const parsed = parseNumberedFolder(name);
    const title = toTitleCasePhrase(parsed?.title ?? name, {
      properNouns: profile.properNouns,
      preserveAcronyms: profile.preserveAcronyms,
    });
    const num = formatFolderNumber(seq, total);
    const target = `${num}${SEP}${title}`;
    seq += 1;
    if (name === target) continue;
    const from = path.join(parentDir, name);
    const to = ensureUniqueProfessionalPath(path.join(parentDir, target));
    ops.push({ from, to, reason: 'renumber-folder' });
  }
  return ops;
}

export function detectDuplicateNumbers(parentDir: string): string[] {
  const used = listSiblingFolderNumbers(parentDir);
  const counts = new Map<string, number>();
  for (const name of used.values()) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const numbers = [...used.entries()].filter(([, n]) => {
    const sameNum = [...used.entries()].filter(([k]) => k === [...used].find(([k2, v2]) => v2 === n)?.[0]);
    return sameNum.length > 1;
  });
  void numbers;
  const dups: string[] = [];
  const byNum = new Map<string, string[]>();
  for (const ent of fs.readdirSync(parentDir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const p = parseNumberedFolder(ent.name);
    if (!p) continue;
    const arr = byNum.get(p.number) ?? [];
    arr.push(ent.name);
    byNum.set(p.number, arr);
  }
  for (const [, names] of byNum) {
    if (names.length > 1) dups.push(...names);
  }
  return dups;
}