#!/usr/bin/env node
// Builds the published site:
//   dist/agent-skills/<name>/<file>          every skill file, browsable by URL
//   dist/agent-skills/<name>.tar.gz          installable archive (multi-file skills)
//   dist/.well-known/agent-skills/index.json discovery index (RFC v0.2.0)
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { create } from 'tar'

import { loadSkills, ROOT } from './lib/skills.mjs'

// Files live on www. The index stays on the apex domain and links across with full URLs.
const ORIGIN = process.env.SITE_ORIGIN ?? 'https://www.xerobi.com'
const BASE = '/agent-skills'
const INDEX_DIR = '/.well-known/agent-skills'
const dist = join(ROOT, 'dist')
const out = join(dist, BASE)
const indexDir = join(dist, INDEX_DIR)
rmSync(dist, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
mkdirSync(indexDir, { recursive: true })
cpSync(join(ROOT, 'public'), dist, { recursive: true })

const entries = []
const redirects = []
for (const skill of loadSkills()) {
  const { name, description } = skill.frontmatter
  const files = readdirSync(skill.path, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) =>
      join(e.parentPath, e.name)
        .slice(skill.path.length + 1)
        .replaceAll('\\', '/'),
    )
    .sort()

  const single = files.length === 1
  const file = single ? `${name}/SKILL.md` : `${name}.tar.gz`
  for (const relative of files) cpSync(join(skill.path, relative), join(out, name, relative))
  if (!single) {
    // Fixed mtime and portable headers keep the digest stable between builds.
    await create(
      {
        cwd: skill.path,
        file: join(out, file),
        gzip: { level: 9 },
        portable: true,
        mtime: new Date(0),
      },
      files,
    )
    // Accept the nested and trailing-slash spellings of the archive URL.
    for (const from of [`${name}.tar.gz/`, `${name}/${name}.tar.gz`, `${name}/${name}.tar.gz/`]) {
      redirects.push(`${BASE}/${from} ${BASE}/${file} 301`)
    }
  }

  const digest = createHash('sha256')
    .update(readFileSync(join(out, file)))
    .digest('hex')
  entries.push({
    name,
    type: single ? 'skill-md' : 'archive',
    description,
    url: `${ORIGIN}${BASE}/${file}`,
    digest: `sha256:${digest}`,
  })
}

const index = {
  $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
  skills: entries,
}
writeFileSync(join(indexDir, 'index.json'), `${JSON.stringify(index, null, 2)}\n`)
writeFileSync(join(dist, '_redirects'), `${redirects.join('\n')}\n`)
console.log(`Built ${entries.length} skills into dist${BASE}, index in dist${INDEX_DIR}`)
