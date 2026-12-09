import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { FO } from '../config/fileOrganizer.config.js';
import { readJournal, rollbackEntry, rollbackLast } from '../services/journalService.js';
import { toolError, toolText } from '../utils/toolResponse.js';

export function registerJournalTools(server: McpServer): void {
  const listCfg = FO.TOOLS.JOURNAL_LIST;
  server.tool(
    listCfg.NAME,
    listCfg.DESCRIPTION,
    {
      limit: z.number().int().positive().optional().describe(listCfg.LIMIT),
    },
    async ({ limit }) => {
      try {
        const entries = readJournal(limit ?? 20);
        if (!entries.length) return toolText('No journal entries yet.');
        const lines = entries.map((e) => {
          const moves = e.forward.map((p) => `    ${p.from} → ${p.to}`).join('\n');
          return `${e.id}\n  at: ${e.at}\n  op: ${e.op}\n  moves: ${e.forward.length}\n${moves}`;
        });
        return toolText(lines.join('\n\n'));
      } catch (error) {
        return toolError(error);
      }
    },
  );

  const rollCfg = FO.TOOLS.ROLLBACK;
  server.tool(
    rollCfg.NAME,
    rollCfg.DESCRIPTION,
    {
      entryId: z.string().optional().describe(rollCfg.ENTRY_ID),
      count: z.number().int().positive().optional().describe(rollCfg.COUNT),
    },
    async ({ entryId, count }) => {
      try {
        if (entryId) {
          const lines = rollbackEntry(entryId);
          return toolText(lines.join('\n'));
        }
        const lines = rollbackLast(count ?? 1);
        return toolText(lines.join('\n'));
      } catch (error) {
        return toolError(error);
      }
    },
  );
}