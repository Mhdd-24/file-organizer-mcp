const ISO_IN_TEXT =
  /\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b|\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/g;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIso(y: number, m: number, d: number): string | undefined {
  if (m < 1 || m > 12 || d < 1 || d > 31) return undefined;
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** Extract first plausible document date from content (not file metadata). */
export function extractDocumentDateFromText(text: string): string | undefined {
  if (!text?.trim()) return undefined;
  const matches = [...text.matchAll(ISO_IN_TEXT)];
  for (const m of matches) {
    if (m[1]) {
      const iso = toIso(Number(m[1]), Number(m[2]), Number(m[3]));
      if (iso) return iso;
    } else if (m[6]) {
      const iso = toIso(Number(m[6]), Number(m[5]), Number(m[4]));
      if (iso) return iso;
    }
  }
  return undefined;
}

export function isValidIsoDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
}