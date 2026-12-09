import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';
import { FO } from './config/fileOrganizer.config.js';

dotenv.config();

function readEnv(keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const v = process.env[key];
    if (v) return v;
  }
  return undefined;
}

function readBool(keys: readonly string[], fallback: boolean): boolean {
  const raw = readEnv(keys);
  if (raw === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw.toLowerCase());
}

function defaultWorkdir(): string {
  if (FO.DEFAULTS.WORKDIR.trim()) return FO.DEFAULTS.WORKDIR;
  return path.join(os.homedir(), 'Documents', 'FileOrganizer');
}

export const env = {
  FO_WORKDIR: path.normalize(readEnv(FO.ENV.WORKDIR_KEYS) ?? defaultWorkdir()),
  FO_TRASH_DIR: path.normalize(
    readEnv(FO.ENV.TRASH_KEYS) ??
      path.join(readEnv(FO.ENV.WORKDIR_KEYS) ?? defaultWorkdir(), FO.DEFAULTS.TRASH_SUBDIR),
  ),
  FO_DRY_RUN_DEFAULT: readBool(FO.ENV.DRY_RUN_KEYS, FO.DEFAULTS.DRY_RUN),
  FO_ALLOW_OUTSIDE_WORKDIR: readBool(FO.ENV.ALLOW_OUTSIDE_KEYS, FO.DEFAULTS.ALLOW_OUTSIDE),
};

export function validateEnv(): void {
  // Soft — tools validate paths at call time.
}