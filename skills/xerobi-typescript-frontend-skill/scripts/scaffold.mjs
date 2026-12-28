#!/usr/bin/env node
// Usage: node scaffold.mjs <new-dir> [--layout single|monorepo] [--pm npm|bun|pnpm]
// Copies the tested starter. Installs nothing; prints the commands that pull latest versions.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    layout: { type: 'string', default: 'single' },
    pm: { type: 'string', default: 'npm' },
  },
})
const { layout, pm } = values
const [target] = positionals
if (!target || !['single', 'monorepo'].includes(layout) || !['npm', 'bun', 'pnpm'].includes(pm)) {
  console.error('Usage: scaffold.mjs <new-dir> [--layout single|monorepo] [--pm npm|bun|pnpm]')
  process.exit(2)
}
const root = resolve(target)
if (existsSync(root) && readdirSync(root).some((f) => f !== '.git')) {
  console.error(`${root} is not empty`)
  process.exit(2)
}

const starter = fileURLToPath(new URL('../assets/starter/', import.meta.url))
const app = layout === 'monorepo' ? join(root, 'apps/web') : root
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

const scripts = {
  dev: 'cf dev',
  build: 'cf build',
  types: 'cf workers types',
  typecheck: 'tsc',
  test: 'vitest run',
  'ui:audit': 'node scripts/design-audit.mjs',
  deploy: 'cf build && cf deploy --prebuilt',
}
const dependencies = [
  '@tanstack/react-start', '@tanstack/react-router', '@tanstack/react-query', '@tanstack/react-router-ssr-query',
  'react', 'react-dom', '@xerobi/ui', '@xerobi/tokens', 'tailwindcss', 'lucide-react', 'zod',
  'motion', 'gsap', '@gsap/react', 'three', '@react-three/fiber',
]
const devDependencies = [
  'cf', 'vite', '@cloudflare/vite-plugin', '@vitejs/plugin-react', '@tailwindcss/vite', 'typescript',
  'vitest', 'jsdom', '@xerobi/ui-cli', '@testing-library/dom', '@testing-library/react', '@testing-library/user-event', 'vitest-axe',
  '@types/node', '@types/react', '@types/react-dom', '@types/three',
]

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
    types: { local: [], external: [] },
    validators: { local: [], external: ['zod'] },
    utils: { local: ['types'], external: ['@tanstack/react-query'] },
  }
  const linked = (names) => Object.fromEntries(names.map((n) => [`@repo/${n}`, link]))

  for (const [name, { local }] of Object.entries(packages)) {
    const dir = join(root, 'packages', name)
    mkdirSync(dir, { recursive: true })
    renameSync(join(app, 'src', name), join(dir, 'src'))
    const modules = readdirSync(join(dir, 'src')).map((f) => f.replace(/\.ts$/, '')).sort()
    writeFileSync(join(dir, 'src/index.ts'), modules.map((m) => `export * from './${m}'\n`).join(''))
    writeJson(join(dir, 'package.json'), {
      name: `@repo/${name}`,
      private: true,
      type: 'module',
      exports: { '.': './src/index.ts' },
      ...(local.length && { dependencies: linked(local) }),
    })
    writeJson(join(dir, 'tsconfig.json'), { extends: '../../tsconfig.base.json', include: ['src'] })
  }

  // Point imports at the packages.
  for (const file of [...files(join(app, 'src')), ...files(join(app, 'test')), ...files(join(root, 'packages'))]) {
    if (!/\.tsx?$/.test(file)) continue
    const source = readFileSync(file, 'utf8')
    const next = source.replace(/'#\/(constants|types|utils|validators)\/[\w.-]+'/g, "'@repo/$1'")
    if (next !== source) writeFileSync(file, next)
  }

  const { types, paths, ...shared } = JSON.parse(readFileSync(join(app, 'tsconfig.json'), 'utf8')).compilerOptions
  writeJson(join(root, 'tsconfig.base.json'), { compilerOptions: shared })
  writeJson(join(app, 'tsconfig.json'), {
    extends: '../../tsconfig.base.json',
    compilerOptions: { types, paths },
    include: ['src', 'test', '*.ts'],
  })

  writeJson(join(app, 'package.json'), {
    name: '@repo/web',
    private: true,
    type: 'module',
    scripts,
    dependencies: linked(Object.keys(packages)),
  })
  const each = (script) =>
    ({ npm: `npm run ${script} -w @repo/web`, bun: `bun run --filter @repo/web ${script}`, pnpm: `pnpm --filter @repo/web ${script}` })[pm]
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
      bun: `bun add ${dev}${list.join(' ')} --cwd ${name === '@repo/web' ? 'apps/web' : `packages/${name.slice(6)}`}`,
      pnpm: `pnpm --filter ${name} add ${dev}${list.join(' ')}`,
    })[pm]
  for (const [name, { external }] of Object.entries(packages)) {
    if (external.length) commands.push(addTo(`@repo/${name}`, external))
  }
  commands.push(addTo('@repo/web', dependencies), addTo('@repo/web', devDependencies, '-D '))
  // Links the workspace packages that have no external dependencies.
  commands.push(`${pm} install`)
}

// pnpm runs no dependency build scripts unless they are listed.
if (pm === 'pnpm') {
  const members = layout === 'monorepo' ? "packages:\n  - 'apps/*'\n  - 'packages/*'\n" : ''
  writeFileSync(join(root, 'pnpm-workspace.yaml'), `${members}allowBuilds:\n  esbuild: true\n  sharp: true\n  workerd: true\n`)
}

const run = `${pm} run`
// The build writes src/routeTree.gen.ts, which the typecheck needs.
console.log([`cd ${root}`, ...commands, `${run} build`, `${run} typecheck`, `${run} test`, `${run} ui:audit`].join('\n'))
