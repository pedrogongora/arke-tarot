// Runs Vitest from the canonical project path. On Windows, editors may start the shell in
// c:\ rather than C:\, which makes Vitest load twice and every suite fail.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync.native(fileURLToPath(new URL('..', import.meta.url)));
const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs');
const args = process.argv.slice(2);

const { status } = spawnSync(process.execPath, [vitest, ...(args.length ? args : ['run'])], {
  cwd: root,
  stdio: 'inherit',
});
process.exit(status ?? 1);
