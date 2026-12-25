import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const SKILLS_DIR = join(ROOT, 'skills');

export function parseFrontmatter(source, label) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) throw new Error(`${label}: missing frontmatter`);
  return { data: parse(match[1]) ?? {}, body: source.slice(match[0].length) };
}

export function loadSkills() {
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name: directory }) => {
      const path = join(SKILLS_DIR, directory);
      const source = readFileSync(join(path, 'SKILL.md'), 'utf8');
      const { data, body } = parseFrontmatter(source, `${directory}/SKILL.md`);
      const metadataPath = join(path, 'metadata.json');
      const metadata = existsSync(metadataPath)
        ? JSON.parse(readFileSync(metadataPath, 'utf8'))
        : null;
      // Synced skills are owned by another repository and keep its conventions.
      const synced = existsSync(join(path, '.source.json'));
      return { directory, path, source, frontmatter: data, body, metadata, synced };
    })
    .sort((a, b) => a.directory.localeCompare(b.directory));
}

/** Sections declared in rules/_sections.md as "## 1. Title (prefix)". */
export function loadRules(skill) {
  const directory = join(skill.path, 'rules');
  if (!existsSync(directory)) return null;

  const sections = readFileSync(join(directory, '_sections.md'), 'utf8')
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const heading = block.match(/^(\d+)\.\s+(.+?)\s+\(([a-z0-9-]+)\)/);
      if (!heading) throw new Error(`${skill.directory}: bad section "${block.split('\n')[0]}"`);
      const impact = block.match(/\*\*Impact:\*\*\s*([A-Z-]+)/)?.[1];
      const description = block.match(/\*\*Description:\*\*\s*([\s\S]*)/)?.[1].trim();
      return { number: Number(heading[1]), title: heading[2], prefix: heading[3], impact, description, rules: [] };
    });

  // Longest prefix wins, so "react-state-x" is not claimed by a shorter prefix.
  const byLength = [...sections].sort((a, b) => b.prefix.length - a.prefix.length);
  const files = readdirSync(directory).filter((f) => f.endsWith('.md') && !f.startsWith('_'));

  for (const file of files) {
    const id = file.slice(0, -3);
    const section = byLength.find((s) => id.startsWith(`${s.prefix}-`));
    if (!section) throw new Error(`${skill.directory}/rules/${file}: no matching section prefix`);
    const { data, body } = parseFrontmatter(readFileSync(join(directory, file), 'utf8'), file);
    section.rules.push({ id, ...data, body: body.trim() });
  }

  for (const section of sections) {
    section.rules.sort((a, b) => String(a.title).localeCompare(String(b.title), 'en'));
  }
  return sections.filter((section) => section.rules.length > 0);
}
