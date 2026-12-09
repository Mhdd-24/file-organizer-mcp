import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerDuplicatesTool } from './duplicatesTool.js';
import { registerMkdirTool } from './mkdirTool.js';
import { registerMoveTool } from './moveTool.js';
import { registerOrganizeTool } from './organizeTool.js';
import { registerScanTool } from './scanTool.js';
import { registerStatusTool } from './statusTool.js';
import { registerSuggestNamesTool } from './suggestNamesTool.js';
import { registerTrashTool } from './trashTool.js';
import { registerDriveTool } from './driveTool.js';
import { registerWorkspaceTools } from './workspaceTool.js';
import { registerExtractTools } from './extractTool.js';
import { registerHierarchyTools } from './hierarchyTool.js';
import { registerJournalTools } from './journalTool.js';
import { registerNamingStandardsTools } from './namingStandardsTool.js';
import { registerDocPortalTools } from './docPortalTool.js';

export function registerTools(server: McpServer): void {
  registerStatusTool(server);
  registerDriveTool(server);
  registerWorkspaceTools(server);
  registerScanTool(server);
  registerDuplicatesTool(server);
  registerSuggestNamesTool(server);
  registerExtractTools(server);
  registerOrganizeTool(server);
  registerHierarchyTools(server);
  registerMkdirTool(server);
  registerMoveTool(server);
  registerTrashTool(server);
  registerJournalTools(server);
  registerNamingStandardsTools(server);
  registerDocPortalTools(server);
}