#!/usr/bin/env node
// Mirrors skills/xerobi-design from xerobi/ui into this repository.
// Usage: npm run sync:design
// Env:   DESIGN_REPO  clone URL (default: https://github.com/xerobi/ui.git)
//        DESIGN_REF   branch or tag (default: main)
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseFrontmatter, ROOT, SKILLS_DIR } from './lib/skills.mjs';

const NAME = 'xerobi-design';
const PATH = `skills/${NAME}`;
const GROUP = 'Design and writing';
const repo = process.env.DESIGN_REPO || 'https://github.com/xerobi/ui.git';
const ref = process.env.DESIGN_REF || 'main';
const target = join(SKILLS_DIR, NAME);
const marker = join(target, '.source.json');

const checkout = mkdtempSync(join(tmpdir(), 'xerobi-ui-'));
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] }).trim();

try {
  if (existsSync(target) && !existsSync(marker)) {
    throw new Error(`skills/${NAME} exists but was not created by this script; move it first`);
  }

  git('clone', '--quiet', '--depth', '1', '--filter=blob:none', '--sparse', '--branch', ref, repo, checkout);
  git('-C', checkout, 'sparse-checkout', 'set', PATH);

  // Validate before touching the current copy.
  const source = join(checkout, PATH);
  if (!existsSync(join(source, 'SKILL.md'))) throw new Error(`${PATH}/SKILL.md not found at ${ref}`);
  for (const file of ['.', ...readdirSync(source, { recursive: true })]) {
    if (lstatSync(join(source, file)).isSymbolicLink()) throw new Error(`symlinks are not allowed: ${file}`);
  }
  const { data } = parseFrontmatter(readFileSync(join(source, 'SKILL.md'), 'utf8'), `${PATH}/SKILL.md`);
  if (data.name !== NAME) throw new Error(`frontmatter "name" must be "${NAME}", found "${data.name}"`);
  if (!data.description || data.description.length > 1024) {
    throw new Error('frontmatter "description" must be 1-1024 characters');
  }

  const commit = git('-C', checkout, 'rev-parse', 'HEAD');
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
  writeFileSync(marker, `${JSON.stringify({ path: PATH, ref, commit }, null, 2)}\n`);

  const configPath = join(ROOT, 'skills.sh.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (!config.groupings.some((g) => g.skills.includes(NAME))) {
    let group = config.groupings.find((g) => g.title === GROUP);
    if (!group) config.groupings.push((group = { title: GROUP, description: `${GROUP} skills.`, skills: [] }));
    group.skills.push(NAME);
    writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
  }
  console.log(`Synced ${NAME} at ${commit.slice(0, 7)}. Review with "git diff", then run "npm run build".`);
} catch (error) {
  console.error(`Sync failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  rmSync(checkout, { recursive: true, force: true });
}
