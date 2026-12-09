import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { appendJournal } from '../services/journalService.js';
import { suggestFileNameWithProfile } from '../services/naming/profileRegistry.js';
import { getActiveProfile } from '../services/naming/profileStore.js';
import { executeMove, mkdirSafe, planMove } from '../services/safeFsService.js';
import { requireExecute } from '../utils/confirm.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerMoveTool(server: McpServer): void {
  const cfg = FO.TOOLS.MOVE;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      sources: z.union([z.string(), z.array(z.string()).min(1)]).describe(cfg.SOURCES),
      destDir: z.string().describe(cfg.DEST_DIR),
      dryRun: z.boolean().optional().describe(cfg.DRY_RUN),
      confirm: z.boolean().optional().describe(cfg.CONFIRM),
      applyFileNaming: z.boolean().optional().describe('Rename files to match active profile when moving'),
    },
    async ({ sources, destDir, dryRun, confirm, applyFileNaming }) => {
      try {
        const { canExecute } = requireExecute(
          dryRun ?? env.FO_DRY_RUN_DEFAULT,
          confirm,
        );
        const dest = resolvePath(destDir);
        mkdirSafe(dest);
        const list = (Array.isArray(sources) ? sources : [sources]).map(resolvePath);
        const profile = getActiveProfile(dest);
        const ops = list.map((src) => {
          if (!fs.existsSync(src)) throw new Error(`Not found: ${src}`);
          const base = applyFileNaming
            ? suggestFileNameWithProfile(src, profile)
            : undefined;
          return planMove(src, dest, base);
        });
        const preview = ops.map((o) => `  ${o.from}\n    → ${o.to}`).join('\n');
        if (!canExecute) {
          return toolText(`DRY RUN — ${ops.length} move(s):\n${preview}`);
        }
        for (const op of ops) executeMove(op);
        const entry = appendJournal({ op: 'move', forward: ops });
        return toolText(`Moved ${ops.length} item(s) [journal ${entry.id}]:\n${preview}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );
}