// Skills: the plugin's SKILL.md files are served by the server on every lane, packed
// into the .mcpb, and only name tools this server registers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { json, startMockApi, startServer, textOf } from './harness.mjs';

const SKILLS_DIR = join(import.meta.dirname, '..', 'plugins', 'ninjaone', 'skills');
const folders = readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();

test('every SKILL.md follows the Agent Skills front matter rules', () => {
  assert.ok(folders.length > 0);
  for (const name of folders) {
    const text = readFileSync(join(SKILLS_DIR, name, 'SKILL.md'), 'utf8');
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
    assert.ok(front, `${name}: front matter`);
    assert.equal(/^name:\s*(.+)$/m.exec(front[1])?.[1].trim(), name, `${name}: name matches folder`);
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    const description = /^description:\s*(.+)$/m.exec(front[1])?.[1].trim() ?? '';
    assert.ok(description.length > 0 && description.length <= 1024, `${name}: description 1-1024 chars`);
    assert.ok(text.split('\n').length <= 500, `${name}: under 500 lines`);
  }
});

test('list_skills and get_skill serve every skill without calling NinjaOne, and skill:// resources match', async () => {
  const api = await startMockApi();
  const server = await startServer({ NINJAONE_BASE_URL: api.url, NINJAONE_TOOLSETS: 'all' });
  try {
    const { tools } = await server.client.listTools();
    const registered = new Set(tools.map((t) => t.name));
    for (const name of ['ninjaone_list_skills', 'ninjaone_get_skill']) {
      const tool = tools.find((t) => t.name === name);
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.destructiveHint, false);
    }

    const list = json(await server.client.callTool({ name: 'ninjaone_list_skills', arguments: {} }));
    assert.deepEqual(list.skills.map((s) => s.name), folders);

    for (const name of folders) {
      const skill = json(await server.client.callTool({ name: 'ninjaone_get_skill', arguments: { name } }));
      assert.equal(skill.markdown, readFileSync(join(SKILLS_DIR, name, 'SKILL.md'), 'utf8'));
      const resource = await server.client.readResource({ uri: `skill://ninjaone/${name}/SKILL.md` });
      assert.equal(resource.contents[0].text, skill.markdown);
      // A skill may only name tools this server registers (all toolsets are on here).
      for (const [tool] of skill.markdown.matchAll(/\bninjaone_[a-z_]*[a-z](?![a-z_*])/g)) {
        assert.ok(registered.has(tool), `${name} names ${tool}, which is not registered`);
      }
    }

    const missing = await server.client.callTool({ name: 'ninjaone_get_skill', arguments: { name: 'no-such-skill' } });
    assert.equal(missing.isError, true);
    assert.match(textOf(missing).trim().split('\n').at(-1), /^Next step: /);

    const { resources } = await server.client.listResources();
    assert.equal(resources.filter((r) => r.uri.startsWith('skill://ninjaone/')).length, folders.length);
    assert.equal(api.requests.length, 0);
  } finally {
    await server.close();
    await api.close();
  }
});
