import fs from 'node:fs';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { categorizeByExtension } from './categorizeService.js';
import { loadHierarchy, resolveHierarchyFolder, type HierarchyConfig } from './hierarchyService.js';
import { formatFolderNumber } from './naming/professionalNaming.js';
import { executeMove, planMove, type MoveOp } from './safeFsService.js';
import { walkFiles, type WalkEntry } from './walkService.js';

export type OrganizeStrategy = 'category' | 'extension' | 'hierarchy' | 'professional';

export type OrganizePlan = {
  root: string;
  strategy: OrganizeStrategy;
  operations: MoveOp[];
};

function targetSubfolder(
  strategy: OrganizeStrategy,
  file: WalkEntry,
  hierarchyConfig?: HierarchyConfig,
): string {
  if (strategy === 'hierarchy' && hierarchyConfig) {
    return resolveHierarchyFolder(file, hierarchyConfig);
  }
  if (strategy === 'professional') {
    const cat = categorizeByExtension(file.ext);
    const order = (FO.PROFESSIONAL_CATEGORY_ORDER as readonly string[]).indexOf(cat);
    const label = FO.PROFESSIONAL_CATEGORY_LABELS[cat] ?? 'Other';
    const seq = order >= 0 ? order + 1 : 99;
    const num = formatFolderNumber(seq, FO.PROFESSIONAL_CATEGORY_ORDER.length);
    return `${num} - ${label}`;
  }
  if (strategy === 'category') {
    return categorizeByExtension(file.ext);
  }
  const clean = file.ext.replace(/^\./, '') || 'no-extension';
  return clean;
}

export function buildOrganizePlan(
  root: string,
  strategy: OrganizeStrategy,
  recursive: boolean,
): OrganizePlan {
  const rootNorm = path.normalize(root);
  const files = recursive
    ? walkFiles(rootNorm, { maxDepth: 50 })
    : fs.readdirSync(rootNorm, { withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => {
          const abs = path.join(rootNorm, e.name);
          const st = fs.statSync(abs);
          const ext = path.extname(e.name).toLowerCase();
          return {
            abs,
            rel: e.name,
            size: st.size,
            ext,
            category: categorizeByExtension(ext),
          };
        });

  const hierarchyConfig = strategy === 'hierarchy' ? loadHierarchy(rootNorm) : undefined;

  const operations: MoveOp[] = [];
  for (const f of files) {
    const sub = targetSubfolder(strategy, f, hierarchyConfig);
    const destDir = path.join(rootNorm, sub);
    const relFromRoot = path.relative(rootNorm, f.abs);
    if (relFromRoot.startsWith('..')) continue;
    const parts = relFromRoot.split(path.sep);
    if (!recursive && parts.length > 1) continue;
    if (recursive && parts.length > 0 && parts[0] === sub) continue;
    operations.push(planMove(f.abs, destDir));
  }
  return { root: rootNorm, strategy, operations };
}

export function applyOrganizePlan(plan: OrganizePlan): void {
  const dirs = new Set(plan.operations.map((o) => path.dirname(o.to)));
  for (const d of dirs) {
    fs.mkdirSync(d, { recursive: true });
  }
  for (const op of plan.operations) {
    executeMove(op);
  }
}

export function formatPlan(plan: OrganizePlan): string {
  if (!plan.operations.length) return 'No files to organize (already grouped or folder empty).';
  const lines = plan.operations.slice(0, 200).map((o) => `  ${o.from}\n    → ${o.to}`);
  const more =
    plan.operations.length > 200 ? `\n  … and ${plan.operations.length - 200} more` : '';
  return [
    `Organize plan (${plan.strategy}) under ${plan.root}`,
    `Operations: ${plan.operations.length}`,
    ...lines,
    more,
  ]
    .filter(Boolean)
    .join('\n');
}