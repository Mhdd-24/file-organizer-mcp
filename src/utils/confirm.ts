import { FO } from '../config/fileOrganizer.config.js';

export function requireExecute(dryRun: boolean | undefined, confirm: boolean | undefined): {
  dryRun: boolean;
  canExecute: boolean;
} {
  const isDry = dryRun ?? true;
  if (!isDry && !confirm) {
    throw new Error(FO.MESSAGES.CONFIRM_REQUIRED);
  }
  return { dryRun: isDry, canExecute: !isDry && !!confirm };
}