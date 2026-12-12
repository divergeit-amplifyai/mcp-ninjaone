// Builds src/content/docs from the repository's Markdown so the site never
// drifts from the files people read on GitHub. Run by `npm run build`.
// Relative links are rewritten: a page in the site becomes a site link, an
// image in docs/assets is copied to public/assets, anything else points at
// the file on GitHub.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(site, '..');
const out = join(site, 'src/content/docs');
const blob = 'https://github.com/patrickking67/ninjaone-mcp/blob/main/';

const pages = [
  ['README.md', 'readme', 'README'],
  ['docs/TOOLS.md', 'tools'],
  ['docs/api-tips.md', 'api-tips'],
  ['docs/platform-notes.md', 'platform-notes'],
  ['plugins/ninjaone/README.md', 'plugin', 'Claude Code and Codex plugin'],
  ['docs/deploy-azure.md', 'deploy-azure'],
  ['docs/deploy-cloudflare.md', 'deploy-cloudflare'],
  ['docs/deploy-aws.md', 'deploy-aws'],
  ['docs/DESIGN.md', 'design'],
  ['docs/api-coverage.md', 'api-coverage'],
];
const slugOf = new Map(pages.map(([file, slug]) => [file, slug]));
slugOf.set('docs/README.md', '');

const HTML = /<(?!\/?(?:p|img|a|picture|source|br|details|summary|sub|sup|kbd)\b)/g;

function rewrite(target, fromFile) {
  if (/^(?:[a-z]+:|#|\/)/i.test(target)) return target;
  const [path, hash = ''] = target.split('#');
  const file = posix.normalize(posix.join(posix.dirname(fromFile), path));
  const anchor = hash ? `#${hash}` : '';
  if (slugOf.has(file)) return `../${slugOf.get(file)}${slugOf.get(file) ? '/' : ''}${anchor}`;
  if (file.startsWith('docs/assets/')) return `../assets/${file.slice('docs/assets/'.length)}`;
  return `${blob}${file}${anchor}`;
}

function convert(text, fromFile) {
  const lines = text.split('\n');
  let fence = false;
  return lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return line; }
    if (fence) return line;
    // Split on inline code so only prose is touched.
    return line.split(/(`[^`]*`)/).map((part, i) => {
      if (i % 2) return part;
      return part
        .replace(HTML, '&lt;')
        .replace(/\]\(([^)\s]+)\)/g, (_, t) => `](${rewrite(t, fromFile)})`)
        .replace(/\b(src|href)="([^"]+)"/g, (_, a, t) => `${a}="${rewrite(t, fromFile)}"`)
        .replace(/\bsrcset="([^"]+)"/g, (_, t) => `srcset="${rewrite(t, fromFile)}"`);
    }).join('');
  }).join('\n');
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(repo, 'docs/assets'), join(site, 'public/assets'), { recursive: true });

for (const [file, slug, fixedTitle] of pages) {
  let body = readFileSync(join(repo, file), 'utf8');
  const h1 = body.match(/^# (.+)$/m);
  const title = fixedTitle ?? h1?.[1] ?? slug;
  if (!fixedTitle && h1) body = body.replace(h1[0], '');
  const front = `---\ntitle: ${JSON.stringify(title)}\neditUrl: ${JSON.stringify(`https://github.com/patrickking67/ninjaone-mcp/edit/main/${file}`)}\n---\n\n`;
  const note = `<!-- Generated from ${file} by site/scripts/sync-docs.mjs. Edit that file. -->\n`;
  writeFileSync(join(out, `${slug}.md`), front + note + convert(body, file).trimStart());
}

// Figures and skills for the home page, read from the repo so they never drift.
const readme = readFileSync(join(repo, 'README.md'), 'utf8');
const m = readme.match(/^(\d+) tools: (\d+) read, (\d+) interactive views, (\d+) write, (\d+) destructive\./m);
if (!m) throw new Error('README tool count line not found; update sync-docs.mjs');
const ops = readme.match(/All (\d+) operations/);
const skillsDir = join(repo, 'plugins/ninjaone/skills');
const skills = readdirSync(skillsDir).sort().map((name) => {
  const text = readFileSync(join(skillsDir, name, 'SKILL.md'), 'utf8');
  const desc = text.match(/^description:\s*(.+)$/m)?.[1] ?? '';
  return { name, summary: desc.split(/ - | Use when/)[0].replace(/\.$/, '') };
});
const data = {
  tools: Number(m[1]), operations: Number(ops?.[1] ?? 0),
  kinds: { read: Number(m[2]), interactive: Number(m[3]), write: Number(m[4]), destructive: Number(m[5]) },
  skills,
};
mkdirSync(join(site, 'src/data'), { recursive: true });
writeFileSync(join(site, 'src/data/generated.json'), JSON.stringify(data, null, 2));

writeFileSync(join(out, 'index.mdx'), readFileSync(join(site, 'src/home.mdx'), 'utf8'));
console.log(`synced ${pages.length} pages and the home page into ${relative(site, out)}`);
