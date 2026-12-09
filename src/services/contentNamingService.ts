import path from 'node:path';
import { extractDocumentContent, ocrImage } from './extractService.js';
import { suggestName, type NameSuggestion } from './namingService.js';
import { getActiveProfile } from './naming/profileStore.js';

function firstMeaningfulLine(text: string): string | undefined {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3);
  for (const line of lines) {
    if (/^page\s+\d+/i.test(line)) continue;
    if (/^table of contents/i.test(line)) continue;
    return line.slice(0, 120);
  }
  return undefined;
}

export async function suggestNameFromContent(
  filePath: string,
  datePrefix: boolean,
): Promise<NameSuggestion & { source: string; preview?: string }> {
  const ext = path.extname(filePath).toLowerCase();
  let text = '';
  let source = 'filename';

  if (['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tif', '.tiff'].includes(ext)) {
    const ocr = await ocrImage(filePath, 1500);
    text = ocr.text;
    source = ocr.text ? 'ocr' : 'filename';
  } else {
    const doc = await extractDocumentContent(filePath, 3000);
    text = doc.text;
    source = doc.kind !== 'unsupported' && doc.text ? doc.kind : 'filename';
  }

  const line = text ? firstMeaningfulLine(text) : undefined;
  if (line) {
    const profile = getActiveProfile(path.dirname(filePath));
    const fakePath = path.join(path.dirname(filePath), `${line}${ext}`);
    const slug = suggestName(fakePath, datePrefix && profile.useMtimeForDate, line, profile);
    return {
      path: filePath,
      current: path.basename(filePath),
      suggested: slug.suggested,
      source,
      preview: line,
    };
  }

  const profile = getActiveProfile(path.dirname(filePath));
  const fallback = suggestName(filePath, datePrefix && profile.useMtimeForDate, undefined, profile);
  return { ...fallback, source: 'filename' };
}