import { walkFiles } from './walkService.js';
import { sha256File } from './hashService.js';

export type DuplicateGroup = {
  hash: string;
  size: number;
  files: string[];
};

export function findDuplicates(root: string, minSize = 1): DuplicateGroup[] {
  const files = walkFiles(root);
  const byHash = new Map<string, { size: number; files: string[] }>();

  for (const f of files) {
    if (f.size < minSize) continue;
    const hash = sha256File(f.abs);
    const slot = byHash.get(hash);
    if (slot) {
      slot.files.push(f.abs);
    } else {
      byHash.set(hash, { size: f.size, files: [f.abs] });
    }
  }

  const groups: DuplicateGroup[] = [];
  for (const [hash, { size, files }] of byHash) {
    if (files.length > 1) groups.push({ hash, size, files });
  }
  groups.sort((a, b) => b.files.length - a.files.length);
  return groups;
}