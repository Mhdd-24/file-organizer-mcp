import { FO } from '../config/fileOrganizer.config.js';

const extToCategory = new Map<string, string>();

for (const [category, exts] of Object.entries(FO.CATEGORIES)) {
  for (const ext of exts) {
    extToCategory.set(ext.toLowerCase(), category);
  }
}

export function categorizeByExtension(ext: string): string {
  const key = ext.toLowerCase();
  return extToCategory.get(key) ?? 'other';
}

export function listCategories(): string[] {
  return [...Object.keys(FO.CATEGORIES), 'other'];
}