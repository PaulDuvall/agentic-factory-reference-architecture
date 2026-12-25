import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ROOT, listFiles, loadModel, implementations as lists } from '../scripts/lib.ts';
import { ensureCommit, factoryRefs } from '../scripts/checks.ts';
import { ctx } from './helpers.ts';
import {
  STATUSES,
  byZone, coverageById, headline, implementations, inProfile, liveSlot, pathChanges, statusOf, summarize, usedStatuses,
} from '../viewer/model.js';

const VIEWER = path.join(ROOT, 'viewer');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const VENDORED = 'viewer/vendor/js-yaml-5.5.1.umd.min.js';

/** The vendored parser, run as the browser runs it: a classic script that sets jsyaml on its global. */
function browserParser(): { load: (text: string) => unknown } {
  const sandbox: Record<string, unknown> = {};
  vm.runInNewContext(read(VENDORED), sandbox);
  return sandbox.jsyaml as { load: (text: string) => unknown };
}

const VIEWER_FILES = [
  'architecture/zones.yaml', 'architecture/planes.yaml', 'architecture/profiles.yaml', 'architecture/slots.yaml',
  ...listFiles(ROOT, 'conformance', '.yaml'),
];

const m = loadModel();
const slots = m.slots as unknown as Parameters<typeof summarize>[0];
const docs = implementations(m.conformance as unknown as Parameters<typeof implementations>[0]);
const factory = docs.find((d) => d.implementation.name === 'factory')!;

