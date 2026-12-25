#!/usr/bin/env node
// Checks every skill against the Agent Skills spec plus repository conventions.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { loadRules, loadSkills, ROOT } from './lib/skills.mjs';

const PREFIX = 'xerobi-';
const errors = [];
const skills = loadSkills();

for (const skill of skills) {
  const fail = (message) => errors.push(`${skill.directory}: ${message}`);
  const { name, description, license, metadata } = skill.frontmatter;

  if (name !== skill.directory) fail('frontmatter "name" must match the directory name');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name ?? '') || name.length > 64) fail('invalid "name"');
  if (!name?.startsWith(PREFIX)) fail(`"name" must start with "${PREFIX}"`);
  if (!description || description.length > 1024) fail('"description" must be 1-1024 characters');
  // Repository conventions do not apply to synced skills.
  if (skill.synced) continue;
  if (!license) fail('missing "license"');
  if (!metadata?.author || !metadata?.version) fail('missing metadata.author or metadata.version');
  if (skill.source.split('\n').length > 500) fail('SKILL.md is longer than 500 lines');

  const markdown = readdirSync(skill.path, { recursive: true })
    .filter((f) => f.endsWith('.md') && !f.startsWith('rules') && f !== 'REFERENCE.md');
  for (const file of markdown) {
    const text = readFileSync(join(skill.path, file), 'utf8');
    for (const [, link] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)/g)) {
      if (!existsSync(join(skill.path, dirname(file), link))) fail(`${file}: broken link ${link}`);
    }
  }

  for (const section of loadRules(skill) ?? []) {
    for (const rule of section.rules) {
      if (!rule.title || !rule.impact) fail(`rules/${rule.id}.md: missing title or impact`);
      if (!skill.body.includes(`\`${rule.id}\``)) fail(`SKILL.md does not list rule ${rule.id}`);
    }
  }
}

const listed = JSON.parse(readFileSync(join(ROOT, 'skills.sh.json'), 'utf8'))
  .groupings.flatMap((group) => group.skills);
for (const { directory } of skills) {
  if (!listed.includes(directory)) errors.push(`skills.sh.json: ${directory} is not grouped`);
}
for (const name of listed) {
  if (!skills.some((s) => s.directory === name)) errors.push(`skills.sh.json: unknown skill ${name}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${skills.length} skills are valid`);
