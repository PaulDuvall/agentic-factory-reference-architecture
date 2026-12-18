// Fixtures for the tests: a disposable copy of the repository, YAML edits and a check context.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse, stringify } from 'yaml';
import { ROOT } from '../scripts/lib.ts';
import { defaultContext, ensureCommit, type Context } from '../scripts/checks.ts';
import { generate } from '../scripts/generate.ts';

const SKIP = new Set(['node_modules', '.git', '.cache', 'site']);

/** A copy of the working tree, without git data, caches or dependencies. */
export function copyRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afra-'));
  fs.cpSync(ROOT, dir, { recursive: true, filter: (src) => src === ROOT || !SKIP.has(path.basename(src)) });
  return dir;
}

/** A context that reads implementation clones from the real cache and this repository's history from the real checkout. */
export function ctx(root: string = ROOT): Context {
  return { ...defaultContext(root), cacheDir: path.join(ROOT, '.cache', 'repos'), selfGitDir: ROOT };
}

export function editYaml<T = Record<string, unknown>>(root: string, rel: string, edit: (doc: T) => void): void {
  const full = path.join(root, rel);
  const doc = parse(fs.readFileSync(full, 'utf8')) as T;
  edit(doc);
  fs.writeFileSync(full, stringify(doc, { lineWidth: 0 }));
}

export function editText(root: string, rel: string, edit: (text: string) => string): void {
  const full = path.join(root, rel);
  fs.writeFileSync(full, edit(fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : ''));
}

/** Writes the generator's output into root, as `npm run generate` does. */
export function writeGenerated(root: string): void {
  for (const [p, content] of generate(root)) {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), content);
  }
}

/** A file from an implementation repository at a commit, read through the shared clone cache. */
export function showAt(repo: string, sha: string, file: string): string {
  const dir = ensureCommit(path.join(ROOT, '.cache', 'repos'), repo, sha);
  return execFileSync('git', ['-C', dir, 'show', `${sha}:${file}`], { encoding: 'utf8' });
}

export function git(root: string, ...args: string[]): string {
  return execFileSync('git', ['-C', root, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

export interface SlotDoc { slots: Record<string, unknown>[] }
export type SlotRow = {
  id: string; level: string; plane: string; zone: number; profiles: string[]; invariants: string[];
  threats: string[]; sources: string[]; practices: string[]; purpose: string; trust_boundary: { never: string[] };
  [k: string]: unknown;
};
export const slotsOf = (d: SlotDoc) => d.slots as SlotRow[];
