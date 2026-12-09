import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import path from 'node:path';
import { FO } from '../config/fileOrganizer.config.js';
import {
  addWorkspace,
  getTrashDir,
  getWorkdir,
  listWorkspaces,
  setActiveWorkspace,
  workspacesConfigPath,
} from '../services/workspaceService.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerWorkspaceTools(server: McpServer): void {
  const listCfg = FO.TOOLS.LIST_WORKSPACES;
  server.tool(listCfg.NAME, listCfg.DESCRIPTION, {}, async () => {
    try {
      const active = getWorkdir();
      const trash = getTrashDir();
      const lines = [
        `Active workdir: ${active}`,
        `Trash: ${trash}`,
        `Config: ${workspacesConfigPath()}`,
        '',
        ...listWorkspaces().map(
          (w) => `${w.active ? '*' : ' '} ${w.name}\t${w.path}`,
        ),
      ];
      return toolText(lines.join('\n'));
    } catch (error) {
      return toolError(error);
    }
  });

  const setCfg = FO.TOOLS.SET_WORKSPACE;
  server.tool(
    setCfg.NAME,
    setCfg.DESCRIPTION,
    {
      name: z.string().optional().describe(setCfg.NAME_FIELD),
      workspacePath: z.string().optional().describe(setCfg.PATH_FIELD),
    },
    async ({ name, workspacePath }) => {
      try {
        if (!name && !workspacePath) {
          throw new Error('Provide name or workspacePath');
        }
        const norm = workspacePath ? resolvePath(workspacePath) : undefined;
        setActiveWorkspace({ name, path: norm });
        return toolText(`Active workspace: ${getWorkdir()}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  const addCfg = FO.TOOLS.ADD_WORKSPACE;
  server.tool(
    addCfg.NAME,
    addCfg.DESCRIPTION,
    {
      name: z.string().describe(addCfg.NAME_FIELD),
      workspacePath: z.string().describe(addCfg.PATH_FIELD),
      makeActive: z.boolean().optional().describe(addCfg.MAKE_ACTIVE),
    },
    async ({ name, workspacePath, makeActive }) => {
      try {
        addWorkspace(name, path.normalize(workspacePath), makeActive ?? false);
        return toolText(
          `Registered "${name}" → ${path.normalize(workspacePath)}\nActive: ${getWorkdir()}`,
        );
      } catch (error) {
        return toolError(error);
      }
    },
  );
}