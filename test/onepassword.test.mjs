// The 1Password source: only fills empty credentials, only from a private "ninjaone"
// entry, only the fields this server reads, and never throws.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyOnePassword, clearTemplates } from '../dist/onepassword.js';

function setup(entry, opOutput, { isPrivate = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ninjaone-1p-'));
  writeFileSync(join(dir, 'sources.json'), JSON.stringify({ account: 'ACCT', op: '/fake/op', node: '/fake/node', vendors: entry ? { ninjaone: entry } : {} }));
  const calls = [];
  const deps = {
    platform: 'darwin',
    sourcesDir: dir,
    isPrivate: () => isPrivate,
    run: (file, args, env) => {
      calls.push({ file, args, env });
      if (opOutput instanceof Error) throw opOutput;
      return JSON.stringify(opOutput);
    },
  };
  return { deps, calls, done: () => rmSync(dir, { recursive: true, force: true }) };
}

const ENTRY = { environment: 'env-id', required: ['NINJAONE_CLIENT_ID', 'NINJAONE_CLIENT_SECRET'] };
const VALUES = { NINJAONE_CLIENT_ID: 'id-from-op', NINJAONE_CLIENT_SECRET: 'secret-from-op', NINJAONE_REGION: 'eu' };

test('1password fills empty credentials from the ninjaone entry and keeps a set region', () => {
  const s = setup(ENTRY, VALUES);
  try {
    const env = { NINJAONE_REGION: 'us' };
    const result = applyOnePassword(env, s.deps);
    assert.deepEqual(result, { loaded: ['NINJAONE_CLIENT_ID', 'NINJAONE_CLIENT_SECRET'] });
    assert.equal(env.NINJAONE_CLIENT_SECRET, 'secret-from-op');
    assert.equal(env.NINJAONE_REGION, 'us');
    const { file, args } = s.calls[0];
    assert.equal(file, '/fake/op');
    assert.deepEqual(args.slice(0, 5), ['run', '--account', 'ACCT', '--environment', 'env-id']);
    assert.deepEqual(args.slice(-3), ['NINJAONE_CLIENT_ID', 'NINJAONE_CLIENT_SECRET', 'NINJAONE_REGION']);
  } finally {
    s.done();
  }
});

test('1password is skipped when the client settings carry credentials, off, or not macOS', () => {
  const s = setup(ENTRY, VALUES);
  try {
    assert.equal(applyOnePassword({ NINJAONE_CLIENT_ID: 'x' }, s.deps), undefined);
    assert.equal(applyOnePassword({ NINJAONE_1PASSWORD: 'off' }, s.deps), undefined);
    assert.equal(applyOnePassword({}, { ...s.deps, platform: 'linux' }), undefined);
    assert.equal(s.calls.length, 0);
  } finally {
    s.done();
  }
});

test('1password refuses an open sources file, unknown required fields, and an incomplete Environment, without throwing', () => {
  for (const [entry, out, opts, pattern] of [
    [ENTRY, VALUES, { isPrivate: false }, /private to this user/],
    [{ environment: 'e', required: ['OTHER_KEY'] }, VALUES, {}, /does not read/],
    [ENTRY, { NINJAONE_REGION: 'us' }, {}, /did not return every required field/],
    [ENTRY, new Error('op failed with secret-from-op'), {}, /Unlock 1Password/],
  ]) {
    const s = setup(entry, out, opts);
    try {
      const env = {};
      const result = applyOnePassword(env, s.deps);
      assert.match(result.problem, pattern);
      assert.deepEqual(result.loaded, []);
      assert.equal(env.NINJAONE_CLIENT_SECRET, undefined);
      assert.equal(result.problem.includes('secret-from-op'), false);
    } finally {
      s.done();
    }
  }
  const none = setup(null, VALUES);
  try {
    assert.equal(applyOnePassword({}, none.deps), undefined);
  } finally {
    none.done();
  }
});

test('unfilled ${user_config.*} templates count as empty', () => {
  const env = { NINJAONE_CLIENT_ID: '${user_config.client_id}', NINJAONE_REGION: 'us', OTHER: '${user_config.x}' };
  clearTemplates(env);
  assert.equal(env.NINJAONE_CLIENT_ID, undefined);
  assert.equal(env.NINJAONE_REGION, 'us');
  assert.equal(env.OTHER, '${user_config.x}');
});
