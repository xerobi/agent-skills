#!/usr/bin/env node
// Usage: npm run new -- <name> ["Group"]
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SKILLS_DIR } from './lib/skills.mjs';

const [input, group = 'General'] = process.argv.slice(2);
const name = input && (input.startsWith('xerobi-') ? input : `xerobi-${input}`);
if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
  console.error('Usage: npm run new -- <kebab-case-name> ["Group"]');
  process.exit(1);
}
const target = join(SKILLS_DIR, name);
if (existsSync(target)) {
  console.error(`${name} already exists`);
  process.exit(1);
}

cpSync(join(ROOT, 'templates/skill'), target, { recursive: true });
const skillFile = join(target, 'SKILL.md');
writeFileSync(skillFile, readFileSync(skillFile, 'utf8').replaceAll('{{name}}', name));

const configPath = join(ROOT, 'skills.sh.json');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
let entry = config.groupings.find((g) => g.title === group);
if (!entry) config.groupings.push((entry = { title: group, description: `${group} skills.`, skills: [] }));
entry.skills.push(name);
writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
console.log(`Created skills/${name}. Edit SKILL.md, then run "npm run validate".`);
