import { marked } from 'marked';
import { assetPrefixFromHtmlPath, sharedAssetHref } from './htmlPaths.js';
import { FO } from '../../config/fileOrganizer.config.js';

marked.setOptions({ gfm: true, breaks: false });

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function markdownBodyToHtml(markdown: string): string {
  return marked.parse(markdown, { async: false }) as string;
}

export function wrapMarkdownHtmlPage(options: {
  title: string;
  bodyHtml: string;
  htmlRelPosix: string;
  htmlAbs?: string;
}): string {
  const css = options.htmlAbs
    ? sharedAssetHref(options.htmlAbs, FO.DOC_PORTAL.CSS_FILE)
    : `${assetPrefixFromHtmlPath(options.htmlRelPosix)}${FO.DOC_PORTAL.ASSETS_SUBDIR}/${FO.DOC_PORTAL.CSS_FILE}`;
  const js = options.htmlAbs
    ? sharedAssetHref(options.htmlAbs, FO.DOC_PORTAL.JS_FILE)
    : `${assetPrefixFromHtmlPath(options.htmlRelPosix)}${FO.DOC_PORTAL.ASSETS_SUBDIR}/${FO.DOC_PORTAL.JS_FILE}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="${css}">
  <title>${escapeHtml(options.title)}</title>
</head>
<body data-theme="auto">
<article class="markdown-body">
${options.bodyHtml}
</article>
<script src="${js}"></script>
</body>
</html>
`;
}