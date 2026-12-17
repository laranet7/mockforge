import { rmSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';

export default function cleanup() {
  const dir = process.env.MOCKFORGE_E2E_DIR;
  if (dir && basename(dir).startsWith('mockforge-browser-') && resolve(dirname(dir)) === resolve(tmpdir())) {
    rmSync(dir, { force: true, recursive: true });
  }
}
