import { describe, expect, it } from 'vitest';
import { conformance, factoryRefs, paths, refs } from '../scripts/checks.ts';
import { ROOT, loadModel, factoryConformance } from '../scripts/lib.ts';
import { copyRepo, ctx, editYaml } from './helpers.ts';

type Entry = { status: string; paths: string[]; proving_scenarios: string[]; practices?: string[]; notes: string; waiver?: Record<string, string> };
type Doc = { ra_version: string; implementation: { commit: string }; slots: Record<string, Entry> };

const FACTORY = 'conformance/factory.yaml';
const firstMust = () => loadModel(ROOT).slots.find((s) => s.level === 'MUST')!.id;

describe('conformance files', () => {
  it('SPEC-RA-001-R3 every MUST slot has a status in every conformance file', () => {
    expect(conformance(ctx())).toBeUndefined();
    const model = loadModel(ROOT);
    for (const c of model.conformance) {
      for (const s of model.slots.filter((x) => x.level === 'MUST')) expect(c.slots[s.id]?.status, `${c.file} ${s.id}`).toBeDefined();
    }
  });

  it('SPEC-RA-001-R3 a MUST slot with no status fails', () => {
    const root = copyRepo();
    const id = firstMust();
    editYaml<Doc>(root, FACTORY, (d) => { delete d.slots[id]; });
    expect(conformance(ctx(root))).toBe(`${FACTORY} has no status for ${id}`);
  });

  it('SPEC-RA-001-R3 a waiver needs an owner, a reason and an expiry that has not passed', () => {
    const id = firstMust();
    const incomplete = copyRepo();
    editYaml<Doc>(incomplete, FACTORY, (d) => { d.slots[id]!.status = 'waived'; d.slots[id]!.waiver = { owner: 'Owner', reason: 'Not yet built' }; });
    expect(conformance(ctx(incomplete))).toBe(`${FACTORY} ${id} waiver incomplete`);
    const expired = copyRepo();
    editYaml<Doc>(expired, FACTORY, (d) => { d.slots[id]!.status = 'waived'; d.slots[id]!.waiver = { owner: 'Owner', reason: 'Not yet built', expires: '2020-01-01' }; });
    expect(conformance(ctx(expired))).toBe(`${FACTORY} ${id} waiver expired 2020-01-01`);
    const current = copyRepo();
    editYaml<Doc>(current, FACTORY, (d) => { d.slots[id]!.status = 'waived'; d.slots[id]!.waiver = { owner: 'Owner', reason: 'Not yet built', expires: '2999-01-01' }; });
    expect(conformance(ctx(current))).toBeUndefined();
  });

  it('SPEC-RA-001-R31 a tenant status fits only a factory and a tenant-contract slot', () => {
    const model = loadModel(ROOT);
    const inContract = model.slots.find((s) => s.level === 'MUST' && s.types.includes('tenant-contract'))!.id;
    const outside = model.slots.find((s) => s.level === 'MUST' && !s.types.includes('tenant-contract'))!.id;
    const ok = copyRepo();
    editYaml<Doc>(ok, FACTORY, (d) => { d.slots[inContract]!.status = 'tenant'; });
    expect(conformance(ctx(ok))).toBeUndefined();
    const wrongSlot = copyRepo();
    editYaml<Doc>(wrongSlot, FACTORY, (d) => { d.slots[outside]!.status = 'tenant'; });
    expect(conformance(ctx(wrongSlot))).toBe(`${FACTORY} ${outside} tenant status outside the tenant contract`);
    const TENANT = 'conformance/factory-tenant-export.yaml';
    const inTenant = copyRepo();
    editYaml<Doc>(inTenant, TENANT, (d) => { d.slots[inContract]!.status = 'tenant'; });
    expect(conformance(ctx(inTenant))).toBe(`${TENANT} ${inContract} tenant status in a tenant`);
  });

  it('SPEC-RA-001-R4 the RA version must equal package.json', () => {
    const root = copyRepo();
    editYaml<Doc>(root, FACTORY, (d) => { d.ra_version = '9.9.9'; });
    expect(conformance(ctx(root))).toMatch(/ra_version 9\.9\.9 is not/);
    for (const c of loadModel(ROOT).conformance) expect(c.ra_version).toBe(loadModel(ROOT).version);
  });

  it('SPEC-RA-001-R4 the implementation commit must be a full 40-character SHA', () => {
    const root = copyRepo();
    editYaml<Doc>(root, FACTORY, (d) => { d.implementation.commit = '80df813'; });
    expect(conformance(ctx(root))).toBe(`${FACTORY} commit`);
  });
});

describe('paths at the pinned SHA', () => {
  it('SPEC-RA-001-R5 every conformance path and implementation citation exists at its SHA', () => {
    expect(paths(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R5 a conformance path missing at the SHA fails', () => {
    const root = copyRepo();
    const id = firstMust();
    editYaml<Doc>(root, FACTORY, (d) => { d.slots[id]!.paths = ['no/such/file.ts']; });
    expect(paths(ctx(root))).toBe(`${FACTORY} ${id} no/such/file.ts`);
  });

  it('SPEC-RA-001-R5 a FACTORY citation of a missing path fails', () => {
    const root = copyRepo();
    const sha = factoryConformance(loadModel(ROOT))!.implementation.commit;
    const bad = `PaulDuvall/factory/docs/no-such-page.md@${sha}`;
    editYaml<{ slots: { id: string; sources: string[] }[] }>(root, 'architecture/slots.yaml', (d) => { d.slots[0]!.sources.push(bad); });
    expect(paths(ctx(root))).toBe(`slot ${d0()}: ${bad}`);
  });
});

function d0(): string {
  return loadModel(ROOT).slots[0]!.id;
}

describe('FACTORY scenario and practice IDs', () => {
  it('SPEC-RA-001-R6 every scenario and practice ID exists in FACTORY at the pin', () => {
    expect(refs(ctx())).toBeUndefined();
  });

  it('SPEC-RA-001-R6 an unknown scenario ID in a conformance file fails', () => {
    const root = copyRepo();
    const id = firstMust();
    editYaml<Doc>(root, FACTORY, (d) => { d.slots[id]!.proving_scenarios = ['B999']; });
    expect(refs(ctx(root))).toBe(`${FACTORY} ${id} scenario B999`);
  });

  it('SPEC-RA-001-R6 an unknown practice ID in a slot fails', () => {
    const root = copyRepo();
    editYaml<{ slots: { id: string; practices: string[] }[] }>(root, 'architecture/slots.yaml', (d) => { d.slots[0]!.practices = ['P99']; });
    expect(refs(ctx(root))).toBe(`${d0()} practice P99`);
  });

  it('SPEC-RA-001-R17 a filled slot may not cite a practice FACTORY marks partial or not-shown', () => {
    const r = factoryRefs(ROOT, ctx().cacheDir);
    if (typeof r === 'string') throw new Error(r);
    const weak = [...r.coverage].find(([, c]) => c === 'partial' || c === 'not-shown');
    expect(weak).toBeDefined();
    const [practice, coverage] = weak!;
    const model = loadModel(ROOT);
    const id = model.slots.find((s) => factoryConformance(model)!.slots[s.id]?.status === 'filled')!.id;
    const root = copyRepo();
    editYaml<Doc>(root, FACTORY, (d) => { d.slots[id]!.practices = [practice]; });
    expect(refs(ctx(root))).toBe(`${FACTORY} ${id} is filled but ${practice} is ${coverage}`);
  });
});
