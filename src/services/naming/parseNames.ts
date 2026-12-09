/** `01 - Folder Name` or `001 - Folder Name` */
const NUMBERED_FOLDER = /^(\d{2,3})\s-\s+(.+)$/;

/** `2026-12-02 - Org - Description.ext` or undated segments */
const FILE_DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})\s-\s+/;
const INDEX_FOLDER_OR_FILE = /^00\s-\s+/;

const NOISE_PATTERNS = [
  /\bfinal\s+final\b/gi,
  /\bnew\s+copy\b/gi,
  /\buntitled\b/gi,
  /\bdocument\s*0*\d+\b/gi,
  /\bscan\s*0*\d+\b/gi,
  /\bcopy\s*of\b/gi,
];

export function parseNumberedFolder(name: string): { number: string; title: string } | null {
  const m = name.match(NUMBERED_FOLDER);
  if (!m) return null;
  return { number: m[1], title: m[2].trim() };
}

export function isNumberedFolder(name: string): boolean {
  return NUMBERED_FOLDER.test(name);
}

export function isIndexName(name: string): boolean {
  return INDEX_FOLDER_OR_FILE.test(name);
}

export function parseProfessionalFileBase(baseName: string): {
  date?: string;
  segments: string[];
} {
  let rest = baseName;
  let date: string | undefined;
  const dm = rest.match(FILE_DATE_PREFIX);
  if (dm) {
    date = dm[1];
    rest = rest.slice(dm[0].length);
  }
  const segments = rest
    .split(/\s-\s/)
    .map((s) => s.trim())
    .filter(Boolean);
  return { date, segments };
}

export function stripNoiseFromDescription(text: string): string {
  let t = text;
  for (const p of NOISE_PATTERNS) {
    t = t.replace(p, ' ');
  }
  return t.replace(/\s+/g, ' ').trim();
}

export function looksLikePersonNameFolder(name: string): boolean {
  const parsed = parseNumberedFolder(name);
  const label = parsed?.title ?? name;
  if (isIndexName(label)) return false;
  const words = label.replace(/[,]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 6) return false;
  const capitalized = words.filter((w) => /^[A-Z]/.test(w)).length;
  return capitalized >= Math.ceil(words.length * 0.6);
}

export function folderNameEquals(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}