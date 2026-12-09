import fs from 'node:fs';
import path from 'node:path';
import type { NamingProfile, RenameOp } from './types.js';
import { FO } from '../../config/fileOrganizer.config.js';
import { getActiveProfile } from './profileStore.js';
import { suggestFileNameWithProfile, suggestFolderNameWithProfile } from './profileRegistry.js';
import {
  folderNameAlreadyCorrect,
  formatFolderNumber,
  listSiblingFolderNumbers,
  professionalNameAlreadyCorrect,
} from './professionalNaming.js';
import { looksLikePersonNameFolder, stripNoiseFromDescription } from './parseNames.js';
import { toTitleCasePhrase } from './titleCase.js';
import { sanitizePathSegment } from './pathSafe.js';
import { parseNumberedFolder } from './parseNames.js';
import { ensureUniqueProfessionalPath } from './collision.js';
import { extractDocumentContent } from '../extractService.js';

async function fileContentSnippet(filePath: string): Promise<string | undefined> {
  try {
    const ext = path.extname(filePath).toLowerCase();
    if (!['.txt', '.md', '.pdf', '.docx'].includes(ext)) return undefined;
    const r = await extractDocumentContent(filePath, 8000);
    return r.text || undefined;
  } catch {
    return undefined;
  }
}

export type NormalizePlan = {
  root: string;
  profile: NamingProfile;
  renames: RenameOp[];
  skipped: string[];
};

const FOLDER_SEP = ' - ';

/** Rename only immediate child folders of `root`; never recurse or touch files. */
function buildTopLevelFolderPlan(root: string, profile: NamingProfile): Pick<NormalizePlan, 'renames' | 'skipped'> {
  const renames: RenameOp[] = [];
  const skipped: string[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return { renames, skipped };
  }

  const candidates: { full: string; name: string; rawTitle: string }[] = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    if (ent.name.startsWith('.file-organizer')) continue;
    if (FO.SKIP_DIR_NAMES.has(ent.name)) continue;
    const full = path.join(root, ent.name);
    if (parseNumberedFolder(ent.name) || folderNameAlreadyCorrect(root, ent.name, profile)) {
      skipped.push(full);
      continue;
    }
    const rawTitle = parseNumberedFolder(ent.name)?.title ?? ent.name;
    candidates.push({ full, name: ent.name, rawTitle });
  }

  let maxNum = 0;
  for (const num of listSiblingFolderNumbers(root).keys()) {
    maxNum = Math.max(maxNum, parseInt(num, 10));
  }

  candidates.sort((a, b) =>
    a.rawTitle.replace(/[-_]+/g, ' ').localeCompare(b.rawTitle.replace(/[-_]+/g, ' '), undefined, {
      sensitivity: 'base',
    }),
  );

  for (const c of candidates) {
    const normalizedRaw = stripNoiseFromDescription(c.rawTitle.replace(/[-_]+/g, ' '));
    const title = toTitleCasePhrase(normalizedRaw, {
      properNouns: profile.properNouns,
      preserveAcronyms: profile.preserveAcronyms,
    });
    const safeTitle = sanitizePathSegment(title);
    const kebabSource = /[-_]/.test(c.rawTitle);
    const skipNumber =
      !profile.folderNumbering || (!kebabSource && looksLikePersonNameFolder(safeTitle));

    let suggested: string;
    if (skipNumber) {
      suggested = safeTitle;
    } else {
      maxNum += 1;
      suggested = `${formatFolderNumber(maxNum)}${FOLDER_SEP}${safeTitle}`;
    }

    if (c.name.toLowerCase() !== suggested.toLowerCase()) {
      const dest = ensureUniqueProfessionalPath(path.join(root, suggested));
      renames.push({ from: c.full, to: dest, reason: 'folder-top-level' });
    } else {
      skipped.push(c.full);
    }
  }

  return { renames, skipped };
}

export async function buildNormalizePlan(
  root: string,
  options: { recursive?: boolean; profile?: NamingProfile; topLevelOnly?: boolean } = {},
): Promise<NormalizePlan> {
  const profile = options.profile ?? getActiveProfile(root);
  if (options.topLevelOnly) {
    const { renames, skipped } = buildTopLevelFolderPlan(root, profile);
    return { root, profile, renames, skipped };
  }
  const renames: RenameOp[] = [];
  const skipped: string[] = [];

  async function processDir(dir: string, depth: number) {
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
        if (folderNameAlreadyCorrect(dir, ent.name, profile)) {
          skipped.push(full);
        } else {
          const raw = parseNumberedFolder(ent.name)?.title ?? ent.name;
          const suggested = suggestFolderNameWithProfile(dir, raw, profile);
          if (ent.name.toLowerCase() !== suggested.toLowerCase()) {
            const dest = ensureUniqueProfessionalPath(path.join(dir, suggested));
            renames.push({ from: full, to: dest, reason: 'folder-normalize' });
          }
        }
        if (options.recursive !== false) {
          await processDir(full, depth + 1);
        }
      }
    }

    for (const ent of entries) {
      if (!ent.isFile()) continue;
      if (ent.name.startsWith('.')) continue;
      const full = path.join(dir, ent.name);
      const text = await fileContentSnippet(full);
      if (professionalNameAlreadyCorrect(full, profile, text)) {
        skipped.push(full);
        continue;
      }
      const suggested = suggestFileNameWithProfile(full, profile, text);
      if (suggested !== ent.name) {
        const dest = ensureUniqueProfessionalPath(path.join(dir, suggested));
        renames.push({ from: full, to: dest, reason: 'file-normalize' });
      }
    }
  }

  await processDir(root, 0);
  return { root, profile, renames, skipped };
}

export function formatNormalizePlan(plan: NormalizePlan): string {
  if (!plan.renames.length) {
    return `No renames proposed under ${plan.root} (profile: ${plan.profile.id}). ${plan.skipped.length} paths already conform.`;
  }
  const lines = plan.renames.slice(0, 150).map((r) => `  ${path.basename(r.from)}\n    → ${path.basename(r.to)}  (${r.reason})`);
  const more = plan.renames.length > 150 ? `\n  … ${plan.renames.length - 150} more` : '';
  return [
    `Normalize plan (${plan.profile.id}) under ${plan.root}`,
    `Proposed: ${plan.renames.length}  Skipped (OK): ${plan.skipped.length}`,
    ...lines,
    more,
  ].join('\n');
}