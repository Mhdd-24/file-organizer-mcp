import fs from 'node:fs';
import path from 'node:path';

export type ExtractResult = {
  path: string;
  kind: 'text' | 'pdf' | 'docx' | 'unsupported';
  text: string;
  warning?: string;
};

function stripXml(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractPdf(buf: Buffer): Promise<string> {
  const mod = await import('pdf-parse');
  const pdfParse =
    (mod as { default?: (b: Buffer) => Promise<{ text: string }> }).default ??
    (mod as unknown as (b: Buffer) => Promise<{ text: string }>);
  const result = await pdfParse(buf);
  return (result.text ?? '').trim();
}

function extractDocx(buf: Buffer): string {
  const zipScan = buf.toString('latin1');
  if (!zipScan.includes('word/document.xml')) {
    throw new Error('Not a valid docx');
  }
  const start = zipScan.indexOf('<w:body');
  const end = zipScan.indexOf('</w:body>');
  if (start === -1 || end === -1) return '';
  return stripXml(zipScan.slice(start, end)).slice(0, 8000);
}

export async function extractDocumentContent(filePath: string, maxChars = 4000): Promise<ExtractResult> {
  const ext = path.extname(filePath).toLowerCase();
  if (['.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.log'].includes(ext)) {
    const text = fs.readFileSync(filePath, 'utf8').slice(0, maxChars);
    return { path: filePath, kind: 'text', text };
  }
  if (ext === '.pdf') {
    const buf = fs.readFileSync(filePath);
    const text = (await extractPdf(buf)).slice(0, maxChars);
    return { path: filePath, kind: 'pdf', text };
  }
  if (ext === '.docx') {
    const buf = fs.readFileSync(filePath);
    const text = extractDocx(buf).slice(0, maxChars);
    return { path: filePath, kind: 'docx', text };
  }
  return {
    path: filePath,
    kind: 'unsupported',
    text: '',
    warning: `No extractor for ${ext}. Try fo_ocr_image for images.`,
  };
}

export async function ocrImage(filePath: string, maxChars = 2000): Promise<ExtractResult> {
  const ext = path.extname(filePath).toLowerCase();
  if (!['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif', '.tif', '.tiff'].includes(ext)) {
    throw new Error(`Not an image type: ${ext}`);
  }
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      const {
        data: { text },
      } = await worker.recognize(filePath);
      return {
        path: filePath,
        kind: 'text',
        text: (text ?? '').trim().slice(0, maxChars),
      };
    } finally {
      await worker.terminate();
    }
  } catch (e) {
    return {
      path: filePath,
      kind: 'unsupported',
      text: '',
      warning: `OCR failed: ${e instanceof Error ? e.message : String(e)}. Install tesseract.js / system deps.`,
    };
  }
}