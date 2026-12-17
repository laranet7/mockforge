const { spawnSync } = require('node:child_process');
const { join, dirname } = require('node:path');
const prisma = join(dirname(require.resolve('prisma/package.json')), 'build', 'index.js');
// Enable schema-engine diagnostics to avoid an opaque first-run SQLite engine error.
const result = spawnSync(process.execPath, [prisma, 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], {
  stdio: 'inherit',
  env: { ...process.env, RUST_LOG: 'info', DATABASE_URL: process.env.DATABASE_URL || 'file:./mockforge.db' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
