/**
 * Optional 1Password source for the stdio lanes on macOS.
 *
 * Desktop hosts do not inherit an interactive shell's environment, and an empty
 * extension setting must not mean "no credentials". When NINJAONE_CLIENT_ID and
 * NINJAONE_CLIENT_SECRET are both empty and the private sources file
 * (~/Library/Application Support/Patrick King MCP/sources.json) has a "ninjaone"
 * entry, `op run` resolves that entry's 1Password Environment in a short-lived
 * child process, which returns only the NINJAONE_* fields this server reads over
 * a private pipe. Values go into this process's environment only: never to disk,
 * never to stdout (which belongs to the protocol) and never to a log.
 *
 * Order of sources, first match wins per key: the process environment (client
 * settings), then this, then the optional credentials file (envfile.ts).
 *
 * A failure never stops the server: it is recorded and reported by
 * ninjaone_status_server. NINJAONE_1PASSWORD=off skips this step.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** The vendor key in the sources file. */
export const SOURCES_VENDOR = 'ninjaone';
/** The fields this server may take from the Environment. */
export const ONEPASSWORD_KEYS = ['NINJAONE_CLIENT_ID', 'NINJAONE_CLIENT_SECRET', 'NINJAONE_REGION'] as const;

export interface OnePasswordResult {
  /** Keys set from 1Password (names only). */
  loaded: string[];
  problem?: string;
}

interface Sources {
  account?: unknown;
  op?: unknown;
  node?: unknown;
  vendors?: Record<string, { environment?: unknown; required?: unknown; references?: Record<string, unknown> }>;
}

export interface OnePasswordDeps {
  platform: string;
  sourcesDir: string;
  /** Runs op and returns its stdout. */
  run: (file: string, args: string[], env: Record<string, string>) => string;
  /** True when the path is owned by this user and closed to everyone else. */
  isPrivate: (path: string, kind: 'file' | 'dir') => boolean;
}

function isPrivate(path: string, kind: 'file' | 'dir'): boolean {
  const s = lstatSync(path);
  const uid = typeof process.getuid === 'function' ? process.getuid() : -1;
  return s.uid === uid && (s.mode & 0o077) === 0 && (kind === 'file' ? s.isFile() : s.isDirectory());
}

export const defaultDeps: OnePasswordDeps = {
  platform: process.platform,
  sourcesDir: join(homedir(), 'Library', 'Application Support', 'Patrick King MCP'),
  run: (file, args, env) =>
    execFileSync(file, args, { cwd: '/', env, stdio: ['ignore', 'pipe', 'ignore'], timeout: 45_000, maxBuffer: 65_536, encoding: 'utf8' }),
  isPrivate,
};

const blank = (v: string | undefined) => v === undefined || v.trim() === '';

/** Hosts can pass an unfilled optional setting through as the literal template; treat it as empty. */
export function clearTemplates(env: Record<string, string | undefined> = process.env): void {
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith('NINJAONE_') && /^\$\{user_config\.[A-Za-z0-9_]+\}$/.test(value ?? '')) delete env[key];
  }
}

/** Fill empty NINJAONE_* credentials from 1Password, in place. Never throws. */
export function applyOnePassword(env: Record<string, string | undefined> = process.env, deps: OnePasswordDeps = defaultDeps): OnePasswordResult | undefined {
  if (deps.platform !== 'darwin' || env.NINJAONE_1PASSWORD?.trim().toLowerCase() === 'off') return undefined;
  if (!blank(env.NINJAONE_CLIENT_ID) || !blank(env.NINJAONE_CLIENT_SECRET)) return undefined;
  const file = join(deps.sourcesDir, 'sources.json');
  if (!existsSync(file)) return undefined;
  const fail = (problem: string): OnePasswordResult => ({ loaded: [], problem });
  try {
    if (!deps.isPrivate(deps.sourcesDir, 'dir') || !deps.isPrivate(file, 'file')) {
      return fail('The 1Password sources file and its folder must be private to this user (chmod 700 and 600). Skipped.');
    }
    const settings = JSON.parse(readFileSync(file, 'utf8')) as Sources;
    const source = settings.vendors?.[SOURCES_VENDOR];
    if (!source) return undefined;
    const keys: readonly string[] = ONEPASSWORD_KEYS;
    const required = source.required;
    if (!Array.isArray(required) || !required.length || !required.every((k) => typeof k === 'string' && keys.includes(k))) {
      return fail(`The "${SOURCES_VENDOR}" entry in the 1Password sources file lists required fields this server does not read.`);
    }
    if (typeof settings.op !== 'string' || typeof settings.node !== 'string' || typeof settings.account !== 'string') {
      return fail('The 1Password sources file needs "op", "node" and "account".');
    }
    const args = ['run', '--account', settings.account];
    const childEnv: Record<string, string> = { HOME: homedir(), PATH: '/usr/bin:/bin:/opt/homebrew/bin' };
    if (typeof source.environment === 'string') args.push('--environment', source.environment);
    for (const [key, ref] of Object.entries(source.references ?? {})) {
      if (!keys.includes(key) || typeof ref !== 'string' || !ref.startsWith('op://')) return fail('The 1Password sources file has an invalid reference.');
      childEnv[key] = ref;
    }
    // The child sees the Environment; only the named fields cross its private pipe (its stdout, not this server's).
    const select = 'const o={};for(const k of process.argv.slice(1)){if(process.env[k])o[k]=process.env[k]}process.stdout.write(JSON.stringify(o))';
    args.push('--no-masking', '--', settings.node, '-e', select, ...keys);
    const values = JSON.parse(deps.run(settings.op, args, childEnv)) as Record<string, unknown>;
    if (!required.every((k) => typeof values[k] === 'string' && values[k])) {
      return fail(`The 1Password Environment for "${SOURCES_VENDOR}" did not return every required field.`);
    }
    const loaded: string[] = [];
    for (const key of keys) {
      const value = values[key];
      if (typeof value === 'string' && value && blank(env[key])) {
        env[key] = value;
        loaded.push(key);
      }
    }
    return { loaded };
  } catch {
    return fail('Could not read the NinjaOne credentials from 1Password. Unlock 1Password (or approve its prompt) and restart the client.');
  }
}
