#!/usr/bin/env node
// Usage: node scaffold.mjs <new-dir> [--layout single|monorepo] [--db d1|pg] [--pm npm|bun|pnpm]
// Copies the tested starter. Installs nothing; prints the commands that pull latest versions.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    layout: { type: 'string', default: 'single' },
    db: { type: 'string', default: 'd1' },
    pm: { type: 'string', default: 'npm' },
  },
})
const { layout, db, pm } = values
const [target] = positionals
const valid = ['single', 'monorepo'].includes(layout) && ['d1', 'pg'].includes(db) && ['npm', 'bun', 'pnpm'].includes(pm)
if (!target || !valid) {
  console.error('Usage: scaffold.mjs <new-dir> [--layout single|monorepo] [--db d1|pg] [--pm npm|bun|pnpm]')
  process.exit(2)
}
const root = resolve(target)
if (existsSync(root) && readdirSync(root).some((f) => f !== '.git')) {
  console.error(`${root} is not empty`)
  process.exit(2)
}

const starter = fileURLToPath(new URL('../assets/starter/', import.meta.url))
const app = layout === 'monorepo' ? join(root, 'apps/api') : root
const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name))
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)

mkdirSync(app, { recursive: true })
cpSync(starter, app, { recursive: true })
renameSync(join(app, 'gitignore.txt'), join(root, '.gitignore'))
// Working rules for AI agents live at the repository root.
const agent = fileURLToPath(new URL('../assets/agent/', import.meta.url))
mkdirSync(join(root, 'contracts'), { recursive: true })
cpSync(join(agent, 'AGENTS.md'), join(root, 'AGENTS.md'))
cpSync(join(agent, 'contract-template.md'), join(root, 'contracts/TEMPLATE.md'))

// Keep one database. The Postgres entry and configs take the default names.
const drop = db === 'd1' ? 'pg' : 'd1'
for (const file of files(app)) {
  if (basename(file).split('.').includes(drop)) rmSync(file)
}
if (db === 'pg') {
  rmSync(join(app, 'scripts/d1-migrate.mjs'))
  rmSync(join(app, 'src/index.ts'))
  rmSync(join(app, 'vitest.config.ts'))
  rmSync(join(app, 'cloudflare.config.ts'))
  renameSync(join(app, 'src/index.pg.ts'), join(app, 'src/index.ts'))
  renameSync(join(app, 'vitest.pg.config.ts'), join(app, 'vitest.config.ts'))
  renameSync(join(app, 'cloudflare.config.pg.ts'), join(app, 'cloudflare.config.ts'))
  const config = join(app, 'cloudflare.config.ts')
  writeFileSync(config, readFileSync(config, 'utf8').replace('src/index.pg.ts', 'src/index.ts'))
  const tsconfig = join(app, 'tsconfig.json')
  writeFileSync(tsconfig, readFileSync(tsconfig, 'utf8').replace('"@cloudflare/vitest-plugin/types", ', ''))
}

const scripts = {
  dev: 'cf dev',
  build: 'cf build',
  types: 'cf workers types',
  typecheck: 'tsc',
  test: 'vitest run',
  'db:generate': `drizzle-kit generate --config drizzle.${db}.config.ts`,
  deploy: 'node scripts/deploy.mjs',
  ...(db === 'd1' && {
    'db:migrate:local': 'node scripts/d1-migrate.mjs --local',
    'db:migrate:remote': 'node scripts/d1-migrate.mjs --remote',
  }),
}
const dependencies = ['hono', 'zod', '@hono/zod-openapi', '@scalar/hono-api-reference', '@xerobi/idgen', 'drizzle-orm', 'cockatiel']
const devDependencies = ['drizzle-kit', 'cf', 'vite', '@cloudflare/vite-plugin', 'vitest', 'typescript', '@types/node']
if (db === 'd1') devDependencies.push('@cloudflare/vitest-plugin')
else {
  dependencies.push('pg')
  devDependencies.push('@types/pg')
}

const add = { npm: 'npm install', bun: 'bun add', pnpm: 'pnpm add' }[pm]
const commands = []

