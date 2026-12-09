import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';
import { extractDocumentContent, ocrImage } from '../services/extractService.js';
import { resolvePath } from '../utils/paths.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerExtractTools(server: McpServer): void {
  const extCfg = FO.TOOLS.EXTRACT_CONTENT;
  server.tool(
    extCfg.NAME,
    extCfg.DESCRIPTION,
    {
      path: z.string().describe(extCfg.PATH),
      maxChars: z.number().int().positive().optional().describe(extCfg.MAX_CHARS),
    },
    async ({ path: filePath, maxChars }) => {
      try {
        const abs = resolvePath(filePath);
        if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
          return toolText(`Not a file: ${abs}`, true);
        }
        const result = await extractDocumentContent(abs, maxChars ?? 4000);
        const parts = [
          `Path: ${result.path}`,
          `Kind: ${result.kind}`,
          result.warning ? `Warning: ${result.warning}` : '',
          '---',
          result.text || '(empty)',
        ].filter(Boolean);
        return toolText(parts.join('\n'), result.kind === 'unsupported' && !result.text);
      } catch (error) {
        return toolError(error);
      }
    },
  );

  const ocrCfg = FO.TOOLS.OCR_IMAGE;
  server.tool(
    ocrCfg.NAME,
    ocrCfg.DESCRIPTION,
    {
      path: z.string().describe(ocrCfg.PATH),
      maxChars: z.number().int().positive().optional().describe(ocrCfg.MAX_CHARS),
    },
    async ({ path: filePath, maxChars }) => {
      try {
        const abs = resolvePath(filePath);
        if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
          return toolText(`Not a file: ${abs}`, true);
        }
        const result = await ocrImage(abs, maxChars ?? 2000);
        const parts = [
          `Path: ${result.path}`,
          result.warning ? `Warning: ${result.warning}` : '',
          '---',
          result.text || '(empty)',
        ].filter(Boolean);
        return toolText(parts.join('\n'), !!result.warning && !result.text);
      } catch (error) {
        return toolError(error);
      }
    },
  );
}