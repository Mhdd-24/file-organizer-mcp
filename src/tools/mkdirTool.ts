import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import { mkdirSafe } from '../services/safeFsService.js';
import { suggestFolderNameWithProfile } from '../services/naming/profileRegistry.js';
import { getActiveProfile } from '../services/naming/profileStore.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerMkdirTool(server: McpServer): void {
  const cfg = FO.TOOLS.MKDIR;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      path: z.string().describe(cfg.PATH),
      applyNaming: z.boolean().optional().describe('Apply active folder naming (NN - Title)'),
    },
    async ({ path: dirPath, applyNaming }) => {
      try {
        let abs = resolvePath(dirPath);
        if (applyNaming) {
          const parent = path.dirname(abs);
          const title = path.basename(abs);
          const profile = getActiveProfile(parent);
          const named = suggestFolderNameWithProfile(parent, title, profile);
          abs = path.join(parent, named);
        }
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