if (layout === 'single') {
  writeJson(join(root, 'package.json'), { name: basename(root), private: true, type: 'module', scripts })
  commands.push(`${add} ${dependencies.join(' ')}`, `${add} -D ${devDependencies.join(' ')}`)
} else {
  const link = pm === 'npm' ? '*' : 'workspace:*'
  // name -> workspace packages and external packages it needs
  const packages = {
    constants: { local: [], external: [] },
    utils: { local: [], external: [] },
    validators: { local: ['constants'], external: ['zod'] },
    types: { local: ['validators'], external: [] },
  }
  const linked = (names) => Object.fromEntries(names.map((n) => [`@repo/${n}`, link]))

  for (const [name, { local }] of Object.entries(packages)) {
    const dir = join(root, 'packages', name)
    mkdirSync(join(dir, 'src'), { recursive: true })
    writeJson(join(dir, 'package.json'), {
      name: `@repo/${name}`,
      private: true,
      type: 'module',
      exports: { '.': './src/index.ts' },
      ...(local.length && { dependencies: linked(local) }),
    })
    writeJson(join(dir, 'tsconfig.json'), { extends: '../../tsconfig.base.json', include: ['src'] })
    if (name !== 'validators') renameSync(join(app, 'src', name, 'index.ts'), join(dir, 'src/index.ts'))
  }

  const validators = files(join(app, 'src/modules')).filter((f) => f.endsWith('.validator.ts'))
  for (const file of validators) renameSync(file, join(root, 'packages/validators/src', basename(file)))
  writeFileSync(
    join(root, 'packages/validators/src/index.ts'),
    validators.map((f) => `export * from './${basename(f, '.ts')}'\n`).sort().join(''),
  )
  for (const name of ['constants', 'utils', 'types']) rmSync(join(app, 'src', name), { recursive: true })

  // Point imports at the packages. Inside validators, siblings stay relative.
  for (const file of [...files(join(app, 'src')), ...files(join(app, 'test')), ...files(join(root, 'packages'))]) {
    if (!file.endsWith('.ts')) continue
    const inValidators = dirname(file) === join(root, 'packages/validators/src')
    const source = readFileSync(file, 'utf8')
    const next = source
      .replace(/'(?:\.\.?\/)+(?:src\/)?(constants|utils|types)'/g, "'@repo/$1'")
      .replace(/'\.\.?\/(?:[\w-]+\/)*([\w-]+\.validator)'/g, (_, mod) => (inValidators ? `'./${mod}'` : "'@repo/validators'"))
    if (next !== source) writeFileSync(file, next)
  }

  const base = JSON.parse(readFileSync(join(app, 'tsconfig.json'), 'utf8')).compilerOptions
  const { types, ...shared } = base
  writeJson(join(root, 'tsconfig.base.json'), { compilerOptions: shared })
  writeJson(join(app, 'tsconfig.json'), {
    extends: '../../tsconfig.base.json',
    compilerOptions: { types },
    include: ['src', 'test', '*.ts'],
  })

  writeJson(join(app, 'package.json'), {
    name: '@repo/api',
    private: true,
    type: 'module',
    scripts,
    dependencies: linked(Object.keys(packages)),
  })
  const each = (script) =>
    ({ npm: `npm run ${script} -w @repo/api`, bun: `bun run --filter @repo/api ${script}`, pnpm: `pnpm --filter @repo/api ${script}` })[pm]
  writeJson(join(root, 'package.json'), {
    name: basename(root),
    private: true,
    type: 'module',
    ...(pm !== 'pnpm' && { workspaces: ['apps/*', 'packages/*'] }),
    scripts: Object.fromEntries(Object.keys(scripts).map((s) => [s, each(s)])),
  })

  const addTo = (name, list, dev = '') =>
    ({
      npm: `npm install ${dev}${list.join(' ')} -w ${name}`,
      bun: `bun add ${dev}${list.join(' ')} --cwd ${name === '@repo/api' ? 'apps/api' : `packages/${name.slice(6)}`}`,
      pnpm: `pnpm --filter ${name} add ${dev}${list.join(' ')}`,
    })[pm]
  for (const [name, { external }] of Object.entries(packages)) {
    if (external.length) commands.push(addTo(`@repo/${name}`, external))
  }
  commands.push(addTo('@repo/api', dependencies), addTo('@repo/api', devDependencies, '-D '))
  // Links the workspace packages that have no external dependencies.
  commands.push(`${pm} install`)
}

// pnpm runs no dependency build scripts unless they are listed.
if (pm === 'pnpm') {
  const members = layout === 'monorepo' ? "packages:\n  - 'apps/*'\n  - 'packages/*'\n" : ''
  writeFileSync(join(root, 'pnpm-workspace.yaml'), `${members}allowBuilds:\n  esbuild: true\n  sharp: true\n  workerd: true\n`)
}

const run = `${pm} run`
console.log(
  [`cd ${root}`, ...commands, `${run} db:generate`, ...(db === 'd1' ? [`${run} db:migrate:local`] : []), `${run} types`, `${run} typecheck`, db === 'pg' ? `TEST_DATABASE_URL=postgres://... ${run} test` : `${run} test`].join('\n'),
)
