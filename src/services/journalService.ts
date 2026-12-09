import fs from 'node:fs';
import path from 'node:path';
import { getWorkdir } from './workspaceService.js';
import { executeMove } from './safeFsService.js';

export type JournalEntry = {
  id: string;
  at: string;
  op: 'move' | 'trash' | 'organize';
  forward: { from: string; to: string }[];
};

function journalFile(): string {
  const dir = path.join(getWorkdir(), '.file-organizer-journal');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'operations.jsonl');
}

export function appendJournal(entry: Omit<JournalEntry, 'id' | 'at'>): JournalEntry {
  const full: JournalEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    ...entry,
  };
  fs.appendFileSync(journalFile(), `${JSON.stringify(full)}\n`, 'utf8');
  return full;
}

export function readJournal(limit = 50): JournalEntry[] {
  const file = journalFile();
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean);
  return lines
    .slice(-limit)
    .map((l) => JSON.parse(l) as JournalEntry)
    .reverse();
}

/** Undo one journal entry (reverse moves). Skips missing files. */
export function rollbackEntry(entryId: string): string[] {
  const entries = readJournal(500);
  const entry = entries.find((e) => e.id === entryId);
  if (!entry) throw new Error(`Journal entry not found: ${entryId}`);
  const done: string[] = [];
  for (const pair of [...entry.forward].reverse()) {
    if (!fs.existsSync(pair.to)) {
      done.push(`SKIP missing: ${pair.to}`);
      continue;
    }
    executeMove({ from: pair.to, to: pair.from });
    done.push(`Restored: ${pair.from}`);
  }
  return done;
}

export function rollbackLast(count = 1): string[] {
  const entries = readJournal(count);
  if (!entries.length) return ['No journal entries to rollback.'];
  const lines: string[] = [];
  for (const e of entries) {
    lines.push(`--- ${e.id} (${e.op}) ---`);
    lines.push(...rollbackEntry(e.id));
  }
  return lines;
}