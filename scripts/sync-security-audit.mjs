#!/usr/bin/env node
// Ports cloudflare/security-audit-skill to skills/xerobi-security-audit.
// The content stays as upstream wrote it; only the frontmatter "name" changes.
// Usage: npm run sync:security-audit
// Env:   AUDIT_REF  commit, tag or branch (default: the reviewed commit below)
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { SKILLS_DIR } from './lib/skills.mjs'

const NAME = 'xerobi-security-audit'
const PATH = 'skills/security-audit'
const repo = 'https://github.com/cloudflare/security-audit-skill.git'
const ref = process.env.AUDIT_REF || 'ff8913ca900023b4b50b7d0db54fb9c321d7d29f'
const target = join(SKILLS_DIR, NAME)
const marker = join(target, '.source.json')

const checkout = mkdtempSync(join(tmpdir(), 'security-audit-'))
const git = (...args) =>
  execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] }).trim()

try {
  if (existsSync(target) && !existsSync(marker)) {
    throw new Error(`skills/${NAME} exists but was not created by this script; move it first`)
  }
  git('init', '--quiet')
  git('fetch', '--quiet', '--depth', '1', repo, ref)
  git('checkout', '--quiet', 'FETCH_HEAD')

  const source = join(checkout, PATH)
  for (const file of ['.', ...readdirSync(source, { recursive: true })]) {
    if (lstatSync(join(source, file)).isSymbolicLink()) throw new Error(`symlinks are not allowed: ${file}`)
  }
  const skill = readFileSync(join(source, 'SKILL.md'), 'utf8')
  const renamed = skill.replace(/^name: security-audit$/m, `name: ${NAME}`)
  if (renamed === skill) throw new Error('upstream frontmatter changed; review before syncing')

  const commit = git('rev-parse', 'HEAD')
  rmSync(target, { recursive: true, force: true })
  cpSync(source, target, { recursive: true })
  writeFileSync(join(target, 'SKILL.md'), renamed)
  cpSync(join(checkout, 'LICENSE'), join(target, 'LICENSE.txt'))
  writeFileSync(marker, `${JSON.stringify({ repo, path: PATH, ref, commit }, null, 2)}\n`)
  console.log(`Synced ${NAME} at ${commit.slice(0, 7)}. Review with "git diff", then run "npm run build".`)
} catch (error) {
  console.error(`Sync failed: ${error.message}`)
  process.exitCode = 1
} finally {
  rmSync(checkout, { recursive: true, force: true })
}
