import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { walkFiles } from '../services/walkService.js';
import { validateTree } from '../services/naming/validateNaming.js';
import { getActiveProfile } from '../services/naming/profileStore.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerScanTool(server: McpServer): void {
  const cfg = FO.TOOLS.SCAN;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      root: z.string().describe(cfg.ROOT),
      maxDepth: z.number().int().min(0).max(50).optional().describe(cfg.MAX_DEPTH),
      checkNaming: z.boolean().optional().describe('Include naming-standard validation summary'),
    },
    async ({ root, maxDepth, checkNaming }) => {
      try {
        const abs = resolvePath(root);
        if (!fs.existsSync(abs)) return toolText(`Not found: ${abs}`, true);
        const files = walkFiles(abs, { maxDepth: maxDepth ?? 20 });
        const byCat = new Map<string, number>();
        for (const f of files) {
          byCat.set(f.category, (byCat.get(f.category) ?? 0) + 1);
        }
        const summary = [...byCat.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => `  ${k}: ${v}`)
          .join('\n');
        const sample = files
          .slice(0, 30)
          .map((f) => `  ${f.rel}  (${f.category}, ${f.size} B)`)
          .join('\n');
        const more = files.length > 30 ? `\n  … ${files.length - 30} more files` : '';
        let namingBlock = '';
        if (checkNaming) {
          const profile = getActiveProfile(abs);
          const issues = validateTree(abs, profile).filter((i) => i.severity !== 'info');
          namingBlock = `\n\nNaming (${profile.id}): ${issues.length} issue(s) — use fo_validate_names for detail`;
        }
        return toolText(
          `Scan: ${abs}\nFiles: ${files.length}\nBy category:\n${summary || '  (none)'}\n\nSample:\n${sample || '  (none)'}${more}${namingBlock}`,
        );
      } catch (error) {
        return toolError(error);
      }
    },
  );
}