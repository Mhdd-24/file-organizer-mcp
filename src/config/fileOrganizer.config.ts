export const FO = {
  SERVER: {
    NAME: '@mhdd_24/file-organizer-mcp',
    VERSION: '1.3.0',
    STARTUP_MESSAGE: 'File Organizer MCP Server Started',
    FATAL_PREFIX: 'Fatal error:',
  },
  DEFAULTS: {
    WORKDIR: '',
    TRASH_SUBDIR: '.file-organizer-trash',
    DRY_RUN: true,
    ALLOW_OUTSIDE: false,
    MAX_WALK_FILES: 50_000,
    HASH_CHUNK_BYTES: 1024 * 1024,
  },
  ENV: {
    WORKDIR_KEYS: ['FILE_ORGANIZER_WORKDIR', 'FO_WORKDIR', 'fileOrganizerWorkdir'] as const,
    TRASH_KEYS: ['FO_TRASH_DIR', 'fileOrganizerTrashDir'] as const,
    DRY_RUN_KEYS: ['FO_DRY_RUN_DEFAULT', 'fileOrganizerDryRun'] as const,
    ALLOW_OUTSIDE_KEYS: ['FO_ALLOW_OUTSIDE_WORKDIR', 'fileOrganizerAllowOutside'] as const,
  },
  MESSAGES: {
    PATH_OUTSIDE_WORKDIR:
      'Path is outside the allowed scope. Use a full absolute path in the tool, or set FO_ALLOW_OUTSIDE_WORKDIR=true.',
    CONFIRM_REQUIRED: 'Set confirm=true to perform this operation (not a dry run).',
    TRASH_NAME: 'Use fo_trash instead of permanent delete.',
  },
  SKIP_DIR_NAMES: new Set([
    'node_modules',
    '.git',
    '.svn',
    '.hg',
    '.file-organizer-trash',
    '.file-organizer-journal',
    '__pycache__',
    '.Trash',
    'Github',
    '$RECYCLE.BIN',
    'System Volume Information',
    'html',
    'Html',
    '01 - HTML',
  ]),
  DOC_PORTAL: {
    CONVERTED_INDEX: '00-Converted-Index.md',
    DOCUMENT_INDEX: '00 - Document Index.md',
    HTML_DIR_PLAIN: 'Html',
    HTML_DIR_NUMBERED: '01 - HTML',
    ASSETS_SUBDIR: '_assets',
    CSS_FILE: 'rts-markdown-common.css',
    JS_FILE: 'rts-markdown-copy.js',
  },
  CATEGORIES: {
    images: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.heic', '.tif', '.tiff'],
    documents: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.rtf', '.odt'],
    data: ['.json', '.xml', '.csv', '.yaml', '.yml', '.sql', '.db', '.sqlite'],
    archives: ['.zip', '.7z', '.rar', '.tar', '.gz', '.bz2'],
    audio: ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg'],
    video: ['.mp4', '.mkv', '.avi', '.mov', '.webm'],
    code: [
      '.ts',
      '.tsx',
      '.js',
      '.jsx',
      '.py',
      '.java',
      '.cs',
      '.go',
      '.rs',
      '.cpp',
      '.c',
      '.h',
      '.html',
      '.css',
      '.scss',
    ],
  },
  PROFESSIONAL_CATEGORY_ORDER: [
    'documents',
    'images',
    'data',
    'archives',
    'audio',
    'video',
    'code',
    'other',
  ] as const,
  PROFESSIONAL_CATEGORY_LABELS: {
    documents: 'Documents',
    images: 'Images',
    data: 'Data Files',
    archives: 'Archives',
    audio: 'Audio',
    video: 'Video',
    code: 'Code and Markup',
    other: 'Other',
  } as Record<string, string>,
  TOOLS: {
    STATUS: {
      NAME: 'fo_status',
      DESCRIPTION:
        'Platform, FILE_ORGANIZER_WORKDIR, trash path, dry-run default, and safety flags.',
    },
    SCAN: {
      NAME: 'fo_scan',
      DESCRIPTION:
        'Scan a folder (recursive): list files with size, extension, and category. Ignores common junk dirs.',
      ROOT: 'Folder to scan (absolute or relative to WORKDIR).',
      MAX_DEPTH: 'Max directory depth (default 20).',
    },
    FIND_DUPLICATES: {
      NAME: 'fo_find_duplicates',
      DESCRIPTION: 'Find duplicate files by SHA-256 content hash under a folder.',
      ROOT: 'Folder to scan (absolute or relative to WORKDIR).',
      MIN_SIZE: 'Skip files smaller than this many bytes (default 1).',
    },
    SUGGEST_NAMES: {
      NAME: 'fo_suggest_names',
      DESCRIPTION:
        'Suggest filenames using the active naming profile (default: Professional human-readable).',
      PATHS: 'One path or list of file paths.',
      DATE_PREFIX: 'Legacy: only honored for non-professional profiles (mtime date).',
      FROM_CONTENT: 'Extract date/metadata from document content where possible.',
      PROFILE: 'Override profile id for this call.',
    },
    ORGANIZE: {
      NAME: 'fo_organize',
      DESCRIPTION:
        'Plan or execute smart organization by category or extension into subfolders. dryRun defaults from env (usually true).',
      ROOT: 'Folder to organize (only files directly inside root unless recursive).',
      STRATEGY: 'category | extension | hierarchy | professional (numbered Title Case folders)',
      RECURSIVE: 'If true, include all nested files (default false).',
      DRY_RUN: 'Preview only (default true).',
      CONFIRM: 'Must be true with dryRun=false to move files.',
    },
    MKDIR: {
      NAME: 'fo_mkdir',
      DESCRIPTION: 'Create a directory (and parents). Idempotent if it already exists.',
      PATH: 'Directory path (absolute or relative to WORKDIR).',
    },
    MOVE: {
      NAME: 'fo_move',
      DESCRIPTION:
        'Move or rename file(s) with collision-safe destination names. dryRun by default.',
      SOURCES: 'Source path(s).',
      DEST_DIR: 'Destination directory (files keep basename unless destName set per pair).',
      DRY_RUN: 'Preview only (default true).',
      CONFIRM: 'Must be true with dryRun=false.',
    },
    TRASH: {
      NAME: 'fo_trash',
      DESCRIPTION:
        'Move file(s) to the configured trash folder (reversible), never permanent delete.',
      PATHS: 'File or directory paths to move to trash.',
      DRY_RUN: 'Preview only (default true).',
      CONFIRM: 'Must be true with dryRun=false.',
    },
    LIST_DRIVES: {
      NAME: 'fo_list_drives',
      DESCRIPTION: 'List mounted drives / roots (Windows A–Z, Unix /, /mnt, macOS /Volumes).',
    },
    LIST_WORKSPACES: {
      NAME: 'fo_list_workspaces',
      DESCRIPTION: 'List saved workspaces and which one is active (dynamic WORKDIR).',
    },
    SET_WORKSPACE: {
      NAME: 'fo_set_workspace',
      DESCRIPTION: 'Switch active workspace by name or absolute path (updates scoped WORKDIR).',
      NAME_FIELD: 'Workspace name from fo_list_workspaces.',
      PATH_FIELD: 'Absolute folder path (use for drive roots without jail issues).',
    },
    ADD_WORKSPACE: {
      NAME: 'fo_add_workspace',
      DESCRIPTION: 'Register a named workspace folder and optionally make it active.',
      NAME_FIELD: 'Unique workspace label.',
      PATH_FIELD: 'Absolute path to folder (must exist).',
      MAKE_ACTIVE: 'If true, switch to this workspace after adding.',
    },
    EXTRACT_CONTENT: {
      NAME: 'fo_extract_content',
      DESCRIPTION: 'Extract text from PDF, docx, or plain text/md/csv/json files.',
      PATH: 'File path (relative to active WORKDIR or absolute if allowed).',
      MAX_CHARS: 'Max characters to return (default 4000).',
    },
    OCR_IMAGE: {
      NAME: 'fo_ocr_image',
      DESCRIPTION: 'OCR text from an image (png, jpg, webp, tiff, …) via tesseract.js.',
      PATH: 'Image file path.',
      MAX_CHARS: 'Max characters to return (default 2000).',
    },
    HIERARCHY_GET: {
      NAME: 'fo_hierarchy_get',
      DESCRIPTION: 'Read .file-organizer-rules.json custom folder rules for a root folder.',
      ROOT: 'Root folder (default active WORKDIR).',
    },
    HIERARCHY_SAVE: {
      NAME: 'fo_hierarchy_save',
      DESCRIPTION: 'Write custom hierarchy rules (category/ext → folder) under a root.',
      ROOT: 'Root folder for rules file.',
      RULES: 'Array of { match: { category?, ext?, extIn? }, folder }.',
      DEFAULT_FOLDER: 'Fallback folder name when no rule matches.',
    },
    JOURNAL_LIST: {
      NAME: 'fo_journal_list',
      DESCRIPTION: 'List recent move/organize/trash operations for undo (newest first).',
      LIMIT: 'Max entries (default 20).',
    },
    ROLLBACK: {
      NAME: 'fo_rollback',
      DESCRIPTION: 'Undo journal entries by reversing moves (safe trash/organize recovery).',
      ENTRY_ID: 'Specific journal entry id from fo_journal_list.',
      COUNT: 'Undo the last N entries when entryId omitted (default 1).',
    },
    NAMING_GET: { NAME: 'fo_naming_get', DESCRIPTION: 'Get global/workspace naming profile configuration.' },
    NAMING_SET: {
      NAME: 'fo_naming_set',
      DESCRIPTION: 'Set global default or workspace naming profile overrides.',
    },
    NAMING_PREVIEW: {
      NAME: 'fo_naming_preview',
      DESCRIPTION: 'Preview file/folder names for paths without applying changes.',
    },
    RENAME_FILES: {
      NAME: 'fo_rename_files',
      DESCRIPTION: 'Rename files to match active profile (batch/recursive). Dry-run default.',
    },
    RENAME_FOLDERS: {
      NAME: 'fo_rename_folders',
      DESCRIPTION: 'Rename folders (optional renumber). Dry-run default.',
    },
    NORMALIZE_NAMES: {
      NAME: 'fo_normalize_names',
      DESCRIPTION:
        'Scan workspace and propose idempotent cleanup/rename plan. Use topLevelOnly to renumber/rename only direct child folders.',
    },
    VALIDATE_NAMES: {
      NAME: 'fo_validate_names',
      DESCRIPTION: 'Validate files/folders against active naming standards.',
    },
    RENUMBER_FOLDERS: {
      NAME: 'fo_renumber_folders',
      DESCRIPTION: 'Rebuild sequential NN - folder prefixes in a directory.',
    },
    PUBLISH_DOCS: {
      NAME: 'fo_publish_docs',
      DESCRIPTION:
        'Insurance-style doc portal: .txt→.md, mirror .md to styled HTML under 01 - HTML/ (legacy html/ still honored), update 00-Converted-Index.md with clickable HTML links.',
    },
    WRITE_FOLDER_INDEX: {
      NAME: 'fo_write_folder_index',
      DESCRIPTION:
        'Write a folder tree as 00 - Document Index.md (not .txt) and optionally refresh the HTML portal.',
    },
    ORGANIZE_WORKSPACE: {
      NAME: 'fo_organize_workspace',
      DESCRIPTION:
        'End-to-end directory setup: register workspace, organize files/folders (professional strategy), generate 00 - Document Index.md, convert .txt->.md, publish Html/ previews with shared styles, and add clickable browser links to every .md file.',
    },
  },
} as const;