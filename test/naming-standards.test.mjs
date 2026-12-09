import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';

const dist = path.join(import.meta.dirname, '..', 'dist');
const imp = (rel) => import(pathToFileURL(path.join(dist, rel)).href);

const { toTitleCasePhrase } = await imp('services/naming/titleCase.js');
const { parseNumberedFolder, stripNoiseFromDescription } = await imp('services/naming/parseNames.js');
const { suggestProfessionalFolderName, formatFolderNumber } = await imp('services/naming/professionalNaming.js');
const { extractDocumentDateFromText } = await imp('services/naming/dateExtract.js');
const { defaultProfile, suggestFileNameWithProfile } = await imp('services/naming/profileRegistry.js');
const { detectDuplicateFolderNumbers } = await imp('services/naming/professionalNaming.js');
const { ensureUniqueProfessionalPath } = await imp('services/naming/collision.js');
const { applyRenameBatch } = await imp('services/naming/renameBatch.js');
const { rollbackLast } = await imp('services/journalService.js');

test('title case preserves acronyms and small words', () => {
  assert.equal(toTitleCasePhrase('kyc and bank documents'), 'KYC and Bank Documents');
  assert.equal(toTitleCasePhrase('mri scan of heart'), 'MRI Scan of Heart');
});

test('parse numbered folder', () => {
  const p = parseNumberedFolder('02 - Star Health Insurance');
  assert.equal(p?.number, '02');
  assert.equal(p?.title, 'Star Health Insurance');
});

test('folder numbering format', () => {
  assert.equal(formatFolderNumber(1), '01');
  assert.equal(formatFolderNumber(100, 100), '100');
});

test('strip noise from descriptions', () => {
  assert.equal(stripNoiseFromDescription('Final Final Medical Bill'), 'Medical Bill');
});

test('extract document date from text', () => {
  assert.equal(extractDocumentDateFromText('Patient visit on 2026-11-25 at clinic'), '2026-11-25');
});

test('professional profile does not use mtime by default', () => {
  const p = defaultProfile('professional');
  assert.equal(p.useMtimeForDate, false);
  assert.equal(p.folderNumbering, true);
});

test('collision uses (02) suffix', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-collision-'));
  const a = path.join(dir, '2026-12-02 - Hospital - Bill.pdf');
  const b = path.join(dir, '2026-12-02 - Hospital - Bill (02).pdf');
  fs.writeFileSync(a, '1');
  fs.writeFileSync(b, '2');
  const next = ensureUniqueProfessionalPath(a);
  assert.match(next, /\(03\)\.pdf$/);
  fs.rmSync(dir, { recursive: true });
});

test('duplicate folder number detection', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-dupfold-'));
  fs.mkdirSync(path.join(dir, '01 - A'));
  fs.mkdirSync(path.join(dir, '01 - B'));
  const dups = detectDuplicateFolderNumbers(dir);
  assert.equal(dups.length, 2);
  fs.rmSync(dir, { recursive: true });
});

test('idempotent suggest leaves numbered folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-idem-'));
  const profile = defaultProfile('professional');
  const name = suggestProfessionalFolderName(dir, '03 - Laboratory Reports', profile);
  assert.equal(name, '03 - Laboratory Reports');
  fs.rmSync(dir, { recursive: true });
});

test('topLevelOnly normalize renames direct child folders only', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-toplvl-'));
  fs.mkdirSync(path.join(dir, 'doc-format'));
  fs.mkdirSync(path.join(dir, 'doc-format', 'nested-kebab'));
  fs.mkdirSync(path.join(dir, '01 - Already'));
  const { buildNormalizePlan } = await imp('services/naming/normalizePlan.js');
  const profile = defaultProfile('professional');
  const plan = await buildNormalizePlan(dir, { topLevelOnly: true, profile });
  assert.equal(plan.renames.length, 1);
  assert.match(plan.renames[0].to, /02 - Doc Format$/i);
  assert.ok(plan.renames[0].from.endsWith('doc-format'));
  assert.equal(plan.skipped.some((p) => p.endsWith('01 - Already')), true);
  fs.rmSync(dir, { recursive: true });
});