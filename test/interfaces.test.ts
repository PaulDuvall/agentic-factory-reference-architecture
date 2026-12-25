import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parse } from 'yaml';
import { ROOT, loadModel, factoryConformance } from '../scripts/lib.ts';
import { showAt } from './helpers.ts';

function validator(name: string) {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats.default(ajv);
  for (const f of fs.readdirSync(path.join(ROOT, 'schemas'))) ajv.addSchema(JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas', f), 'utf8')) as object);
  const v = ajv.getSchema(`https://github.com/PaulDuvall/agentic-factory-reference-architecture/schemas/${name}.schema.json`);
  if (!v) throw new Error(`no schema ${name}`);
  return v;
}

const C = '9f959a350e541d1aa52654e4ace7d7fdd4fa52a6';
const D = '722ac6715a0d0000000000000000000000000000000000000000000000000000';

function receipt(): Record<string, unknown> {
  return {
    intent: { requirements: [{ id: 'SPEC-014-R7', spec_digest: D, approving_commit: C, signature: { signer: 'approver', verified: true } }] },
    inputs: { commit: C, task: { id: 'TASK-T4', digest: D }, agent: { value: 'coding agent', basis: 'reported' }, model: { value: 'model-1', basis: 'attested' } },
    results: [{ name: 'sca', version: '1.0.0', result: 'pass', mode: 'blocking' }],
    approvals: [{ approver: 'approver', time: '2026-11-08T16:44:53Z', commit: C }],
    artifact: { name: 'dist/function.zip', digest: D },
    factory: { release: 'v0.1.0', commit: C },
    signer: { identity: 'https://github.com/example/signer/.github/workflows/sign.yml@refs/heads/main', issuer: 'https://token.actions.githubusercontent.com' },
  };
}

describe('receipt schema', () => {
  const v = validator('receipt');

  it('SPEC-RA-001-R21 accepts a receipt that carries every claim', () => {
    expect(v(receipt()), JSON.stringify(v.errors)).toBe(true);
  });

  it('SPEC-RA-001-R21 rejects a receipt that lacks intent, inputs, results, artifact digest, factory release or signer identity', () => {
    for (const key of ['intent', 'inputs', 'results', 'artifact', 'factory', 'signer']) {
      const r = receipt();
      delete r[key];
      expect(v(r), key).toBe(false);
    }
    const noDigest = receipt();
    delete (noDigest.artifact as Record<string, unknown>).digest;
    expect(v(noDigest)).toBe(false);
    const noRelease = receipt();
    delete (noRelease.factory as Record<string, unknown>).release;
    expect(v(noRelease)).toBe(false);
    const noIdentity = receipt();
    delete (noIdentity.signer as Record<string, unknown>).identity;
    expect(v(noIdentity)).toBe(false);
  });

  it('SPEC-RA-001-R21 rejects a receipt whose model is not recorded', () => {
    const r = receipt();
    (r.inputs as Record<string, unknown>).model = { value: 'not recorded', basis: 'reported' };
    expect(v(r)).toBe(false);
  });
});

type Manifest = {
  specs: { dir: string; id: string };
  trace: { adapter: string };
  edit_scope: string[];
  protected_paths: string;
  checks: Record<string, { run: string[]; format?: string }>;
  thresholds: Record<string, number>;
  build: { artifact: string } | 'none';
  deploy: ({ paths: string[] } & Record<string, unknown>) | 'none';
};
type Floors = { tenant_checks: string[]; thresholds: Record<string, number>; protected_paths: string[] };

/** Translates FACTORY's tenant.json and floors.json into the tenant contract, field by field. */
function translate(repo: string, sha: string, factory: { repo: string; commit: string }, manifest: Manifest, floors: Floors) {
  const protectedPaths = showAt(repo, sha, manifest.protected_paths).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const deploy = manifest.deploy === 'none'
    ? 'none'
    : (() => {
      const { paths, ...rest } = manifest.deploy;
      const [kind, target] = Object.entries(rest)[0] as [string, string];
      return { target: `${kind}:${target}`, paths };
    })();
  return {
    pin: { factory: factory.repo, commit: factory.commit },
    manifest: {
      spec_dir: manifest.specs.dir,
      requirement_id_pattern: manifest.specs.id,
      trace_adapter: manifest.trace.adapter,
      edit_scope: manifest.edit_scope,
      protected_paths: protectedPaths,
      checks: Object.fromEntries(Object.entries(manifest.checks).map(([k, c]) => [k, { command: c.run, ...(c.format ? { report_format: c.format } : {}) }])),
      thresholds: manifest.thresholds,
      build: manifest.build,
      deploy,
    },
    floors: { required_checks: floors.tenant_checks, minimum_thresholds: floors.thresholds, protected_paths: floors.protected_paths },
  };
}

describe('tenant contract schema', () => {
  const v = validator('tenant-contract');
  const model = loadModel(ROOT);
  const f = factoryConformance(model)!.implementation;
  const manifest = JSON.parse(showAt(f.repo, f.commit, 'tenant.json')) as Manifest;
  const floors = JSON.parse(showAt(f.repo, f.commit, 'floors.json')) as Floors;

  it("SPEC-RA-001-R22 accepts FACTORY's tenant.json and floors.json at its pin, translated field by field", () => {
    const contract = translate(f.repo, f.commit, { repo: f.repo, commit: f.commit }, manifest, floors);
    expect(v(contract), JSON.stringify(v.errors)).toBe(true);
  });

  it('SPEC-RA-001-R22 accepts the reference tenant, whose deploy is none', () => {
    const t = model.conformance.find((c) => c.implementation.role === 'reference-tenant')!.implementation;
    const tm = JSON.parse(showAt(t.repo, t.commit, 'tenant.json')) as Manifest;
    const contract = translate(t.repo, t.commit, t.factory_pin!, tm, floors);
    expect(contract.manifest.deploy).toBe('none');
    expect(v(contract), JSON.stringify(v.errors)).toBe(true);
  });

  it('SPEC-RA-001-R22 rejects a manifest without a build field when it deploys', () => {
    const contract = translate(f.repo, f.commit, { repo: f.repo, commit: f.commit }, manifest, floors) as { manifest: Record<string, unknown> };
    contract.manifest.deploy = { target: 'infra/sandbox', paths: ['src'] };
    delete contract.manifest.build;
    expect(v(contract)).toBe(false);
  });

  it('SPEC-RA-001-R22 rejects a manifest without a deploy field', () => {
    const contract = translate(f.repo, f.commit, { repo: f.repo, commit: f.commit }, manifest, floors) as { manifest: Record<string, unknown> };
    delete contract.manifest.deploy;
    expect(v(contract)).toBe(false);
  });
});

describe('conformance template', () => {
  it('SPEC-RA-001-R3 the template lists every slot with status gap', () => {
    const t = parse(fs.readFileSync(path.join(ROOT, 'conformance/TEMPLATE.yaml'), 'utf8')) as { slots: Record<string, { status: string }> };
    const ids = loadModel(ROOT).slots.map((s) => s.id);
    expect(Object.keys(t.slots).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(t.slots[id]!.status, id).toBe('gap');
  });
});
