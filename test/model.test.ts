import { describe, expect, it } from 'vitest';
import { cite, ids, invariants, schema, tools, tracer, latestReleaseTag } from '../scripts/checks.ts';
import { ROOT, CITATION, loadModel } from '../scripts/lib.ts';
import { copyRepo, ctx, editText, editYaml, git, slotsOf, type SlotDoc } from './helpers.ts';

const SLOTS = 'architecture/slots.yaml';

function withSlot(edit: (s: ReturnType<typeof slotsOf>) => void): string {
  const root = copyRepo();
  editYaml<SlotDoc>(root, SLOTS, (d) => edit(slotsOf(d)));
  return root;
}

describe('slot fields and references', () => {
  it('SPEC-RA-001-R2 the source of record passes the schema check', () => {
    expect(schema(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R2 a slot missing a field fails the schema check', () => {
    const root = withSlot((s) => { delete s[0]!.evidence; });
    expect(schema(ctx(root))).toMatch(/slots\.yaml.*evidence/);
  });

  it('SPEC-RA-001-R2 a slot with no invariant, threat or citation fails the schema check', () => {
    for (const field of ['invariants', 'threats', 'sources'] as const) {
      const root = withSlot((s) => { s[1]![field] = []; });
      expect(schema(ctx(root)), field).toMatch(/slots\.yaml/);
    }
  });

  it('SPEC-RA-001-R18 a slot whose ID prefix does not match its zone fails', () => {
    const root = withSlot((s) => { s[0]!.zone = 2; });
    expect(schema(ctx(root))).toBe('z1-signed-spec-store prefix does not match zone 2');
  });

  it('SPEC-RA-001-R18 a slot naming an unknown plane, type, profile or threat fails', () => {
    expect(schema(ctx(withSlot((s) => { s[0]!.threats = ['Gremlins']; })))).toBe('z1-signed-spec-store threat Gremlins');
    expect(schema(ctx(withSlot((s) => { s[0]!.plane = 'control'; })))).toMatch(/plane|slots\.yaml/);
    expect(schema(ctx(withSlot((s) => { s[0]!.types = ['assembly-line']; })))).toMatch(/slots\.yaml/);
  });

  it('SPEC-RA-001-R18 a threat must come from a zone threat list, not only from another slot', () => {
    const model = loadModel(ROOT);
    const listed = new Set(model.zones.flatMap((z) => z.threats));
    for (const s of model.slots) for (const t of s.threats) expect(listed.has(t), `${s.id}: ${t}`).toBe(true);
  });

  it('SPEC-RA-001-R19 MUST slots are in baseline and full, SHOULD slots in full only, and tracer slots are MUST', () => {
    const model = loadModel(ROOT);
    for (const s of model.slots) {
      if (s.level === 'MUST') expect(s.profiles, s.id).toEqual(expect.arrayContaining(['baseline', 'full']));
      if (s.level === 'SHOULD') expect(s.profiles, s.id).toEqual(['full']);
      if (s.profiles.includes('tracer')) expect(s.level, s.id).toBe('MUST');
    }
    const should = model.slots.find((s) => s.level === 'SHOULD')!.id;
    const must = model.slots.find((s) => s.level === 'MUST' && !s.profiles.includes('tracer'))!.id;
    expect(schema(ctx(withSlot((s) => { s.find((x) => x.id === should)!.profiles = ['baseline', 'full']; })))).toBe(`${should} SHOULD slot must be in full only`);
    expect(schema(ctx(withSlot((s) => { s.find((x) => x.id === must)!.profiles = ['full']; })))).toBe(`${must} MUST slot not in baseline and full`);
    expect(schema(ctx(withSlot((s) => { s.find((x) => x.id === should)!.profiles = ['tracer', 'full']; })))).toBe(`${should} tracer slot is not MUST`);
  });

  it('SPEC-RA-001-R20 a policy-plane slot that does not name the agent under never fails', () => {
    const id = loadModel(ROOT).slots.find((s) => s.plane === 'policy')!.id;
    const root = withSlot((s) => {
      const slot = s.find((x) => x.id === id)!;
      slot.trust_boundary.never = slot.trust_boundary.never.filter((n) => !/^agent$/i.test(n));
      if (slot.trust_boundary.never.length === 0) slot.trust_boundary.never = ['Deploy role'];
    });
    expect(schema(ctx(root))).toBe(`${id} policy slot does not name the agent under never`);
  });

  it('SPEC-RA-001-R11 a crosswalk row mapping to an unknown slot fails', () => {
    const root = copyRepo();
    editYaml<{ rows: { maps_to: unknown }[] }>(root, 'crosswalks/dpra.yaml', (d) => { d.rows.find((r) => Array.isArray(r.maps_to))!.maps_to = ['z9-nowhere']; });
    expect(schema(ctx(root))).toMatch(/crosswalks\/dpra\.yaml|z9-nowhere/);
  });

  it('SPEC-RA-001-R11 a crosswalk row without a citation fails', () => {
    const root = copyRepo();
    editYaml<{ rows: { source?: string }[] }>(root, 'crosswalks/slsa.yaml', (d) => { delete d.rows[0]!.source; });
    expect(schema(ctx(root))).toMatch(/crosswalks\/slsa\.yaml/);
  });
});

describe('citations', () => {
  it('SPEC-RA-001-R16 every citation in the source of record has the agreed form', () => {
    expect(cite(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R16 the citation form accepts a pinned repository path or an https URL, and nothing else', () => {
    const sha = '80df81396252cb65f92acc922827a9aea63b5a96';
    expect(CITATION.test(`PaulDuvall/factory/README.md@${sha}`)).toBe(true);
    expect(CITATION.test(`PaulDuvall/factory/README.md@${sha}#checks`)).toBe(true);
    expect(CITATION.test('https://slsa.dev/spec/v1.2/')).toBe(true);
    expect(CITATION.test('PaulDuvall/factory/README.md@80df813')).toBe(false);
    expect(CITATION.test('PaulDuvall/factory/README.md@main')).toBe(false);
    expect(CITATION.test('http://example.com/')).toBe(false);
    expect(CITATION.test('the spine post')).toBe(false);
  });

  it('SPEC-RA-001-R16 a slot citing a short SHA fails the cite check', () => {
    const root = withSlot((s) => { s[0]!.sources = ['PaulDuvall/factory/README.md@80df813']; });
    expect(cite(ctx(root))).toBe('slot z1-signed-spec-store: PaulDuvall/factory/README.md@80df813');
  });
});

describe('tool names', () => {
  it('SPEC-RA-001-R7 no example tool appears in other prose or in content', () => {
    expect(tools(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R7 a tool name in a purpose fails the tools check', () => {
    const tool = loadModel(ROOT).slots.flatMap((s) => s.example_tools)[0]!;
    const root = withSlot((s) => { s[3]!.purpose = `${s[3]!.purpose} Use ${tool}.`; });
    expect(tools(ctx(root))).toMatch(new RegExp(`in slot ${slotsOfId(3)}$`));
  });

  it('SPEC-RA-001-R7 a tool name in a content fragment fails the tools check', () => {
    const tool = loadModel(ROOT).slots.flatMap((s) => s.example_tools).at(-1)!;
    const root = copyRepo();
    editText(root, 'content/zones/stations.md', (t) => `${t}\nTry ${tool.toLowerCase()}.\n`);
    expect(tools(ctx(root))).toBe(`${tool} in content/zones/stations.md`);
  });
});

function slotsOfId(i: number): string {
  return loadModel(ROOT).slots[i]!.id;
}

describe('invariants', () => {
  it('SPEC-RA-001-R8 every invariant says shall', () => {
    expect(invariants(ctx())).toBeUndefined();
    const root = withSlot((s) => { s[2]!.invariants = ['The approver signs every spec change.']; });
    expect(invariants(ctx(root))).toBe(`${slotsOfId(2)} invariant 1`);
  });
});

describe('tracer profile', () => {
  it('SPEC-RA-001-R12 the tracer profile has a slot in each of the seven zones', () => {
    expect(tracer(ctx())).toBeUndefined();
    const zones = new Set(loadModel(ROOT).slots.filter((s) => s.profiles.includes('tracer')).map((s) => s.zone));
    expect([...zones].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('SPEC-RA-001-R12 removing every tracer slot from a zone fails the tracer check', () => {
    const root = withSlot((s) => { for (const x of s) if (x.zone === 5) x.profiles = x.profiles.filter((p) => p !== 'tracer'); });
    expect(tracer(ctx(root))).toBe('zone 5 has no tracer slot');
  });
});

describe('slot IDs', () => {
  it('SPEC-RA-001-R9 the source of record has no duplicate IDs', () => {
    expect(ids(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R9 a slot removed since a 1.x release tag fails unless the major version rises', () => {
    const root = copyRepo();
    editText(root, 'package.json', (t) => t.replace(/"version": "[^"]+"/, '"version": "1.0.0"'));
    git(root, 'init', '--quiet');
    git(root, 'add', '-A');
    git(root, 'commit', '--quiet', '-m', 'release');
    git(root, 'tag', 'v1.0.0');
    expect(latestReleaseTag(root)).toBe('v1.0.0');
    editYaml<SlotDoc>(root, SLOTS, (d) => { d.slots = d.slots.filter((s) => s.id !== 'z7-control-tests'); });
    expect(ids(ctx(root))).toBe('z7-control-tests removed since v1.0.0');
    editText(root, 'package.json', (t) => t.replace('"version": "1.0.0"', '"version": "2.0.0"'));
    expect(ids(ctx(root))).toBeUndefined();
  });

  it('SPEC-RA-001-R9 a slot removed since a 0.x release tag passes', () => {
    const root = copyRepo();
    git(root, 'init', '--quiet');
    git(root, 'add', '-A');
    git(root, 'commit', '--quiet', '-m', 'release');
    git(root, 'tag', 'v0.1.0');
    editYaml<SlotDoc>(root, SLOTS, (d) => { d.slots = d.slots.filter((s) => s.id !== 'z7-control-tests'); });
    expect(ids(ctx(root))).toBeUndefined();
  });

  it('SPEC-RA-001-R9 a duplicate slot ID fails', () => {
    const root = withSlot((s) => { s.push({ ...s[0]! }); });
    expect(ids(ctx(root))).toBe('duplicate slot z1-signed-spec-store');
  });
});
