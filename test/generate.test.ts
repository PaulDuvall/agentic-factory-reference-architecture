import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHECKS, content, generated, links, runChecks, longSentence } from '../scripts/checks.ts';
import { VIEWER_URL, generate, zoneFigures } from '../scripts/generate.ts';
import { ROOT, loadModel, implementations } from '../scripts/lib.ts';
import { copyRepo, ctx, editText, editYaml, writeGenerated, slotsOf, type SlotDoc } from './helpers.ts';

describe('generator', () => {
  it('SPEC-RA-001-R1 the generator writes docs/ and README.md from the source of record alone, the same way every time', () => {
    const a = generate(ROOT);
    const b = generate(ROOT);
    expect([...a.keys()]).toEqual([...b.keys()]);
    for (const [k, v] of a) expect(b.get(k), k).toBe(v);
    expect(a.has('README.md')).toBe(true);
    expect(a.has('docs/index.md')).toBe(true);
    for (const k of a.keys()) expect(k === 'README.md' || k.startsWith('docs/'), k).toBe(true);
  });

  it('SPEC-RA-001-R1 docs/ and README.md on disk match the generator', () => {
    expect(generated(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R1 a hand edit under docs/ fails the generated check', () => {
    const root = copyRepo();
    editText(root, 'docs/profiles.md', (t) => `${t}\nEdited by hand.\n`);
    expect(generated(ctx(root))).toBe('docs/profiles.md differs from the generator');
  });

  it('SPEC-RA-001-R1 a file under docs/ the generator did not write fails the generated check', () => {
    const root = copyRepo();
    editText(root, 'docs/extra.md', () => '# Extra\n');
    expect(generated(ctx(root))).toBe('docs/extra.md not written by the generator');
  });

  it('SPEC-RA-001-R1 a change to the source of record changes the output', () => {
    const root = copyRepo();
    editYaml<SlotDoc>(root, 'architecture/slots.yaml', (d) => { slotsOf(d)[0]!.name = 'Renamed spec store'; });
    expect(generate(root).get('docs/zones/1-engineering.md')).toContain('## Renamed spec store {#z1-signed-spec-store}');
  });
});

describe('coverage matrix', () => {
  it('SPEC-RA-001-R10 docs/coverage.md has one row per slot and one status column per implementation', () => {
    const model = loadModel(ROOT);
    const impls = implementations(model);
    const page = generate(ROOT).get('docs/coverage.md')!;
    const matrix = page.slice(page.indexOf('## Matrix'));
    const rows = matrix.split('\n').filter((l) => /^\| \d \| \[`z\d-/.test(l));
    expect(rows).toHaveLength(model.slots.length);
    for (const s of model.slots) {
      const row = rows.find((r) => r.includes(`[\`${s.id}\`]`));
      expect(row, s.id).toBeDefined();
      const cells = row!.split('|').slice(1, -1).map((c) => c.trim());
      expect(cells).toHaveLength(3 + impls.length);
      impls.forEach((c, i) => expect(cells[3 + i], `${s.id} ${c.file}`).toBe(c.slots[s.id]?.status ?? 'missing'));
    }
    expect(page).not.toContain('TEMPLATE');
  });
});

describe('narrative fragments', () => {
  it('SPEC-RA-001-R14 every zone, type and slot has a fragment', () => {
    expect(content(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R14 a missing slot fragment fails the content check', () => {
    const root = copyRepo();
    fs.rmSync(path.join(root, 'content/slots/z4-receipt.md'));
    expect(content(ctx(root))).toBe('content/slots/z4-receipt.md missing or empty');
  });

  it('SPEC-RA-001-R14 an empty zone fragment fails the content check', () => {
    const root = copyRepo();
    editText(root, 'content/zones/field-service.md', () => '\n');
    expect(content(ctx(root))).toBe('content/zones/field-service.md missing or empty');
  });
});

describe('links', () => {
  it('SPEC-RA-001-R15 every relative link and anchor in docs/ and README.md resolves', () => {
    expect(links(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R15 a link to a missing anchor fails the links check', () => {
    const root = copyRepo();
    editText(root, 'docs/index.md', (t) => `${t}\n[Nowhere](zones/1-engineering.md#no-such-slot)\n`);
    expect(links(ctx(root))).toBe('docs/index.md -> zones/1-engineering.md#no-such-slot');
  });

  it('SPEC-RA-001-R15 a link to a missing page fails the links check', () => {
    const root = copyRepo();
    editText(root, 'docs/coverage.md', (t) => `${t}\n[Gone](zones/9-nowhere.md)\n`);
    expect(links(ctx(root))).toBe('docs/coverage.md -> zones/9-nowhere.md');
  });
});

describe('writing rules', () => {
  it('SPEC-RA-001-R23 docs/ and content/ contain no em-dash', () => {
    for (const [p, text] of generate(ROOT)) expect(text.includes('\u2014'), p).toBe(false);
  });

  it('SPEC-RA-001-R23 an em-dash in a content fragment fails the content check', () => {
    const root = copyRepo();
    editText(root, 'content/profiles.md', (t) => `${t}\nStart small \u2014 then grow.\n`);
    expect(content(ctx(root))).toBe('content/profiles.md em-dash');
  });

  it('SPEC-RA-001-R23 an em-dash in the source of record fails the generated check', () => {
    const root = copyRepo();
    editYaml<SlotDoc>(root, 'architecture/slots.yaml', (d) => { slotsOf(d)[0]!.purpose = 'Holds specs \u2014 signed ones.'; });
    writeGenerated(root);
    expect(generated(ctx(root))).toBe('docs/zones/1-engineering.md em-dash');
  });

  it('SPEC-RA-001-R23 a content sentence of 30 words fails, and one of 29 passes', () => {
    const words = (n: number) => `${Array.from({ length: n }, (_, i) => `word${i}`).join(' ')}.`;
    expect(longSentence(words(29))).toBeUndefined();
    expect(longSentence(words(30))).toBeDefined();
    expect(longSentence(`| ${words(12)} | ${words(12)} |`)).toBeUndefined();
    expect(longSentence(`[${words(5)}](https://example.com/${'a/'.repeat(40)}) ${words(20)}`)).toBeUndefined();
    const root = copyRepo();
    editText(root, 'content/metrics.md', (t) => `${t}\n${words(31)}\n`);
    expect(content(ctx(root))).toMatch(/^content\/metrics\.md sentence of 30 words or more/);
  });
});

describe('check runner', () => {
  it('SPEC-RA-001-R13 the checks run in the specified order', () => {
    expect(CHECKS.map(([n]) => n)).toEqual(['schema', 'ids', 'cite', 'tools', 'invariants', 'conformance', 'paths', 'refs', 'tracer', 'content', 'generated', 'links', 'test']);
  });

  it('SPEC-RA-001-R13 the runner stops at the first failure and prints one line for it', () => {
    const root = copyRepo();
    editYaml<SlotDoc>(root, 'architecture/slots.yaml', (d) => {
      const s = slotsOf(d);
      s[0]!.invariants = ['No modal verb here.'];
      for (const x of s) if (x.zone === 6) x.profiles = x.profiles.filter((p) => p !== 'tracer');
    });
    const lines: string[] = [];
    const code = runChecks([], ctx(root), (l) => lines.push(l));
    expect(code).toBe(1);
    expect(lines).toEqual(['CHECK invariants FAILED: z1-signed-spec-store invariant 1']);
  });

  it('SPEC-RA-001-R13 one named check can run on its own', () => {
    const lines: string[] = [];
    expect(runChecks(['tracer'], ctx(), (l) => lines.push(l))).toBe(0);
    expect(lines).toEqual([]);
    expect(runChecks(['nope'], ctx(), (l) => lines.push(l))).toBe(2);
    expect(lines).toEqual(['CHECK nope FAILED: unknown check']);
  });

  it('SPEC-RA-001-R30 the zones diagram shows every zone with its slot count by level and by plane', () => {
    const model = loadModel(ROOT);
    const out = generate(ROOT);
    const svg = out.get('docs/assets/zones.svg') ?? '';
    expect(svg).toMatch(/^<svg [^>]*role="img"/);
    const desc = /<desc id="zones-desc">([^<]*)<\/desc>/.exec(svg)?.[1] ?? '';
    for (const z of model.zones) {
      const f = zoneFigures(model, z);
      expect(f.total).toBe(model.slots.filter((s) => s.zone === z.id).length);
      expect(f.must + f.should).toBe(f.total);
      expect(f.planes.reduce((a, [, n]) => a + n, 0)).toBe(f.total);
      const words = f.total === 1 ? '1 slot' : `${f.total} slots`;
      expect(desc).toContain(`${z.id} ${z.name}: ${words}, ${f.planes.map(([p, n]) => `${p} ${n}`).join(', ')}.`);
      expect(svg).toContain(`>ZONE ${z.id}<`);
      expect(svg).toContain(`${f.must} MUST, ${f.should} SHOULD</text>`);
    }
    expect(model.slots.length).toBe(model.zones.reduce((a, z) => a + zoneFigures(model, z).total, 0));
  });

  it('SPEC-RA-001-R30 the home page and the README show the diagram and link the live viewer', () => {
    const out = generate(ROOT);
    expect(out.get('docs/index.md')).toMatch(/!\[[^\]]+\]\(assets\/zones\.svg\)/);
    expect(out.get('README.md')).toMatch(/!\[[^\]]+\]\(docs\/assets\/zones\.svg\)/);
    for (const f of ['docs/index.md', 'README.md']) expect(out.get(f), f).toContain(`](${VIEWER_URL})`);
  });

  it('SPEC-RA-001-R30 the viewer links the diagram where CI publishes it', () => {
    expect(generate(ROOT).has('docs/assets/zones.svg')).toBe(true);
    const html = fs.readFileSync(path.join(ROOT, 'viewer', 'index.html'), 'utf8');
    expect(html).toContain(`href="${VIEWER_URL.replace(/viewer\/$/, 'assets/zones.svg')}"`);
  });
});
