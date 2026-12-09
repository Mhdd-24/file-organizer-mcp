# Changelog

## 1.3.0 — Markdown doc portal (HTML browser links)

- **Insurance-style docs:** `fo_publish_docs` converts `.txt`→`.md`, mirrors `.md` to styled HTML under `html/` or `01 - HTML/`, updates `00-Converted-Index.md` with clickable HTML links.
- **`fo_write_folder_index`:** folder trees as `00 - Document Index.md` (not `.txt`) with optional HTML refresh.
- Ships **ADO-style preview assets** (`styles/rts-markdown-common.css`, `rts-markdown-copy.js`).
- **`fo_publish_docs` `allWorkspaces`:** refresh every registered workspace in one call.

## 1.2.1 — Dynamic directory paths

- **Any absolute path** in tool arguments is accepted automatically (no `FO_ALLOW_OUTSIDE_WORKDIR`, no manual workspace list).
- Workspaces **auto-register** when you target a folder.
- **Journal and trash** live under `%APPDATA%/file-organizer-mcp/` (not inside your documents).

## 1.2.0 — Professional naming standards

- **Default profile:** Professional human-readable naming (`NN - Folder Name`, `YYYY-MM-DD - Organization - Description.ext`).
- **Profiles:** professional, kebab-case, snake_case, title-case, original, custom (global + workspace overrides).
- **New tools:** `fo_naming_get`, `fo_naming_set`, `fo_naming_preview`, `fo_rename_files`, `fo_rename_folders`, `fo_normalize_names`, `fo_validate_names`, `fo_renumber_folders`.
- **Updated tools:** scan (naming check), suggest_names, organize (`professional` strategy), mkdir, move, hierarchy (profile id).
- **Safety:** Professional collision suffixes ` (02)`, reference link preview on normalize, journal + rollback unchanged.
- **Tests:** `npm test` — naming standards unit tests.

## 1.1.0

- Drives, workspaces, PDF/OCR extraction, hierarchy organize, journal rollback.

## 1.0.0

- Initial MCP release.