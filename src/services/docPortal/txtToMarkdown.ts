import path from 'node:path';

export type TxtConvertOptions = {
  title?: string;
  sourceLabel?: string;
  /** Preserve full raw body in a ```text fence (Insurance Details style). */
  preserveRawFence?: boolean;
};

function titleFromFilename(filePath: string): string {
  const base = path.basename(filePath, path.extname(filePath));
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function convertTxtToMarkdown(raw: string, options: TxtConvertOptions = {}): string {
  const title = options.title?.trim() || 'Converted document';
  const source = options.sourceLabel?.trim();
  const body = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trimEnd();

  const lines: string[] = [`# ${title}`, ''];
  if (source) {
    lines.push(`> **Source:** converted from \`${source}\` (original removed after verify)`, '');
  }
  if (options.preserveRawFence !== false) {
    lines.push('## Original content (preserved)', '', '```text', body, '```', '');
  } else {
    lines.push(body, '');
  }
  return lines.join('\n');
}

export function mdOutputPathForTxt(txtPath: string): string {
  const dir = path.dirname(txtPath);
  const base = path.basename(txtPath, path.extname(txtPath));
  const professional = base
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const name = professional.includes(' ') ? `${professional}.md` : `${base}.md`;
  return path.join(dir, name);
}

export function titleFromMarkdown(md: string, fallback: string): string {
  const m = md.match(/^#\s+(.+)$/m);
  return m?.[1]?.trim() || fallback;
}