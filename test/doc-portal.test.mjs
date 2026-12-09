import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const dist = path.join(import.meta.dirname, '..', 'dist');
const imp = (rel) => import(pathToFileURL(path.join(dist, rel)).href);

const { convertTxtToMarkdown } = await imp('services/docPortal/txtToMarkdown.js');
const { htmlLinkFromRoot, resolveHtmlOutputDir } = await imp('services/docPortal/htmlPaths.js');
const { publishDocPortal } = await imp('services/docPortal/publishDocs.js');

test('txt converts to insurance-style markdown', () => {
  const md = convertTxtToMarkdown('Hello\n=====\nLine', { sourceLabel: 'README.txt', title: 'Hello' });
  assert.match(md, /^# Hello/);
  assert.match(md, /README\.txt/);
  assert.match(md, /```text/);
});

test('publish docs writes html with assets and index links', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-portal-'));
  const mdPath = path.join(dir, 'Sample Overview.md');
  fs.writeFileSync(mdPath, '# Sample Overview\n\n[test](other.md)\n', 'utf8');
  const layout = resolveHtmlOutputDir(dir);
  const result = publishDocPortal(dir, { convertTxt: false });
  assert.equal(result.markdownPages, 1);
  assert.equal(result.htmlPages, 1);
  const sampleHtml = path.join(layout.absDir, 'Sample Overview.html');
  assert.equal(fs.existsSync(sampleHtml), true);
  assert.equal(fs.existsSync(path.join(layout.absDir, 'index.html')), false);
  assert.equal(fs.existsSync(path.join(dir, '00-Converted-Index.md')), false);
  const htmlText = fs.readFileSync(sampleHtml, 'utf8');
  assert.match(htmlText, /rts-markdown-common\.css/);
  assert.match(htmlText, /rts-markdown-copy\.js/);
  assert.equal(fs.existsSync(path.join(layout.absDir, '_assets')), false);
  const link = htmlLinkFromRoot(dir, mdPath, layout);
  assert.match(link, /Sample/);
  fs.rmSync(dir, { recursive: true, force: true });
});