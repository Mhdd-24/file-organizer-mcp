import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FO } from '../../config/fileOrganizer.config.js';

export type HtmlOutputLayout = {
  absDir: string;
  /** Prefix for markdown links from workspace root (e.g. `html` or `01 - HTML`). */
  linkPrefix: string;
};

export function resolveHtmlOutputDir(workspaceRoot: string): HtmlOutputLayout {
  const root = path.resolve(workspaceRoot);
  const plain = path.join(root, FO.DOC_PORTAL.HTML_DIR_PLAIN);
  return { absDir: plain, linkPrefix: FO.DOC_PORTAL.HTML_DIR_PLAIN };
}

/** `html/Page.html` or `01 - HTML/a/b.html` with encoded segments. */
export function htmlLinkFromRoot(workspaceRoot: string, mdAbs: string, layout: HtmlOutputLayout): string {
  const relMd = path.relative(workspaceRoot, mdAbs).replace(/\\/g, '/');
  const relHtml = relMd.replace(/\.md$/i, '.html');
  const encoded = relHtml
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `${layout.linkPrefix}/${encoded}`;
}

/** `_assets/` prefix from an HTML file at `htmlRel` (posix, relative to html root). */
export function assetPrefixFromHtmlPath(htmlRelPosix: string): string {
  const depth = htmlRelPosix.replace(/\\/g, '/').split('/').length - 1;
  if (depth <= 0) return '';
  return '../'.repeat(depth);
}

/** Shared styles directory from @mhdd_24/markitdown-mcp (fallback to local styles/). */
export function sharedStylesDir(): string {
  const pkgRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    '..',
    '..',
  );
  const fromMarkitdown = path.join(pkgRoot, 'node_modules', '@mhdd_24', 'markitdown-mcp', 'styles');
  if (fs.existsSync(fromMarkitdown)) return fromMarkitdown;
  return path.join(pkgRoot, 'styles');
}

/** Resolve href from a generated HTML file to a shared style asset (relative on same drive, file:// otherwise). */
export function sharedAssetHref(htmlAbs: string, assetFileName: string): string {
  const target = path.join(sharedStylesDir(), assetFileName);
  const fromDir = path.dirname(path.resolve(htmlAbs));
  const sameRoot = path.parse(fromDir).root.toLowerCase() === path.parse(target).root.toLowerCase();
  if (sameRoot) {
    const rel = path.relative(fromDir, target).replace(/\\/g, '/');
    return rel
      .split('/')
      .map((seg) => (seg === '.' || seg === '..' ? seg : encodeURIComponent(seg)))
      .join('/');
  }
  return pathToFileURL(target).href;
}
