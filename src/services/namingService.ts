import fs from 'node:fs';
import path from 'node:path';

function slugifyBase(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 120);
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export type NameSuggestion = {
  current: string;
  suggested: string;
  path: string;
};

export function suggestName(filePath: string, datePrefix: boolean): NameSuggestion {
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);
  const slug = slugifyBase(base) || 'file';
  let prefix = '';
  if (datePrefix) {
    const mtime = fs.statSync(filePath).mtime;
    prefix = `${formatDate(mtime)} - `;
  }
  const suggested = `${prefix}${slug}${ext.toLowerCase()}`;
  return {
    path: filePath,
    current: path.basename(filePath),
    suggested,
  };
}