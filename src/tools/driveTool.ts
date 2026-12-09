import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { FO } from '../config/fileOrganizer.config.js';
import { listDrives } from '../services/driveService.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerDriveTool(server: McpServer): void {
  const cfg = FO.TOOLS.LIST_DRIVES;
  server.tool(cfg.NAME, cfg.DESCRIPTION, {}, async () => {
    try {
      const drives = listDrives();
      const lines = drives.map((d) => `${d.id}\t${d.path}\t${d.label}`);
      return toolText(['Mounted drives:', ...lines].join('\n'));
    } catch (error) {
      return toolError(error);
    }
  });
}