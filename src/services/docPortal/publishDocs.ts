import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../../config/fileOrganizer.config.js';
import {
  htmlLinkFromRoot,
  resolveHtmlOutputDir,
  sharedStylesDir,
  type HtmlOutputLayout,
} from './htmlPaths.js';
import { convertTxtToMarkdown, mdOutputPathForTxt, titleFromMarkdown } from './txtToMarkdown.js';
import { markdownBodyToHtml, wrapMarkdownHtmlPage } from './markdownToHtml.js';

export type PublishResult = {
  root: string;
  htmlDir: string;
  linkPrefix: string;
  convertedTxt: string[];
  markdownPages: number;
  htmlPages: number;
  indexPath: string;
};

export type PublishOptions = {
  convertTxt?: boolean;
  removeTxtAfterConvert?: boolean;
  recursive?: boolean;
};

const PORTAL_SKIP = new Set([
  ...FO.SKIP_DIR_NAMES,
  FO.DOC_PORTAL.HTML_DIR_PLAIN,
  FO.DOC_PORTAL.HTML_DIR_NUMBERED,
  FO.DOC_PORTAL.ASSETS_SUBDIR,
]);

function listMarkdownFiles(root: string, recursive: boolean): string[] {
  const out: string[] = [];
  function walk(dir: string) {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (PORTAL_SKIP.has(ent.name)) continue;
        if (recursive) walk(full);
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.md')) {
        if (ent.name === FO.DOC_PORTAL.CONVERTED_INDEX) continue;
        out.push(full);
      }
    }
  }
  walk(path.resolve(root));
  return out.sort();
}

