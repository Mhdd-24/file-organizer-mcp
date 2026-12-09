const SMALL_WORDS = new Set([
  'and',
  'or',
  'of',
  'for',
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'to',
  'by',
  'with',
  'as',
  'from',
]);

const ACRONYMS = new Set([
  'PDF',
  'KYC',
  'UAE',
  'GST',
  'VAT',
  'MRI',
  'ECG',
  'EKG',
  'ID',
  'API',
  'HTML',
  'JSON',
  'XML',
  'CSV',
  'SQL',
  'URL',
  'HTTP',
  'HTTPS',
  'MRI',
  'CT',
  'ICU',
  'OPD',
  'IPD',
  'PAN',
  'AADHAAR',
  'OCR',
  'MCP',
  'INV',
]);

function preserveAcronymToken(token: string): string {
  const upper = token.toUpperCase();
  if (ACRONYMS.has(upper)) return upper;
  if (/^[A-Z]{2,6}$/.test(token)) return token.toUpperCase();
  return token;
}

export function toTitleCasePhrase(
  input: string,
  options: { properNouns?: string[]; preserveAcronyms?: boolean } = {},
): string {
  const proper = new Set((options.properNouns ?? []).map((p) => p.toLowerCase()));
  const cleaned = input
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';

  const words = cleaned.split(' ');
  return words
    .map((word, i) => {
      const lower = word.toLowerCase();
      if (proper.has(lower)) {
        return options.properNouns?.find((p) => p.toLowerCase() === lower) ?? word;
      }
      if (options.preserveAcronyms !== false) {
        const ac = preserveAcronymToken(word);
        if (ac !== word && ac.toUpperCase() === ac) return ac;
      }
      if (i > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export { ACRONYMS, SMALL_WORDS };