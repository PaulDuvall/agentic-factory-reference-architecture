import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ROOT } from '../scripts/lib.ts';

const WORKFLOWS = path.join(ROOT, '.github', 'workflows');

/** Every `uses:` value and every key that names a cache, anywhere in a parsed workflow. */
function walk(node: unknown, uses: string[], caches: [string, unknown][]): void {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, uses, caches)); return; }
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if (k === 'uses' && typeof v === 'string') uses.push(v);
    if (/cache/i.test(k)) caches.push([k, v]);
    walk(v, uses, caches);
  }
}

function workflows(): [string, Record<string, unknown>][] {
  if (!fs.existsSync(WORKFLOWS)) return [];
  return fs.readdirSync(WORKFLOWS).filter((f) => /\.ya?ml$/.test(f)).map((f) => [f, parse(fs.readFileSync(path.join(WORKFLOWS, f), 'utf8')) as Record<string, unknown>]);
}

describe('CI workflow', () => {
  it('SPEC-RA-001-R24 the CI workflow exists', () => {
    expect(workflows().map(([f]) => f)).toContain('ci.yml');
  });

  it('SPEC-RA-001-R24 every workflow sets permissions to {} at the top', () => {
    for (const [f, w] of workflows()) expect(w.permissions, f).toEqual({});
  });

  it('SPEC-RA-001-R24 every action is pinned by a full commit SHA', () => {
    for (const [f, w] of workflows()) {
      const uses: string[] = [];
      walk(w, uses, []);
      expect(uses.length, f).toBeGreaterThan(0);
      for (const u of uses) expect(u, `${f}: ${u}`).toMatch(/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/);
    }
  });

  it('SPEC-RA-001-R24 no job uses a cache', () => {
    for (const [f, w] of workflows()) {
      const uses: string[] = [];
      const caches: [string, unknown][] = [];
      walk(w, uses, caches);
      for (const u of uses) expect(u, `${f}: ${u}`).not.toMatch(/^actions\/cache[@/]/);
      for (const [k, v] of caches) expect([false, 'none', 'false'], `${f}: ${k}`).toContain(v);
      expect(w['cache-mode'], f).toBe('none');
      const text = fs.readFileSync(path.join(WORKFLOWS, f), 'utf8');
      for (const line of text.split('\n').filter((l) => /pip install/.test(l))) expect(line, f).toContain('--no-cache-dir');
    }
  });
});
