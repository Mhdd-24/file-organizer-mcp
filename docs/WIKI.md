# File Organizer MCP — WIKI

## Architecture

```text
file-organizer-mcp/
├── src/
│   ├── index.ts              # stdio MCP bootstrap
│   ├── env.ts                # WORKDIR, trash, dry-run flags
│   ├── config/               # FO constants + tool metadata
│   ├── tools/                # Thin Zod handlers → services
│   ├── services/             # walk, hash, categorize, organize, safe fs
│   └── utils/                # paths, confirm, toolText
├── docs/WIKI.md
└── examples/cursor-mcp.snippet.json
```

## Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `FILE_ORGANIZER_WORKDIR` / `FO_WORKDIR` | `~/Documents/FileOrganizer` | Base for relative paths |
| `FO_TRASH_DIR` | `<WORKDIR>/.file-organizer-trash` | Trash destination |
| `FO_DRY_RUN_DEFAULT` | `true` | Default for organize/move/trash |
| `FO_ALLOW_OUTSIDE_WORKDIR` | `false` | Allow absolute paths outside workdir |

Copy `.env.example` when running `node dist/index.js` locally (optional; Cursor uses `mcp.json` env).

## Safety model

- **No delete tool** — use `fo_trash` only.
- **Dry run** — `fo_organize`, `fo_move`, `fo_trash` preview unless `dryRun=false` **and** `confirm=true`.
- **Path jail** — unless `FO_ALLOW_OUTSIDE_WORKDIR=true`, all resolved paths must stay under WORKDIR.
- **Collisions** — destinations get ` (1)`, ` (2)`, … suffixes when needed.

## Categories

Defined in `src/config/fileOrganizer.config.ts` → `FO.CATEGORIES`. Unknown extensions → `other`.

Strategies:

- **`fo_organize` + `category`** → subfolders `images/`, `documents/`, …
- **`fo_organize` + `extension`** → subfolders `pdf/`, `md/`, …
- **`fo_organize` + `hierarchy`** → rules in `<root>/.file-organizer-rules.json` (`fo_hierarchy_save`)

## Workspaces

Active WORKDIR is stored in `%APPDATA%/file-organizer-mcp/workspaces.json` (Windows) or `~/.config/file-organizer-mcp/workspaces.json`. Initial default comes from `FILE_ORGANIZER_WORKDIR`. Use `fo_set_workspace` to switch without editing `mcp.json`.

## Journal / rollback

Moves, organize runs, and trash operations append to `<WORKDIR>/.file-organizer-journal/operations.jsonl`. Use `fo_journal_list` and `fo_rollback` (`entryId` or last `count`). Roll back only while files still exist at their post-operation paths.

## Content extraction & naming

- `fo_extract_content` — PDF (`pdf-parse`), docx (inline XML strip), text-like formats.
- `fo_ocr_image` — `tesseract.js` (English); first run may download language data.
- `fo_suggest_names` with `fromContent=true` — uses extract/OCR for a kebab-case basename.

## Smoke test

```bash
npm run build
npm run test:smoke
```

Runs drive list, hierarchy organize, journal rollback, and workspace switch under a temp folder (per platform).

## Duplicate detection

`fo_find_duplicates` hashes full file content (SHA-256, streamed). Group files with identical hashes.

## Naming (v1.2+)

**Default profile: Professional**

| Kind | Format | Example |
|------|--------|---------|
| Folder | `NN - Folder Name` | `02 - Star Health Insurance` |
| File (dated) | `YYYY-MM-DD - Organization - Description.ext` | `2026-11-25 - Masthan Hospital - Doctor Prescription and Referral.pdf` |
| Index | `00 - Document Index.md` | overview / register files |

- Document dates come from **content extraction** (`fo_extract_content`, `fromContent`) — not file mtime unless you switch profiles or set `useMtimeForDate`.
- **Profiles:** `fo_naming_get` / `fo_naming_set` — professional (default), kebab-case, snake_case, title-case, original, custom.
- **Workspace override:** `<WORKDIR>/.file-organizer-naming.json`
- **Global defaults:** `%APPDATA%/file-organizer-mcp/naming-profiles.json` (Windows)
- **Cleanup:** `fo_validate_names` → `fo_normalize_names` (dry-run) → `confirm=true` to apply; optional reference updates for `.md`/`.html`/`.json`.
- **Collisions:** `Name (02).ext`, `Name (03).ext` — SHA-256 duplicates still via `fo_find_duplicates`.

Run tests: `npm test`

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Path outside workdir | Use relative paths or set `FO_ALLOW_OUTSIDE_WORKDIR=true` |
| Confirm required | Pass `confirm=true` when `dryRun=false` |
| Slow duplicate scan on huge trees | Narrow `root`, increase `minSize`, or exclude large dirs manually |

## Related

- Sublime MCP — editor automation
- MarkItDown MCP — text → Markdown conversion