#!/usr/bin/env node
// Applies D1 migrations with cf, which needs the database ID and targets the
// remote database unless --local is given. The target is required on purpose.
//   node scripts/d1-migrate.mjs --local | --remote
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const target = process.argv[2]
if (target !== '--local' && target !== '--remote') {
  console.error('Usage: d1-migrate.mjs --local | --remote')
  process.exit(2)
}
const id = readFileSync('cloudflare.config.ts', 'utf8').match(/bindings\.d1\(\{[^}]*\bid:\s*['"]([^'"]+)['"]/)?.[1]
if (!id) {
  console.error('No bindings.d1({ id }) in cloudflare.config.ts')
  process.exit(1)
}
const local = target === '--local' ? ['--local'] : []
execFileSync('cf', ['d1', 'migrations', 'apply', id, '--dir', 'migrations/d1', ...local], { stdio: 'inherit' })
