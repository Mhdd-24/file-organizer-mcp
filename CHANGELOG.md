# Changelog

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