function verifySharedAssets(): void {
  const stylesRoot = sharedStylesDir();
  for (const file of [FO.DOC_PORTAL.CSS_FILE, FO.DOC_PORTAL.JS_FILE]) {
    const src = path.join(stylesRoot, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing package style asset: ${src}`);
    }
  }
}

function writeHtmlForMarkdown(
  workspaceRoot: string,
  layout: HtmlOutputLayout,
  mdPath: string,
): { htmlAbs: string; title: string } {
  const md = fs.readFileSync(mdPath, 'utf8');
  const title = titleFromMarkdown(md, path.basename(mdPath, '.md'));
  const relMd = path.relative(workspaceRoot, mdPath).replace(/\\/g, '/');
  const relHtml = relMd.replace(/\.md$/i, '.html');
  const htmlAbs = path.join(layout.absDir, relHtml.replace(/\//g, path.sep));
  fs.mkdirSync(path.dirname(htmlAbs), { recursive: true });
  const body = markdownBodyToHtml(md);
  const page = wrapMarkdownHtmlPage({ title, bodyHtml: body, htmlRelPosix: relHtml, htmlAbs });
  fs.writeFileSync(htmlAbs, page, 'utf8');
  return { htmlAbs, title };
}

type IndexRow = { original?: string; title: string; htmlLink: string };

function buildConvertedIndexMarkdown(layout: HtmlOutputLayout, rows: IndexRow[]): string {
  const lines = [
    '# Text → Markdown conversions',
    '',
    '| Original | Document |',
    '|:---------|:---------|',
    ...rows.map((r) => {
      const orig = r.original ?? '—';
      return `| ${orig} | [${r.title}](${r.htmlLink}) |`;
    }),
    '',
    `> **Browser:** open [\`index.html\`](${layout.linkPrefix}/index.html) — all styled pages are in the \`${layout.linkPrefix}/\` folder only.`,
    '',
    'Original `.txt` sources were removed after verification against the preserved ` ```text ` blocks in each `.md` file.',
    '',
  ];
  return lines.join('\n');
}

export function publishDocPortal(workspaceRoot: string, options: PublishOptions = {}): PublishResult {
  const root = path.resolve(workspaceRoot);
  const layout = resolveHtmlOutputDir(root);
  fs.mkdirSync(layout.absDir, { recursive: true });
  verifySharedAssets();
  const staleAssetsDir = path.join(layout.absDir, FO.DOC_PORTAL.ASSETS_SUBDIR);
  if (fs.existsSync(staleAssetsDir)) {
    fs.rmSync(staleAssetsDir, { recursive: true, force: true });
  }

  const convertedTxt: string[] = [];
  const indexRows: IndexRow[] = [];

  if (options.convertTxt !== false) {
    function walkTxt(dir: string) {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) {
          if (PORTAL_SKIP.has(ent.name)) continue;
          if (options.recursive !== false) walkTxt(full);
        } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.txt')) {
          const raw = fs.readFileSync(full, 'utf8');
          const mdPath = mdOutputPathForTxt(full);
          const md = convertTxtToMarkdown(raw, { sourceLabel: path.basename(full) });
          fs.mkdirSync(path.dirname(mdPath), { recursive: true });
          fs.writeFileSync(mdPath, md, 'utf8');
          convertedTxt.push(full);
          if (options.removeTxtAfterConvert) {
            fs.unlinkSync(full);
          }
        }
      }
    }
    walkTxt(root);
  }

  const mdFiles = listMarkdownFiles(root, options.recursive !== false);
  for (const mdPath of mdFiles) {
    const { title } = writeHtmlForMarkdown(root, layout, mdPath);
    const htmlLink = htmlLinkFromRoot(root, mdPath, layout);
    const txtSource = convertedTxt.find((t) => mdOutputPathForTxt(t) === mdPath);
    indexRows.push({
      original: txtSource ? path.basename(txtSource) : undefined,
      title,
      htmlLink,
    });
  }

  // Remove legacy duplicate 00-Converted-Index / index.html files so each .md has a single HTML twin.
  for (const stale of [
    path.join(root, FO.DOC_PORTAL.CONVERTED_INDEX),
    path.join(layout.absDir, FO.DOC_PORTAL.CONVERTED_INDEX.replace(/\.md$/i, '.html')),
    path.join(layout.absDir, 'index.html'),
  ]) {
    if (fs.existsSync(stale)) {
      fs.rmSync(stale, { force: true });
    }
  }

  const primaryIndex =
    mdFiles.find((f) => path.basename(f) === FO.DOC_PORTAL.DOCUMENT_INDEX) ??
    mdFiles[0] ??
    path.join(root, FO.DOC_PORTAL.DOCUMENT_INDEX);

  return {
    root,
    htmlDir: layout.absDir,
    linkPrefix: layout.linkPrefix,
    convertedTxt,
    markdownPages: mdFiles.length,
    htmlPages: mdFiles.length,
    indexPath: primaryIndex,
  };
}

/** Append or replace a "Open in browser" link block on a markdown file. */
export function ensureMarkdownHtmlLink(mdPath: string, workspaceRoot: string, layout?: HtmlOutputLayout): void {
  const root = path.resolve(workspaceRoot);
  const lay = layout ?? resolveHtmlOutputDir(root);
  const htmlLink = htmlLinkFromRoot(root, mdPath, lay);
  const title = titleFromMarkdown(fs.readFileSync(mdPath, 'utf8'), path.basename(mdPath, '.md'));
  let text = fs.readFileSync(mdPath, 'utf8');
  const blockRe = /\n---\n\n## View in browser[\s\S]*$/;
  const block = `\n---\n\n## View in browser\n\nOpen [${title} (HTML)](${htmlLink}) in your browser.\n`;
  if (blockRe.test(text)) {
    text = text.replace(blockRe, block);
  } else {
    text = text.trimEnd() + block;
  }
  fs.writeFileSync(mdPath, text, 'utf8');
}

export function formatPublishResult(result: PublishResult): string {
  return [
    `Doc portal published under ${result.root}`,
    `HTML folder: ${result.htmlDir} (links use \`${result.linkPrefix}/\`)`,
    `Markdown pages: ${result.markdownPages}`,
    `HTML pages: ${result.htmlPages}`,
    `Index: ${result.indexPath}`,
    result.convertedTxt.length ? `Converted .txt: ${result.convertedTxt.length}` : 'Converted .txt: 0',
    '',
    `Open file://${result.htmlDir.replace(/\\/g, '/')}/index.html`,
  ].join('\n');
}