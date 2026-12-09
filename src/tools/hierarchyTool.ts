import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { loadHierarchy, saveHierarchy, type HierarchyRule } from '../services/hierarchyService.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

const ruleSchema = z.object({
  match: z.object({
    category: z.string().optional(),
    ext: z.string().optional(),
    extIn: z.array(z.string()).optional(),
  }),
  folder: z.string().min(1),
});

export function registerHierarchyTools(server: McpServer): void {
  const getCfg = FO.TOOLS.HIERARCHY_GET;
  server.tool(
    getCfg.NAME,
    getCfg.DESCRIPTION,
    {
      root: z.string().optional().describe(getCfg.ROOT),
    },
    async ({ root }) => {
      try {
        const abs = root ? resolvePath(root) : resolvePath('.');
        if (!fs.existsSync(abs)) return toolText(`Not found: ${abs}`, true);
        const cfg = loadHierarchy(abs);
        return toolText(JSON.stringify({ root: abs, ...cfg }, null, 2));
      } catch (error) {
        return toolError(error);
      }
    },
  );

  const saveCfg = FO.TOOLS.HIERARCHY_SAVE;
  server.tool(
    saveCfg.NAME,
    saveCfg.DESCRIPTION,
    {
      root: z.string().optional().describe(saveCfg.ROOT),
      rules: z.array(ruleSchema).describe(saveCfg.RULES),
      defaultFolder: z.string().optional().describe(saveCfg.DEFAULT_FOLDER),
      namingProfileId: z
        .enum(['professional', 'kebab-case', 'snake_case', 'title-case', 'original', 'custom'])
        .optional()
        .describe('Naming profile id stored with rules'),
    },
    async ({ root, rules, defaultFolder, namingProfileId }) => {
      try {
        const abs = root ? resolvePath(root) : resolvePath('.');
        if (!fs.existsSync(abs)) return toolText(`Not found: ${abs}`, true);
        const file = saveHierarchy(
          {
            rules: rules as HierarchyRule[],
            defaultFolder: defaultFolder ?? loadHierarchy(abs).defaultFolder,
            namingProfileId,
          },
          abs,
        );
        return toolText(`Saved hierarchy rules:\n${file}\n\n${JSON.stringify({ rules, defaultFolder }, null, 2)}`);
      } catch (error) {
        return toolError(error);
      }
    },
  );
}