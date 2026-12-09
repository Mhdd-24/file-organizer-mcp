import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { FO } from '../config/fileOrganizer.config.js';
import { mkdirSafe } from '../services/safeFsService.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerMkdirTool(server: McpServer): void {
  const cfg = FO.TOOLS.MKDIR;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    { path: z.string().describe(cfg.PATH) },
    async ({ path: dirPath }) => {
      try {
        const abs = resolvePath(dirPath);
        const result = mkdirSafe(abs);
        return toolText(
          result.created ? `Created directory: ${result.path}` : `Already exists: ${result.path}`,
        );
      } catch (error) {
        return toolError(error);
      }
    },
  );
}