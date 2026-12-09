import fs from 'node:fs';
import path from 'node:path';

export function pathExists(p: string): boolean {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

/** Professional collision: `Name (02).ext` with zero-padded suffix from 02 */
export function ensureUniqueProfessionalPath(dest: string): string {
  if (!pathExists(dest)) return dest;
  const dir = path.dirname(dest);
  const ext = path.extname(dest);
  const base = path.basename(dest, ext);
  let n = 2;
  let candidate = dest;
  while (pathExists(candidate)) {
    const suffix = String(n).padStart(2, '0');
    candidate = path.join(dir, `${base} (${suffix})${ext}`);
    n += 1;
    if (n > 99) {
      candidate = path.join(dir, `${base} (${n})${ext}`);
    }
  }
  return candidate;
}

export function ensureUniqueLegacyPath(dest: string): string {
  if (!pathExists(dest)) return dest;
  const dir = path.dirname(dest);
  const ext = path.extname(dest);
  const base = path.basename(dest, ext);
  let n = 1;
  let candidate = dest;
  while (pathExists(candidate)) {
    candidate = path.join(dir, `${base} (${n})${ext}`);
    n += 1;
  }
  return candidate;
}