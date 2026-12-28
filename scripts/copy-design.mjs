#!/usr/bin/env node
// Copies skills/xerobi-design into the frontend skill, so installing that skill brings the tokens,
// colour and component rules with it. The design skill stays the only place they are written.
// Usage: node scripts/copy-design.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, SKILLS_DIR } from './lib/skills.mjs';

const source = join(SKILLS_DIR, 'xerobi-design/SKILL.md');
const target = join(SKILLS_DIR, 'xerobi-typescript-frontend-skill/references/xerobi-design.md');
const body = readFileSync(source, 'utf8').replace(/^---\n[\s\S]*?\n---\n+/, '');
const expected = `<!-- Generated from skills/xerobi-design by scripts/copy-design.mjs. Do not edit here. -->\n\n${body}`;

if (!process.argv.includes('--check')) {
  writeFileSync(target, expected);
  console.log(`Copied ${relative(ROOT, source)} into the frontend skill.`);
} else if (readFileSync(target, 'utf8') !== expected) {
  console.error('references/xerobi-design.md is out of date: run "node scripts/copy-design.mjs"');
  process.exit(1);
}
