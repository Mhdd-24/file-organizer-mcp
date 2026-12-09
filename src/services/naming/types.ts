export type NamingProfileId =
  | 'professional'
  | 'kebab-case'
  | 'snake_case'
  | 'title-case'
  | 'original'
  | 'custom';

export type NamingProfile = {
  id: NamingProfileId;
  /** Folder: `NN - Folder Name` when enabled */
  folderNumbering: boolean;
  fileNumbering: boolean;
  separator: string;
  dateFormat: 'YYYY-MM-DD';
  preserveExtensions: boolean;
  preserveAcronyms: boolean;
  preserveProperNouns: boolean;
  /** Professional default: never use mtime for document date */
  useMtimeForDate: boolean;
  properNouns: string[];
  customFileTemplate?: string;
  customFolderTemplate?: string;
};

export type NameValidationIssue = {
  path: string;
  kind:
    | 'folder-numbering'
    | 'duplicate-number'
    | 'capitalization'
    | 'underscore'
    | 'hyphen'
    | 'spacing'
    | 'date-format'
    | 'meaningless-name'
    | 'placement'
    | 'reserved'
    | 'path-length'
    | 'already-correct';
  message: string;
  severity: 'info' | 'warn' | 'error';
};

export type RenameOp = { from: string; to: string; reason?: string };

export type ReferenceUpdate = {
  file: string;
  line?: number;
  oldRef: string;
  newRef: string;
  format: 'markdown' | 'html' | 'json' | 'unknown';
};