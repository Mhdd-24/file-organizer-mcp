import fs from 'node:fs';
import path from 'node:path';
import type { RenameOp } from './types.js';
import { executeMove } from '../safeFsService.js';
import { appendJournal } from '../journalService.js';
import { ensureUniqueProfessionalPath } from './collision.js';
import { getActiveProfile } from './profileStore.js';
import { isProfessionalProfile } from './profileRegistry.js';

export function applyRenameBatch(
  ops: RenameOp[],
  options: { journalOp?: 'move' | 'organize' } = {},
): RenameOp[] {
  const profile = getActiveProfile();
  const useProf = isProfessionalProfile(profile);
  const executed: RenameOp[] = [];
  const forward: { from: string; to: string }[] = [];

  for (const op of ops) {
    if (!fs.existsSync(op.from)) continue;
    let to = op.to;
    if (useProf) {
      to = ensureUniqueProfessionalPath(to);
    }
    if (path.normalize(op.from).toLowerCase() === path.normalize(to).toLowerCase()) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    executeMove({ from: op.from, to });
    forward.push({ from: op.from, to });
    executed.push({ ...op, to });
  }

  if (forward.length) {
    appendJournal({ op: options.journalOp ?? 'move', forward });
  }
  return executed;
}