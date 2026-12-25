// Pasta temporaria que some quando o teste termina.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const created = [];
process.on('exit', () => created.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 })));

export function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  created.push(dir);
  return dir;
}
