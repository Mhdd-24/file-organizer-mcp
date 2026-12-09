import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = path.join(import.meta.dirname, '..', 'dist');
const imp = (rel) => import(pathToFileURL(path.join(dist, rel)).href);

test('absolute user path is allowed without FO_ALLOW_OUTSIDE', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-dyn-'));
  const work = path.join(tmp, 'work');
  const outside = path.join(tmp, 'outside');
  fs.mkdirSync(work);
  fs.mkdirSync(outside);
  const f = path.join(outside, 'note.txt');
  fs.writeFileSync(f, 'x');

  process.env.FILE_ORGANIZER_WORKDIR = work;
  process.env.FO_ALLOW_OUTSIDE_WORKDIR = 'false';

  const { syncActiveWorkdir } = await imp('services/pathPolicy.js');
  syncActiveWorkdir(work);

  const { resolvePath } = await imp('utils/paths.js');
  const resolved = resolvePath(outside);
  assert.equal(resolved, path.normalize(outside));

  const { journalFileForRoot, trashDirForRoot } = await imp('services/appDataPaths.js');
  assert.ok(journalFileForRoot(outside).includes('journals'));
  assert.ok(trashDirForRoot(outside).includes('trash'));

  fs.rmSync(tmp, { recursive: true, force: true });
});