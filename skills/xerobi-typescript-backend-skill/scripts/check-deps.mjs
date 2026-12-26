#!/usr/bin/env node
// Usage: node check-deps.mjs [project-dir]
// Reports deprecated, outdated and stale direct dependencies. JSON on stdout.
// Exit 0: nothing to fix. 1: something deprecated or outdated. 2: could not check.
import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const dir = resolve(process.argv[2] ?? '.')
const STALE_DAYS = 365

let pkg
try {
  pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
} catch (error) {
  console.error(`Cannot read package.json in ${dir}: ${error.message}`)
  process.exit(2)
}

const deps = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })

function installed(name) {
  for (let d = dir; ; d = resolve(d, '..')) {
    const file = join(d, 'node_modules', name, 'package.json')
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')).version
    if (d === resolve(d, '..')) return null
  }
}

const numbers = (v) => v.split('-')[0].split('.').map(Number)
function older(a, b) {
  const x = numbers(a)
  const y = numbers(b)
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]
  return a.includes('-') && !b.includes('-')
}

async function view(spec, ...fields) {
  const { stdout } = await run('npm', ['view', spec, ...fields, '--json'], { cwd: dir })
  return stdout.trim() ? JSON.parse(stdout) : undefined
}

async function check([name, range]) {
  if (/^(workspace|file|link|git|https?|npm):/.test(range)) return { name, range, status: ['skipped'] }
  try {
    const info = await view(name, 'dist-tags', 'time')
    const latest = info['dist-tags'].latest
    const current = installed(name) ?? /\d+\.\d+\.\d+(-[\w.]+)?/.exec(range)?.[0] ?? null
    const deprecated = await view(`${name}@${current ?? latest}`, 'deprecated')
    const age = Math.floor((Date.now() - Date.parse(info.time[latest])) / 86_400_000)
    const status = []
    if (deprecated) status.push('deprecated')
    if (!current) status.push('unknown-version')
    else if (older(current, latest)) status.push('outdated')
    if (current?.includes('-')) status.push('prerelease')
    if (age > STALE_DAYS) status.push('stale')
    return { name, range, current, latest, daysSinceLatest: age, deprecated, status }
  } catch (error) {
    return { name, range, status: ['error'], error: String(error.stderr || error.message).split('\n')[0] }
  }
}

const results = []
for (let i = 0; i < deps.length; i += 6) {
  results.push(...(await Promise.all(deps.slice(i, i + 6).map(check))))
}

const flagged = results.filter((r) => r.status.length)
console.log(JSON.stringify({ checked: results.length, flagged }, null, 2))
console.error(`${results.length} dependencies checked, ${flagged.length} flagged`)
const has = (s) => results.some((r) => r.status.includes(s))
process.exitCode = has('error') ? 2 : has('deprecated') || has('outdated') || has('prerelease') ? 1 : 0
