#!/usr/bin/env node
// Inline llms.txt (the NinjaOne docs index) and docs/api-tips.md into a
// TypeScript module (with docs/platform-notes.md), so the ninjaone://docs/*
// resources work on every lane, including the
// Cloudflare Worker, which has no file system to read it from.
//
// Usage: node scripts/gen-docs.mjs [--check]

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'generated', 'llms.ts');
const CHECK = process.argv.includes('--check');

const text = readFileSync(join(ROOT, 'llms.txt'), 'utf8');
const tips = readFileSync(join(ROOT, 'docs', 'api-tips.md'), 'utf8');
const platform = readFileSync(join(ROOT, 'docs', 'platform-notes.md'), 'utf8');
const content = `// GENERATED FILE: do not edit. Regenerate with \`npm run gen:docs\` after changing llms.txt, docs/api-tips.md or docs/platform-notes.md.
export const LLMS_TXT = ${JSON.stringify(text)};
export const API_TIPS = ${JSON.stringify(tips)};
export const PLATFORM_NOTES = ${JSON.stringify(platform)};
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
