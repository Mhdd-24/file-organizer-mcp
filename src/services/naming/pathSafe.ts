import path from 'node:path';

const WIN_RESERVED = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  'COM1',
  'COM2',
  'COM3',
  'COM4',
  'COM5',
  'COM6',
  'COM7',
  'COM8',
  'COM9',
  'LPT1',
  'LPT2',
  'LPT3',
  'LPT4',
  'LPT5',
  'LPT6',
  'LPT7',
  'LPT8',
  'LPT9',
]);

const INVALID_CHARS = /[<>:"/\\|?*\u0000-\u001f]/g;

export function sanitizePathSegment(name: string, maxLen = 200): string {
  let s = name.normalize('NFC').replace(INVALID_CHARS, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\.+$/, '');
  if (!s) s = 'Untitled';
  const base = path.basename(s);
  if (WIN_RESERVED.has(base.toUpperCase())) {
    s = `_${s}`;
  }
  if (s.length > maxLen) s = s.slice(0, maxLen).trim();
  return s;
}

export function validateSegment(name: string): string[] {
  const issues: string[] = [];
  if (INVALID_CHARS.test(name)) issues.push('Contains invalid path characters');
  if (name.length > 240) issues.push('Segment too long for safe paths');
  const base = path.basename(name).replace(/\.[^.]+$/, '');
  if (WIN_RESERVED.has(base.toUpperCase())) issues.push('Windows reserved device name');
  return issues;
}