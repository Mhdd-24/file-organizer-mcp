import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type DriveInfo = {
  id: string;
  path: string;
  label: string;
  available: boolean;
};

export function listDrives(): DriveInfo[] {
  if (process.platform === 'win32') {
    const out: DriveInfo[] = [];
    for (let code = 65; code <= 90; code++) {
      const letter = String.fromCharCode(code);
      const root = `${letter}:\\`;
      try {
        fs.accessSync(root);
        out.push({
          id: letter,
          path: root,
          label: `Local disk (${letter}:)`,
          available: true,
        });
      } catch {
        /* not mounted */
      }
    }
    return out;
  }

  const mounts = new Set<string>(['/', os.homedir()]);
  const mnt = '/mnt';
  if (fs.existsSync(mnt)) {
    try {
      for (const ent of fs.readdirSync(mnt, { withFileTypes: true })) {
        if (ent.isDirectory()) mounts.add(path.join(mnt, ent.name));
      }
    } catch {
      /* ignore */
    }
  }
  if (process.platform === 'darwin' && fs.existsSync('/Volumes')) {
    try {
      for (const ent of fs.readdirSync('/Volumes', { withFileTypes: true })) {
        if (ent.isDirectory()) mounts.add(path.join('/Volumes', ent.name));
      }
    } catch {
      /* ignore */
    }
  }

  return [...mounts].map((p) => ({
    id: p,
    path: p,
    label: p,
    available: fs.existsSync(p),
  }));
}