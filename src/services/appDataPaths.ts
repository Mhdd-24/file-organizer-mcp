import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function configDir(): string {
  const base =
    process.platform === 'win32'
      ? path.join(process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'), 'file-organizer-mcp')
      : path.join(os.homedir(), '.config', 'file-organizer-mcp');
  fs.mkdirSync(base, { recursive: true });
  return base;
}

export function hashRoot(root: string): string {
  return crypto.createHash('sha256').update(path.normalize(root).toLowerCase()).digest('hex').slice(0, 16);
}

export function journalFileForRoot(scopeRoot: string): string {
  const dir = path.join(configDir(), 'journals', hashRoot(scopeRoot));
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'operations.jsonl');
}

export function trashDirForRoot(scopeRoot: string): string {
  const dir = path.join(configDir(), 'trash', hashRoot(scopeRoot));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}