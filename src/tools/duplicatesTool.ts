import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { findDuplicates } from '../services/duplicateService.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerDuplicatesTool(server: McpServer): void {
  const cfg = FO.TOOLS.FIND_DUPLICATES;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      root: z.string().describe(cfg.ROOT),
      minSize: z.number().int().min(0).optional().describe(cfg.MIN_SIZE),
    },
    async ({ root, minSize }) => {
      try {
        const abs = resolvePath(root);
        if (!fs.existsSync(abs)) return toolText(`Not found: ${abs}`, true);
        const groups = findDuplicates(abs, minSize ?? 1);
        if (!groups.length) {
          return toolText(`No duplicate content groups under ${abs}`);
        }
        const lines = groups.slice(0, 25).flatMap((g) => [
          `Hash ${g.hash.slice(0, 12)}… (${g.size} B, ${g.files.length} files):`,
          ...g.files.map((f) => `  - ${f}`),
        ]);
        const more =
          groups.length > 25 ? `\n… and ${groups.length - 25} more duplicate groups` : '';
        return toolText(
          `Duplicate groups under ${abs}: ${groups.length}\n\n${lines.join('\n')}${more}`,
        );
      } catch (error) {
        return toolError(error);
      }
    },
  );
}