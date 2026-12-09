#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { FO } from './config/fileOrganizer.config.js';
import { validateEnv } from './env.js';
import { registerTools } from './tools/index.js';

validateEnv();

const server = new McpServer({
  name: FO.SERVER.NAME,
  version: FO.SERVER.VERSION,
});

registerTools(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(FO.SERVER.STARTUP_MESSAGE);
}

main().catch((error) => {
  console.error(FO.SERVER.FATAL_PREFIX, error);
  process.exit(1);
});