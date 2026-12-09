# File Organizer MCP

> **@mhdd_24/file-organizer-mcp** — Cross-platform [Model Context Protocol](https://modelcontextprotocol.io) server for smart file organization on **Windows, macOS, and Linux**.

**GitHub description (one line):** MCP tools for drive detection, workspace switching, PDF/doc extraction, OCR naming, custom folder hierarchies, duplicate finding, safe moves, trash, and journal rollback — dry-run by default.

Use it from **Cursor** or any MCP client to scan, **validate/normalize professional names** (`01 - Hospital`, `YYYY-MM-DD - Organization - Description.pdf`), categorize, find duplicates (SHA-256), organize, and **safely** move or trash files.

Same layout as [@mhdd_24/sublime-mcp](https://github.com/Mhdd-24/Sublime-MCP) and [@mhdd_24/flyway-mcp](https://github.com/Mhdd-24/flyway-mcp).

**Full documentation:** [docs/WIKI.md](./docs/WIKI.md)

---

## How it works

```
You (chat) → MCP client → file-organizer-mcp → Node.js fs (scoped to WORKDIR)
                                            → dry-run unless confirm=true
```

1. **WORKDIR** — relative paths resolve under `FILE_ORGANIZER_WORKDIR`
2. **Safety** — moves/organize/trash default to **dry run**; set `dryRun=false` and `confirm=true` to apply
3. **Trash** — `fo_trash` moves into `.file-organizer-trash` (no permanent delete tool)

---

## Install

### npx

```bash
npx @mhdd_24/file-organizer-mcp
```

### Clone and build

```bash
git clone https://github.com/Mhdd-24/file-organizer-mcp.git
cd file-organizer-mcp
npm install
npm run build
node dist/index.js
```

---

## Configure Cursor

Add to `~/.cursor/mcp.json` (see [examples/cursor-mcp.snippet.json](./examples/cursor-mcp.snippet.json)):

```json
{
  "mcpServers": {
    "file-organizer": {
      "command": "npx",
      "args": ["-y", "@mhdd_24/file-organizer-mcp"],
      "env": {
        "FILE_ORGANIZER_WORKDIR": "D:/Mohammed-Rafi/Notes"
      }
    }
  }
}
```

Local dev:

```json
"command": "node",
"args": ["D:/Mohammed-Rafi/Github/file-organizer-mcp/dist/index.js"]
```

---

## Tools (summary)

| Tool | Purpose |
|------|---------|
| `fo_status` | Platform, active workdir, trash, defaults |
| `fo_list_drives` | Windows / Unix / macOS drive roots |
| `fo_list_workspaces` / `fo_set_workspace` / `fo_add_workspace` | Dynamic WORKDIR switching |
| `fo_scan` | Recursive inventory + categories |
| `fo_find_duplicates` | SHA-256 duplicate groups |
| `fo_naming_get` / `fo_naming_set` / `fo_naming_preview` | Professional naming profiles |
| `fo_validate_names` / `fo_normalize_names` | Audit and cleanup plans |
| `fo_rename_files` / `fo_rename_folders` / `fo_renumber_folders` | Batch renames |
| `fo_suggest_names` | Active profile; `fromContent` extracts document dates |
| `fo_extract_content` | PDF, docx, text extraction |
| `fo_ocr_image` | Image OCR (tesseract.js) |
| `fo_organize` | `category`, `extension`, `hierarchy`, or `professional` |
| `fo_hierarchy_get` / `fo_hierarchy_save` | Custom `.file-organizer-rules.json` |
| `fo_mkdir` | Create folders safely |
| `fo_move` | Move with collision-safe names + journal |
| `fo_trash` | Move to trash folder + journal |
| `fo_journal_list` / `fo_rollback` | Undo recent operations |
| `fo_publish_docs` | `.txt`→`.md`, styled HTML portal, `00-Converted-Index.md` with browser links |
| `fo_write_folder_index` | Folder tree as `00 - Document Index.md` (+ HTML refresh) |

---

## License

ISC