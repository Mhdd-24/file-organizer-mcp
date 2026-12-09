import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { env } from '../env.js';
import { listCategories } from '../services/categorizeService.js';
import { getTrashDir, getWorkdir, workspacesConfigPath } from '../services/workspaceService.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerStatusTool(server: McpServer): void {
  const cfg = FO.TOOLS.STATUS;
  server.tool(cfg.NAME, cfg.DESCRIPTION, {}, async () => {
    try {
      const work = getWorkdir();
      const workExists = fs.existsSync(work);
      const lines = [
        'File Organizer MCP status:',
        `- platform: ${process.platform}`,
        `- version: ${FO.SERVER.VERSION}`,
        `- activeWorkdir: ${work}`,
        `- envWorkdir: ${env.FO_WORKDIR}`,
        `- workdirExists: ${workExists}`,
        `- trashDir: ${getTrashDir()}`,
        `- workspacesConfig: ${workspacesConfigPath()}`,
        `- dryRunDefault: ${env.FO_DRY_RUN_DEFAULT}`,
        `- allowOutsideWorkdir: ${env.FO_ALLOW_OUTSIDE_WORKDIR}`,
        `- categories: ${listCategories().join(', ')}`,
      ];
      return toolText(lines.join('\n'), !workExists);
    } catch (error) {
      return toolError(error);
    }
  });
}