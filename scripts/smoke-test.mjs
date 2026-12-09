#!/usr/bin/env node
/**
 * Cross-platform smoke checks (no MCP stdio). Run: npm run test:smoke
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(os.tmpdir(), `file-organizer-mcp-smoke-${Date.now()}`);
fs.mkdirSync(root, { recursive: true });

process.env.FILE_ORGANIZER_WORKDIR = root;
process.env.FO_DRY_RUN = 'true';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const importDist = (rel) => import(pathToFileURL(path.join(dist, rel)).href);

const { listDrives } = await importDist('services/driveService.js');
const { buildOrganizePlan } = await importDist('services/organizeService.js');
const { saveHierarchy, loadHierarchy } = await importDist('services/hierarchyService.js');
const { appendJournal, readJournal, rollbackLast } = await importDist('services/journalService.js');
const { getWorkdir, addWorkspace, setActiveWorkspace } = await importDist('services/workspaceService.js');
const { planMove, executeMove } = await importDist('services/safeFsService.js');

const sample = path.join(root, 'sample-alpha.txt');
fs.writeFileSync(sample, 'hello smoke', 'utf8');

const drives = listDrives();
if (!drives.length) throw new Error('listDrives returned empty');

const plan = buildOrganizePlan(root, 'category', false);
if (!plan.operations.length) throw new Error('expected organize plan');

saveHierarchy(
  {
    rules: [{ match: { ext: '.txt' }, folder: 'TextFiles' }],
    defaultFolder: 'Other',
  },
  root,
);
const h = loadHierarchy(root);
if (h.rules.length !== 1) throw new Error('hierarchy save failed');

const hPlan = buildOrganizePlan(root, 'hierarchy', false);
if (!hPlan.operations.some((o) => o.to.includes('TextFiles'))) {
  throw new Error('hierarchy organize plan missing TextFiles');
}

const sub = path.join(root, 'moved');
fs.mkdirSync(sub);
const op = planMove(sample, sub);
executeMove(op);
appendJournal({ op: 'move', forward: [op] });
if (!readJournal(1).length) throw new Error('journal empty');
rollbackLast(1);

addWorkspace('smoke', root, true);
setActiveWorkspace({ name: 'smoke' });
if (getWorkdir() !== path.normalize(root)) throw new Error('workspace switch failed');

console.log('smoke OK', { platform: process.platform, root, drives: drives.length });