#!/usr/bin/env node
// Inline llms.txt (the NinjaOne docs index) and docs/api-tips.md into a
// TypeScript module (with docs/platform-notes.md), so the ninjaone://docs/*
// resources work on every lane, including the
// Cloudflare Worker, which has no file system to read it from.
//
// Usage: node scripts/gen-docs.mjs [--check]

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'generated', 'llms.ts');
const CHECK = process.argv.includes('--check');

const text = readFileSync(join(ROOT, 'llms.txt'), 'utf8');
const tips = readFileSync(join(ROOT, 'docs', 'api-tips.md'), 'utf8');
const platform = readFileSync(join(ROOT, 'docs', 'platform-notes.md'), 'utf8');
// Skills: plugins/ninjaone/skills/<name>/SKILL.md is the one source. The plugin ships
// the folders; the server serves the same text (ninjaone_list_skills, ninjaone_get_skill,
// skill://ninjaone/<name>/SKILL.md) so the .mcpb and the remote lanes carry them too.
const SKILLS_DIR = join(ROOT, 'plugins', 'ninjaone', 'skills');
const skills = readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()
  .map((name) => {
    const markdown = readFileSync(join(SKILLS_DIR, name, 'SKILL.md'), 'utf8');
    const front = /^---\n([\s\S]*?)\n---\n/.exec(markdown);
    if (!front) throw new Error(`skills/${name}/SKILL.md has no YAML front matter`);
    const read = (key) => new RegExp(`^${key}:\\s*(.+)$`, 'm').exec(front[1])?.[1]?.trim();
    const skillName = read('name');
    const description = read('description');
    if (skillName !== name) throw new Error(`skills/${name}/SKILL.md: name must be "${name}", found "${skillName}"`);
    if (!description) throw new Error(`skills/${name}/SKILL.md has no description`);
    if (!/^[a-z0-9-]{1,64}$/.test(name)) throw new Error(`skill name ${name} must be lowercase letters, digits and hyphens, at most 64 characters`);
    if (description.length > 1024) throw new Error(`skills/${name}/SKILL.md: description is over 1024 characters`);
    return { name, description, markdown };
  });

const content = `// GENERATED FILE: do not edit. Regenerate with \`npm run gen:docs\` after changing llms.txt, docs/api-tips.md, docs/platform-notes.md or plugins/ninjaone/skills.
export const LLMS_TXT = ${JSON.stringify(text)};
export const API_TIPS = ${JSON.stringify(tips)};
export const PLATFORM_NOTES = ${JSON.stringify(platform)};
export const SKILLS: ReadonlyArray<{ name: string; description: string; markdown: string }> = ${JSON.stringify(skills)};
`;

const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : null;
if (current === content) {
  console.error('gen-docs: src/generated/llms.ts is current');
} else if (CHECK) {
  console.error('gen-docs: src/generated/llms.ts is out of date; run `npm run gen:docs`');
  process.exit(1);
} else {
  writeFileSync(OUT, content);
  console.error('gen-docs: wrote src/generated/llms.ts');
}
