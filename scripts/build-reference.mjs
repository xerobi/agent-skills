#!/usr/bin/env node
// Compiles each skill with a metadata.json into a single REFERENCE.md.
// Use --check to fail when a committed REFERENCE.md is stale.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadRules, loadSkills, parseFrontmatter } from './lib/skills.mjs';

const check = process.argv.includes('--check');
const anchor = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

function header({ frontmatter, metadata }) {
  return [
    `# ${metadata.title}`,
    `**Version ${frontmatter.metadata.version}**  \n${metadata.organization}  \n${metadata.date}`,
    '> Generated file. Edit the sources and run `npm run reference`.',
    `## Abstract\n\n${metadata.abstract}`,
  ];
}

function fromRules(skill, sections) {
  const toc = [];
  const content = [];
  sections.forEach((section, index) => {
    const number = index + 1;
    const title = `${number}. ${section.title}`;
    toc.push(`${number}. [${section.title}](#${anchor(title)}) (${section.impact})`);
    content.push(`## ${title}`, `**Impact: ${section.impact}**`, section.description);
    section.rules.forEach((rule, ruleIndex) => {
      const heading = `${number}.${ruleIndex + 1} ${rule.title}`;
      toc.push(`   - [${heading}](#${anchor(heading)})`);
      let body = rule.body.replace(/^## .*\n+/, '');
      if (!body.startsWith('**Impact')) body = `**Impact: ${rule.impact}**\n\n${body}`;
      content.push(`### ${heading}`, body);
    });
  });
  return [`## Table of contents\n\n${toc.join('\n')}`, ...content];
}

const fromFiles = (skill) =>
  skill.metadata.compile.map((file) => {
    const source = readFileSync(join(skill.path, file), 'utf8');
    const body = (source.startsWith('---') ? parseFrontmatter(source, file).body : source).trim();
    // The generated header already carries the skill title.
    return file === 'SKILL.md' ? body.replace(/^# .*\n+/, '') : body;
  });

let stale = 0;
for (const skill of loadSkills().filter((s) => s.metadata && !s.synced)) {
  const sections = loadRules(skill);
  const parts = [...header(skill), ...(sections ? fromRules(skill, sections) : fromFiles(skill))];
  const refs = skill.metadata.references ?? [];
  if (refs.length) parts.push(`## References\n\n${refs.map((url, i) => `${i + 1}. <${url}>`).join('\n')}`);
  const output = `${parts.join('\n\n')}\n`;
  const target = join(skill.path, 'REFERENCE.md');

  if (check) {
    if (!existsSync(target) || readFileSync(target, 'utf8') !== output) {
      console.error(`${skill.directory}: REFERENCE.md is stale, run "npm run reference"`);
      stale += 1;
    }
  } else {
    writeFileSync(target, output);
    console.log(`${skill.directory}: REFERENCE.md written`);
  }
}
process.exitCode = stale ? 1 : 0;
