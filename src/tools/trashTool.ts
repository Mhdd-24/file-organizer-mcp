import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { appendJournal } from '../services/journalService.js';
import { applyTrash, planTrash } from '../services/trashService.js';
import { getTrashDir } from '../services/workspaceService.js';
import { requireExecute } from '../utils/confirm.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerTrashTool(server: McpServer): void {
  const cfg = FO.TOOLS.TRASH;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      paths: z.union([z.string(), z.array(z.string()).min(1)]).describe(cfg.PATHS),
      dryRun: z.boolean().optional().describe(cfg.DRY_RUN),
      confirm: z.boolean().optional().describe(cfg.CONFIRM),
    },
    async ({ paths, dryRun, confirm }) => {
      try {
        const { canExecute } = requireExecute(
          dryRun ?? env.FO_DRY_RUN_DEFAULT,
          confirm,
        );
        const list = (Array.isArray(paths) ? paths : [paths]).map(resolvePath);
        for (const p of list) {
          if (!fs.existsSync(p)) throw new Error(`Not found: ${p}`);
        }
        const ops = planTrash(list);
        const preview = ops.map((o) => `  ${o.from}\n    → ${o.to}`).join('\n');
        if (!canExecute) {
          return toolText(`DRY RUN — trash to ${getTrashDir()}\n${preview}`);
        }
        applyTrash(ops);
        const entry = appendJournal({ op: 'trash', forward: ops });
        return toolText(
          `Trashed ${ops.length} item(s) → ${getTrashDir()} [journal ${entry.id}]\n${preview}`,
        );
      } catch (error) {
        return toolError(error);
      }
    },
  );
}