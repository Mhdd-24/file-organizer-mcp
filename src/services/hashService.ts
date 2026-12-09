import crypto from 'node:crypto';
import fs from 'node:fs';
import { FO } from '../config/fileOrganizer.config.js';

export function sha256File(filePath: string): string {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(FO.DEFAULTS.HASH_CHUNK_BYTES);
    let read: number;
    do {
      read = fs.readSync(fd, buf, 0, buf.length, null);
      if (read > 0) hash.update(buf.subarray(0, read));
    } while (read === buf.length);
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}