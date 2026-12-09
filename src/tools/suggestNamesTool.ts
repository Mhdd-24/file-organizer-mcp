import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { suggestNameFromContent } from '../services/contentNamingService.js';
import { suggestName } from '../services/namingService.js';
import { defaultProfile } from '../services/naming/profileRegistry.js';
import type { NamingProfileId } from '../services/naming/types.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerSuggestNamesTool(server: McpServer): void {
  const cfg = FO.TOOLS.SUGGEST_NAMES;
  server.tool(
    cfg.NAME,
    cfg.DESCRIPTION,
    {
      paths: z.union([z.string(), z.array(z.string()).min(1)]).describe(cfg.PATHS),
      datePrefix: z.boolean().optional().describe(cfg.DATE_PREFIX),
      fromContent: z.boolean().optional().describe(cfg.FROM_CONTENT),
      profileId: z
        .enum(['professional', 'kebab-case', 'snake_case', 'title-case', 'original', 'custom'])
        .optional()
        .describe(cfg.PROFILE),
    },
    async ({ paths, datePrefix, fromContent, profileId }) => {
      try {
        const list = (Array.isArray(paths) ? paths : [paths]).map(resolvePath);
        const lines: string[] = [];
        for (const p of list) {
          if (!fs.existsSync(p) || !fs.statSync(p).isFile()) {
            lines.push(`SKIP (not a file): ${p}`);
            continue;
          }
          const profile = profileId ? { ...defaultProfile(profileId as NamingProfileId), id: profileId as NamingProfileId } : undefined;
          const s = fromContent
            ? await suggestNameFromContent(p, datePrefix ?? false)
            : suggestName(p, datePrefix ?? false, undefined, profile);
          let extra = '';
          if (fromContent && 'preview' in s) {
            const c = s as typeof s & { source?: string; preview?: string };
            if (c.preview) {
              extra = `\n  source:    ${c.source ?? 'content'}\n  preview:   ${c.preview}`;
            }
          }
          lines.push(`${s.path}\n  current:   ${s.current}\n  suggested: ${s.suggested}${extra}`);
        }
        return toolText(lines.join('\n\n'));
      } catch (error) {
        return toolError(error);
      }
    },
  );
}