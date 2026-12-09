import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { appendJournal } from '../services/journalService.js';
import {
  applyOrganizePlan,
  buildOrganizePlan,
  formatPlan,
  type OrganizeStrategy,
} from '../services/organizeService.js';
import { requireExecute } from '../utils/confirm.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerOrganizeTool(server: McpServer): void {
  const cfg = FO.TOOLS.ORGANIZE;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      root: z.string().describe(cfg.ROOT),
      strategy: z.enum(['category', 'extension', 'hierarchy', 'professional']).describe(cfg.STRATEGY),
      recursive: z.boolean().optional().describe(cfg.RECURSIVE),
      dryRun: z.boolean().optional().describe(cfg.DRY_RUN),
      confirm: z.boolean().optional().describe(cfg.CONFIRM),
    },
    async ({ root, strategy, recursive, dryRun, confirm }) => {
      try {
        const abs = resolvePath(root);
        if (!fs.existsSync(abs)) return toolText(`Not found: ${abs}`, true);
        const { canExecute } = requireExecute(
          dryRun ?? env.FO_DRY_RUN_DEFAULT,
          confirm,
        );
        const plan = buildOrganizePlan(abs, strategy as OrganizeStrategy, recursive ?? false);
        if (!canExecute) {
          return toolText(`DRY RUN\n\n${formatPlan(plan)}`);
        }
        applyOrganizePlan(plan);
        const entry =
          plan.operations.length > 0
            ? appendJournal({ op: 'organize', forward: plan.operations })
            : null;
        const tag = entry ? ` [journal ${entry.id}]` : '';
        return toolText(`Executed ${plan.operations.length} move(s).${tag}\n\n${formatPlan(plan)}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );
}