describe('viewer: desired and recorded state', () => {
  it('SPEC-RA-001-R25 the viewer reads this repository and each implementation from GitHub when it loads', () => {
    const app = read('viewer/app.js');
    expect(app).toContain("const AFRA = 'PaulDuvall/agentic-factory-reference-architecture'");
    expect(app).toContain('/repos/${AFRA}/commits/main');
    expect(app).toContain('/repos/${AFRA}/contents/conformance?ref=${sha}');
    expect(app).toContain('/repos/${repo}/compare/${commit}...HEAD');
    for (const f of ['zones', 'planes', 'profiles', 'slots']) expect(app).toContain(`'architecture/${f}.yaml'`);
    const html = read('viewer/index.html');
    expect(html).toContain(`<script src="vendor/${path.basename(VENDORED)}"></script>`);
    expect(html).toContain('<script type="module" src="app.js"></script>');
  });

  it('SPEC-RA-001-R25 the viewer shows every slot, in every zone, for every implementation', () => {
    expect(docs.map((d) => d.implementation.name).sort()).toEqual(lists(m).map((c) => c.implementation.name).sort());
    const zones = byZone(slots, m.zones);
    expect(zones.map((z) => z.zone)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(zones.flatMap((z) => z.slots.map((s) => s.id)).sort()).toEqual(m.slots.map((s) => s.id).sort());
    for (const d of docs) for (const s of m.slots) {
      const st = statusOf(d.slots[s.id]);
      expect(STATUSES, `${d.implementation.name} ${s.id}`).toContain(st);
      if (s.level === 'MUST') expect(st, `${d.implementation.name} ${s.id}`).not.toBe('unrecorded');
    }
  });

  it('SPEC-RA-001-R32 the legend lists only the statuses the chosen implementation uses, and the conflict key only beside the conflicts count', () => {
    for (const d of docs) {
      const expected = STATUSES.filter((st) => slots.some((s) => statusOf(d.slots[s.id]) === st));
      expect(usedStatuses(slots, d), d.implementation.name).toEqual(expected);
    }
    const tenant = docs.find((d) => d.implementation.role === 'reference-tenant')!;
    expect(usedStatuses(slots, tenant)).not.toContain('tenant');
    expect(usedStatuses(slots, factory)).toContain('tenant');
    const html = read('viewer/index.html');
    for (const st of STATUSES) expect(html, st).toContain(`data-status="${st}"`);
    const app = read('viewer/app.js');
    expect(app).toContain('usedStatuses(data.slots, impl.doc)');
    expect(html).toContain('data-key="conflict"');
    expect(app).toContain('const conflictsKnown = Boolean(impl.pinCov);');
    expect(app).toContain(`[data-key="conflict"]').hidden = !conflictsKnown;`);
    expect(app).toContain('if (conflictsKnown) figs.push(');
    expect(app).not.toContain('if (impl.pinCov) figs.push(');
  });

  it('SPEC-RA-001-R25 the viewer counts each profile as the coverage page counts it', () => {
    for (const d of docs) {
      const must = m.slots.filter((s) => s.level === 'MUST');
      const count = (list: typeof must, st: string) => list.filter((s) => d.slots[s.id]?.status === st).length;
      const base = summarize(slots, d, 'baseline');
      const full = summarize(slots, d, 'full');
      expect(base.total).toBe(must.length);
      expect(full.total).toBe(m.slots.filter((s) => s.level !== 'MAY').length);
      for (const st of ['filled', 'partial', 'gap', 'waived', 'tenant']) {
        expect(base.counts[st], `${d.implementation.name} baseline ${st}`).toBe(count(must, st));
        expect(full.counts[st]).toBe(count(m.slots, st));
      }
      const line = `${base.counts.filled} filled, ${base.counts.partial} partial, ${base.counts.gap} gap, ${base.counts.waived} waived, ${base.counts.tenant} held by tenants`;
      expect(read('docs/coverage.md')).toContain(line);
    }
    expect(summarize(slots, factory, 'tracer').total).toBe(m.slots.filter((s) => inProfile(s as never, 'tracer')).length);
  });

  it('SPEC-RA-001-R25 the headline states the filled count, the commits ahead and the slots that changed', () => {
    const sum = { total: 49, counts: { filled: 29 }, drifted: 3 };
    expect(headline('factory', 'Baseline', sum, 24)).toBe('factory fills 29 of 49 baseline slots at its pin. Its main is 24 commits ahead, and 3 of these slots have changed evidence since.');
    expect(headline('factory', 'Baseline', { ...sum, drifted: 0 }, 1)).toContain('1 commit ahead, with no change');
    expect(headline('factory', 'Baseline', sum, 0)).toBe('factory fills 29 of 49 baseline slots at its pin, and its main has not moved since.');
    expect(headline('factory', 'Baseline', sum, null)).toBe('factory fills 29 of 49 baseline slots at its pin.');
  });
});

describe('viewer: changes at main', () => {
  const entry = { status: 'filled', paths: ['scripts/checks.ts', 'infra', 'approvers.txt', 'docs/old.md'], practices: [] as string[] };
  const files = [
    { filename: 'scripts/checks.ts', status: 'modified' },
    { filename: 'infra/main.tf', status: 'added' },
    { filename: 'infra/vars.tf', status: 'modified' },
    { filename: 'approvers.txt', status: 'removed' },
    { filename: 'docs/new.md', status: 'renamed', previous_filename: 'docs/old.md' },
    { filename: 'scripts/checks.test.ts', status: 'modified' },
  ];

  it('SPEC-RA-001-R26 a slot whose evidence file or directory changed is marked changed, naming the path', () => {
    const live = liveSlot(entry, { files, truncated: false }, null, null);
    expect(live.drifted).toBe(true);
    expect(live.paths).toEqual([
      { path: 'scripts/checks.ts', file: 'scripts/checks.ts', status: 'modified' },
      { path: 'infra', file: 'infra/main.tf', status: 'added' },
      { path: 'infra', file: 'infra/vars.tf', status: 'modified' },
      { path: 'approvers.txt', file: 'approvers.txt', status: 'removed' },
      { path: 'docs/old.md', file: 'docs/old.md', status: 'moved', to: 'docs/new.md' },
    ]);
  });

  it('SPEC-RA-001-R26 a removed or moved evidence file is marked gone, and a changed file under a directory is not', () => {
    const live = liveSlot(entry, { files, truncated: false }, null, null);
    expect(live.missing).toEqual(['approvers.txt', 'docs/old.md']);
  });

  it('SPEC-RA-001-R26 a slot whose evidence did not change is not marked, and an unanswered compare is unknown', () => {
    const quiet = liveSlot({ status: 'filled', paths: ['tenant.json'] }, { files, truncated: false }, null, null);
    expect(quiet).toMatchObject({ known: true, drifted: false, paths: [], missing: [] });
    expect(liveSlot({ status: 'gap', paths: ['scripts/checks.ts'] }, null, null, null)).toMatchObject({ known: false, drifted: false });
    expect(pathChanges(['scripts/check'], files)).toEqual([]);
  });

  it('SPEC-RA-001-R26 an implementation with no change since its pin marks no slot', () => {
    for (const d of docs) {
      for (const s of m.slots) expect(liveSlot(d.slots[s.id], { files: [], truncated: false }, null, null).drifted).toBe(false);
      expect(summarize(slots, d, 'full', new Map()).drifted).toBe(0);
    }
  });
});

describe('viewer: practice coverage', () => {
  const pin = new Map([['P02', 'good+bad'], ['P16', 'good-only'], ['P47', 'not-shown']]);

  it('SPEC-RA-001-R27 a filled slot citing a practice no longer shown at main is a conflict', () => {
    const head = new Map([['P02', 'partial'], ['P16', 'good-only']]);
    const live = liveSlot({ status: 'filled', paths: [], practices: ['P02', 'P16'] }, { files: [], truncated: false }, pin, head);
    expect(live.conflicts).toEqual(['P02']);
    expect(live.practices).toEqual([{ id: 'P02', pin: 'good+bad', main: 'partial' }]);
    expect(live.drifted).toBe(true);
  });

  it('SPEC-RA-001-R27 a partial or gap slot is never a conflict, and a removed practice counts as changed', () => {
    const head = new Map([['P02', 'partial']]);
    const live = liveSlot({ status: 'partial', paths: [], practices: ['P02', 'P47'] }, { files: [], truncated: false }, pin, head);
    expect(live.conflicts).toEqual([]);
    expect(live.practices).toEqual([{ id: 'P02', pin: 'good+bad', main: 'partial' }, { id: 'P47', pin: 'not-shown', main: undefined }]);
  });

  it('SPEC-RA-001-R27 without a practices file, practices are not compared', () => {
    const live = liveSlot({ status: 'filled', paths: [], practices: ['P02'] }, { files: [], truncated: false }, null, null);
    expect(live).toMatchObject({ practices: [], conflicts: [], drifted: false });
  });

  it("SPEC-RA-001-R27 FACTORY's practices file at the pin gives the coverage the checks read, and no conflict", () => {
    const refs = factoryRefs(ROOT, ctx().cacheDir);
    if (typeof refs === 'string') throw new Error(refs);
    const { repo, commit, practices_file: file = 'practices.yaml' } = factory.implementation;
    const dir = ensureCommit(ctx().cacheDir, repo, commit);
    const text = execFileSync('git', ['-C', dir, 'show', `${commit}:${file}`], { encoding: 'utf8' });
    const cov = coverageById(browserParser().load(text));
    expect(cov).toEqual(refs.coverage);
    const live = new Map(m.slots.map((s) => [s.id, liveSlot(factory.slots[s.id], { files: [], truncated: false }, cov, cov)]));
    expect([...live.values()].filter((l) => l.conflicts.length || l.practices.length)).toEqual([]);
    expect(coverageById(null).size).toBe(0);
    expect(coverageById({ practices: 'none' }).size).toBe(0);
  });
});

describe('viewer: YAML parser', () => {
  it('SPEC-RA-001-R28 the vendored parser matches the SHA-256 recorded in viewer/README.md', () => {
    const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, VENDORED))).digest('hex');
    const recorded = /\| File SHA-256 \| `([0-9a-f]{64})` \|/.exec(read('viewer/README.md'))?.[1];
    expect(digest).toBe(recorded);
    expect(fs.existsSync(path.join(VIEWER, 'vendor', 'js-yaml.LICENSE'))).toBe(true);
  });

  it('SPEC-RA-001-R28 the browser parser reads each file the viewer loads into the same data as the checks', () => {
    const js = browserParser();
    for (const rel of VIEWER_FILES) expect(js.load(read(rel)), rel).toEqual(parse(read(rel)));
  });
});
