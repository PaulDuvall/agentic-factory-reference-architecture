// The checks (SPEC-RA-001-R13). Each returns undefined when it passes, or one failing identifier.
// `npm run checks` runs them in order and stops at the first failure; `npm run check:<name>` runs one.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {
  ROOT, REPO, loadModel, readText, readYaml, listFiles, allCitations, parseCitation, escapeRegExp, slugify,
  factoryConformance, type Model, type Slot,
} from './lib.ts';
import { generate, docsOnDisk } from './generate.ts';

export interface Context {
  root: string;
  /** Where clones of implementation repositories are kept. */
  cacheDir: string;
  /** Today's date as YYYY-MM-DD, for waiver expiry. */
  today: string;
  /** A git checkout of this repository, for citations of its own files. Defaults to root. */
  selfGitDir?: string;
}

export type Check = (ctx: Context) => string | undefined;

const SCHEMA_BASE = `https://github.com/${REPO}/schemas/`;

function ajvFor(root: string): Ajv2020 {
  const ajv = new Ajv2020({ allErrors: false, strict: false });
  addFormats.default(ajv);
  for (const f of listFiles(root, 'schemas', '.json')) ajv.addSchema(JSON.parse(readText(root, f)) as object);
  return ajv;
}

function validate(ajv: Ajv2020, schema: string, data: unknown, file: string): string | undefined {
  const v = ajv.getSchema(`${SCHEMA_BASE}${schema}.schema.json`);
  if (!v) return `${schema}.schema.json missing`;
  if (v(data)) return undefined;
  const e = v.errors?.[0];
  return `${file}${e?.instancePath ?? ''} ${e?.message ?? 'invalid'}`.trim();
}

const ARCH: [string, string][] = [
  ['architecture/zones.yaml', 'zones'],
  ['architecture/planes.yaml', 'planes'],
  ['architecture/types.yaml', 'types'],
  ['architecture/profiles.yaml', 'profiles'],
  ['architecture/principals.yaml', 'principals'],
  ['architecture/metrics.yaml', 'metrics'],
  ['architecture/slots.yaml', 'slots'],
];

/** R2, R11, R18, R19, R20: every file validates, and every reference between files resolves. */
export const schema: Check = ({ root }) => {
  const ajv = ajvFor(root);
  for (const [file, s] of ARCH) {
    const bad = validate(ajv, s, readYaml(root, file), file);
    if (bad) return bad;
  }
  for (const file of listFiles(root, 'conformance', '.yaml')) {
    const bad = validate(ajv, 'conformance', readYaml(root, file), file);
    if (bad) return bad;
  }
  for (const file of listFiles(root, 'crosswalks', '.yaml')) {
    const bad = validate(ajv, 'crosswalk', readYaml(root, file), file);
    if (bad) return bad;
  }
  const m = loadModel(root);
  const zones = new Set(m.zones.map((z) => z.id));
  const planes = new Set(m.planes.map((p) => p.id));
  const types = new Set(m.types.map((t) => t.id));
  const profiles = new Set(m.profiles.map((p) => p.id));
  const threats = new Set(m.zones.flatMap((z) => z.threats));
  const slotIds = new Set(m.slots.map((s) => s.id));
  for (const s of m.slots) {
    if (!zones.has(s.zone)) return `${s.id} zone ${s.zone}`;
    if (!s.id.startsWith(`z${s.zone}-`)) return `${s.id} prefix does not match zone ${s.zone}`;
    if (!planes.has(s.plane)) return `${s.id} plane ${s.plane}`;
    for (const t of s.types) if (!types.has(t)) return `${s.id} type ${t}`;
    for (const p of s.profiles) if (!profiles.has(p)) return `${s.id} profile ${p}`;
    for (const t of s.threats) if (!threats.has(t)) return `${s.id} threat ${t}`;
    const p = new Set(s.profiles);
    if (s.level === 'MUST' && !(p.has('baseline') && p.has('full'))) return `${s.id} MUST slot not in baseline and full`;
    if (s.level === 'SHOULD' && (p.has('baseline') || !p.has('full'))) return `${s.id} SHOULD slot must be in full only`;
    if (s.level === 'MAY' && (p.has('baseline') || p.has('full'))) return `${s.id} MAY slot in a profile`;
    if (p.has('tracer') && s.level !== 'MUST') return `${s.id} tracer slot is not MUST`;
    if (s.plane === 'policy' && !s.trust_boundary.never.some((n) => /^agent$/i.test(n.trim()))) return `${s.id} policy slot does not name the agent under never`;
  }
  for (const t of m.types) for (const z of t.main_zones) if (!zones.has(z)) return `type ${t.id} zone ${z}`;
  for (const p of m.principals) for (const id of p.slots) if (!slotIds.has(id)) return `principal ${p.id} slot ${id}`;
  for (const x of m.metrics) for (const id of x.slots) if (!slotIds.has(id)) return `metric ${x.id} slot ${id}`;
  for (const c of m.crosswalks) {
    for (const r of c.rows) {
      if (r.maps_to === 'no-equivalent') continue;
      for (const id of r.maps_to) if (!slotIds.has(id)) return `${c.file} row ${r.id} slot ${id}`;
    }
  }
  return undefined;
};

function semver(tag: string): [number, number, number] | undefined {
  const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
}

/** The latest release tag of the repository at root, or undefined when there is none. */
export function latestReleaseTag(root: string): string | undefined {
  let out = '';
  try {
    out = execFileSync('git', ['-C', root, 'tag', '--list', 'v*'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return undefined;
  }
  const tags = out.split('\n').map((t) => t.trim()).filter((t) => semver(t));
  tags.sort((a, b) => {
    const x = semver(a) as number[];
    const y = semver(b) as number[];
    return (x[0]! - y[0]!) || (x[1]! - y[1]!) || (x[2]! - y[2]!);
  });
  return tags.at(-1);
}

/** R9 and unique IDs: no duplicate slot or row ID, and no slot ID removed outside a major release. */
export const ids: Check = ({ root }) => {
  const m = loadModel(root);
  const seen = new Set<string>();
  for (const s of m.slots) {
    if (seen.has(s.id)) return `duplicate slot ${s.id}`;
    seen.add(s.id);
  }
  for (const c of m.crosswalks) {
    const rows = new Set<string>();
    for (const r of c.rows) {
      if (rows.has(r.id)) return `duplicate row ${c.id}/${r.id}`;
      rows.add(r.id);
    }
  }
  for (const list of [m.zones.map((z) => z.key), m.types.map((t) => t.id), m.principals.map((p) => p.id), m.metrics.map((x) => x.id)]) {
    const dup = list.find((v, i) => list.indexOf(v) !== i);
    if (dup) return `duplicate id ${dup}`;
  }
  const tag = latestReleaseTag(root);
  if (!tag) return undefined;
  const tagMajor = (semver(tag) as number[])[0] as number;
  const pkgMajor = Number(m.version.split('.')[0]);
  if (tagMajor === 0 || pkgMajor > tagMajor) return undefined;
  let old: { slots: { id: string }[] };
  try {
    old = parse(execFileSync('git', ['-C', root, 'show', `${tag}:architecture/slots.yaml`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as { slots: { id: string }[] };
  } catch {
    return undefined;
  }
  for (const s of old.slots) if (!seen.has(s.id)) return `${s.id} removed since ${tag}`;
  return undefined;
};

/** R2, R11, R16: every slot, zone, plane, type, profile, principal, metric and crosswalk row cites a source in the agreed form. */
export const cite: Check = ({ root }) => {
  const m = loadModel(root);
  const groups: [string, { sources: string[] }[], (x: never) => string][] = [
    ['zone', m.zones as never[], (x: { key: string }) => x.key],
    ['plane', m.planes as never[], (x: { id: string }) => x.id],
    ['type', m.types as never[], (x: { id: string }) => x.id],
    ['profile', m.profiles as never[], (x: { id: string }) => x.id],
    ['principal', m.principals as never[], (x: { id: string }) => x.id],
    ['metric', m.metrics as never[], (x: { id: string }) => x.id],
    ['slot', m.slots as never[], (x: { id: string }) => x.id],
  ];
  for (const [kind, items, name] of groups) {
    for (const it of items) if (!it.sources || it.sources.length === 0) return `${kind} ${name(it as never)} has no citation`;
  }
  for (const c of m.crosswalks) {
    for (const r of c.rows) if (!r.source) return `${c.id}/${r.id} has no citation`;
  }
  for (const { where, citation } of allCitations(m)) if (!parseCitation(citation)) return `${where}: ${citation}`;
  return undefined;
};

/** Prose fields of architecture/*.yaml that must not name a tool, with where each came from. */
export function proseFields(m: Model): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const add = (where: string, ...texts: (string | undefined)[]) => texts.forEach((t) => t && out.push({ where, text: t }));
  for (const s of m.slots) {
    add(`slot ${s.id}`, s.name, s.purpose, ...s.invariants, ...s.inputs, ...s.outputs, s.evidence,
      ...s.trust_boundary.may_change, ...s.trust_boundary.never, ...s.threats, s.on_ramp.start, s.on_ramp.target,
      Array.isArray(s.proving_scenarios) ? undefined : s.proving_scenarios.not_demonstrated);
  }
  for (const z of m.zones) add(`zone ${z.key}`, z.name, z.scope, ...z.key_controls, ...z.threats, z.analog);
  for (const p of m.planes) add(`plane ${p.id}`, p.name, p.holds);
  for (const t of m.types) add(`type ${t.id}`, t.name, t.covers);
  for (const p of m.profiles) add(`profile ${p.id}`, p.name, p.contains, p.purpose, ...(p.tracer_controls ?? []).map((c) => c.control));
  for (const p of m.principals) add(`principal ${p.id}`, p.name, ...p.can, ...p.cannot);
  for (const x of m.metrics) add(`metric ${x.id}`, x.name, x.definition);
  return out;
}

/** Every Markdown fragment under content/, recursively. */
export function contentFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    const full = path.join(root, dir);
    if (!fs.existsSync(full)) return;
    for (const e of fs.readdirSync(full, { withFileTypes: true })) {
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (p.endsWith('.md')) out.push(p);
    }
  };
  walk('content');
  return out.sort();
}

/** R7: a tool named in any slot's example_tools appears in no other prose field and no content fragment. */
export const tools: Check = ({ root }) => {
  const m = loadModel(root);
  const names = [...new Set(m.slots.flatMap((s) => s.example_tools))];
  const patterns = names.map((n) => ({ n, re: new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(n)}(?![A-Za-z0-9])`, 'i') }));
  const texts = [...proseFields(m), ...contentFiles(root).map((f) => ({ where: f, text: readText(root, f) }))];
  for (const { where, text } of texts) {
    for (const { n, re } of patterns) if (re.test(text)) return `${n} in ${where}`;
  }
  return undefined;
};

/** R8: every invariant says "shall". */
export const invariants: Check = ({ root }) => {
  for (const s of loadModel(root).slots) {
    const i = s.invariants.findIndex((x) => !/\bshall\b/.test(x));
    if (i >= 0) return `${s.id} invariant ${i + 1}`;
  }
  return undefined;
};

/** R3, R4, R31: every slot has a status in every conformance file, waivers are complete and unexpired, tenant statuses fit, and versions match. */
export const conformance: Check = ({ root, today }) => {
  const m = loadModel(root);
  for (const c of m.conformance) {
    if (c.ra_version !== m.version) return `${c.file} ra_version ${c.ra_version} is not ${m.version}`;
    if (!/^[0-9a-f]{40}$/.test(c.implementation.commit)) return `${c.file} commit`;
    for (const s of m.slots) {
      const e = c.slots[s.id];
      if (!e && (s.level === 'MUST' || c.template)) return `${c.file} has no status for ${s.id}`;
      if (!e) continue;
      if (e.status === 'waived') {
        if (!e.waiver?.owner || !e.waiver.reason || !e.waiver.expires) return `${c.file} ${s.id} waiver incomplete`;
        if (e.waiver.expires < today) return `${c.file} ${s.id} waiver expired ${e.waiver.expires}`;
      }
      if (e.status === 'tenant') {
        if (c.implementation.role === 'reference-tenant') return `${c.file} ${s.id} tenant status in a tenant`;
        if (!s.types.includes('tenant-contract')) return `${c.file} ${s.id} tenant status outside the tenant contract`;
      }
    }
    for (const id of Object.keys(c.slots)) if (!m.slots.some((s) => s.id === id)) return `${c.file} unknown slot ${id}`;
  }
  if (!m.conformance.some((c) => c.template)) return 'conformance/TEMPLATE.yaml missing';
  return undefined;
};

/** Makes sure a clone of repo holds commit sha, and returns the clone's directory. */
export function ensureCommit(cacheDir: string, repo: string, sha: string): string {
  const dir = path.join(cacheDir, repo.replace('/', '__'));
  const git = (...args: string[]) => execFileSync('git', ['-C', dir, ...args], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  if (!fs.existsSync(path.join(dir, '.git'))) {
    fs.mkdirSync(dir, { recursive: true });
    git('init', '--quiet');
    git('remote', 'add', 'origin', `https://github.com/${repo}.git`);
  }
  try {
    git('cat-file', '-e', `${sha}^{commit}`);
  } catch {
    git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', sha);
  }
  return dir;
}

/** The set of paths, files and directories, at a commit of a clone. */
export function treeAt(dir: string, sha: string): Set<string> {
  const files = execFileSync('git', ['-C', dir, 'ls-tree', '-r', '--name-only', sha], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').filter(Boolean);
  const set = new Set<string>();
  for (const f of files) {
    set.add(f);
    const parts = f.split('/');
    for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join('/'));
  }
  return set;
}

/** R5: every path in a conformance file, and every cited path in a repository with a conformance file or this one, exists at its SHA. */
export const paths: Check = ({ root, cacheDir, selfGitDir }) => {
  const m = loadModel(root);
  const trees = new Map<string, Set<string>>();
  const tree = (repo: string, sha: string): Set<string> | string => {
    const key = `${repo}@${sha}`;
    const hit = trees.get(key);
    if (hit) return hit;
    try {
      const dir = repo === REPO ? (selfGitDir ?? root) : ensureCommit(cacheDir, repo, sha);
      const t = treeAt(dir, sha);
      trees.set(key, t);
      return t;
    } catch {
      return `cannot read ${key}`;
    }
  };
  for (const c of m.conformance) {
    if (c.template) continue;
    const t = tree(c.implementation.repo, c.implementation.commit);
    if (typeof t === 'string') return t;
    for (const [id, e] of Object.entries(c.slots)) {
      for (const p of e.paths) if (!t.has(p.replace(/\/$/, ''))) return `${c.file} ${id} ${p}`;
    }
  }
  const checked = new Set([REPO, ...m.conformance.filter((c) => !c.template).map((c) => c.implementation.repo)]);
  for (const { where, citation } of allCitations(m)) {
    const p = parseCitation(citation);
    if (!p || p.kind !== 'repo' || !checked.has(p.repo)) continue;
    const t = tree(p.repo, p.sha);
    if (typeof t === 'string') return t;
    if (!t.has(p.path.replace(/\/$/, ''))) return `${where}: ${citation}`;
  }
  return undefined;
};

/** FACTORY's practices and scenarios at the commit conformance/factory.yaml pins. */
export function factoryRefs(root: string, cacheDir: string): { coverage: Map<string, string>; scenarios: Set<string> } | string {
  const m = loadModel(root);
  const f = factoryConformance(m);
  if (!f) return 'no reference implementation';
  const { repo, commit, practices_file = 'practices.yaml', scenarios_file = 'scenarios/scenarios.yaml' } = f.implementation;
  try {
    const dir = ensureCommit(cacheDir, repo, commit);
    const show = (p: string) => execFileSync('git', ['-C', dir, 'show', `${commit}:${p}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const prac = parse(show(practices_file)) as { practices: { id: string; coverage: string }[] };
    const scen = parse(show(scenarios_file)) as { scenarios?: { id: string }[] } | { id: string }[];
    const list = Array.isArray(scen) ? scen : (scen.scenarios ?? []);
    return { coverage: new Map(prac.practices.map((p) => [p.id, p.coverage])), scenarios: new Set(list.map((s) => s.id)) };
  } catch {
    return `cannot read ${repo}@${commit}`;
  }
}

/** R6, R17: scenario and practice IDs exist in FACTORY, and no filled slot cites a practice the implementation marks not-shown or partial. */
export const refs: Check = ({ root, cacheDir }) => {
  const m = loadModel(root);
  const r = factoryRefs(root, cacheDir);
  if (typeof r === 'string') return r;
  for (const s of m.slots) {
    if (Array.isArray(s.proving_scenarios)) for (const b of s.proving_scenarios) if (!r.scenarios.has(b)) return `${s.id} scenario ${b}`;
    for (const p of s.practices) if (!r.coverage.has(p)) return `${s.id} practice ${p}`;
  }
  for (const c of m.conformance) {
    for (const [id, e] of Object.entries(c.slots)) {
      for (const b of e.proving_scenarios) if (!r.scenarios.has(b)) return `${c.file} ${id} scenario ${b}`;
      for (const p of e.practices ?? []) if (!r.coverage.has(p)) return `${c.file} ${id} practice ${p}`;
    }
  }
  for (const c of m.conformance) {
    if (c.template || !c.implementation.practices_file) continue;
    let coverage = r.coverage;
    if (c.implementation.role !== 'reference-implementation') {
      try {
        const dir = ensureCommit(cacheDir, c.implementation.repo, c.implementation.commit);
        const prac = parse(execFileSync('git', ['-C', dir, 'show', `${c.implementation.commit}:${c.implementation.practices_file}`], { encoding: 'utf8' })) as { practices: { id: string; coverage: string }[] };
        coverage = new Map(prac.practices.map((p) => [p.id, p.coverage]));
      } catch {
        return `cannot read ${c.implementation.repo} ${c.implementation.practices_file}`;
      }
    }
    for (const s of m.slots) {
      const e = c.slots[s.id];
      if (!e || e.status !== 'filled') continue;
      for (const p of new Set([...s.practices, ...(e.practices ?? [])])) {
        const cov = coverage.get(p);
        if (cov === 'not-shown' || cov === 'partial') return `${c.file} ${s.id} is filled but ${p} is ${cov}`;
      }
    }
  }
  return undefined;
};

/** R12: the tracer profile has a slot in each of the seven zones, and in each zone its tracer controls name. */
export const tracer: Check = ({ root }) => {
  const m = loadModel(root);
  const zones = new Set(m.slots.filter((s) => s.profiles.includes('tracer')).map((s) => s.zone));
  for (const z of m.zones) if (!zones.has(z.id)) return `zone ${z.id} has no tracer slot`;
  const t = m.profiles.find((p) => p.id === 'tracer');
  for (const c of t?.tracer_controls ?? []) if (!zones.has(c.zone)) return `tracer control for zone ${c.zone} has no slot`;
  return undefined;
};

/** Strips code, links and markup so the sentence rule sees prose only. */
export function proseOf(markdown: string): string[] {
  const lines: string[] = [];
  let fence = false;
  for (const raw of markdown.split('\n')) {
    if (/^\s*```/.test(raw)) { fence = !fence; continue; }
    if (fence) continue;
    const line = raw
      .replace(/`[^`]*`/g, 'CODE')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, 'URL')
      .replace(/^\s*(#+|[-*]|\d+\.)\s+/, '');
    if (/^\s*\|/.test(line)) {
      if (/^\s*\|[\s|:-]+\|?\s*$/.test(line)) continue;
      lines.push(...line.split('|').map((c) => c.trim()).filter(Boolean));
    } else if (line.trim()) {
      lines.push(line.trim());
    }
  }
  return lines;
}

export function longSentence(markdown: string, max = 29): string | undefined {
  for (const block of proseOf(markdown)) {
    for (const sentence of block.split(/(?<=[.!?:;])\s+/)) {
      const words = sentence.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
      if (words.length > max) return sentence.slice(0, 60);
    }
  }
  return undefined;
}

/** R14, R23: every zone, type and slot has a narrative fragment, and fragments have no em-dash or sentence of 30 words or more. */
export const content: Check = ({ root }) => {
  const m = loadModel(root);
  const need = [
    ...m.zones.map((z) => `content/zones/${z.key}.md`),
    ...m.types.map((t) => `content/types/${t.id}.md`),
    ...m.slots.map((s) => `content/slots/${s.id}.md`),
  ];
  for (const f of need) {
    const full = path.join(root, f);
    if (!fs.existsSync(full) || !fs.readFileSync(full, 'utf8').trim()) return `${f} missing or empty`;
  }
  const known = new Set(need);
  for (const f of contentFiles(root)) {
    if (/^content\/(zones|types|slots)\//.test(f) && !known.has(f)) return `${f} has no matching zone, type or slot`;
    const text = readText(root, f);
    if (text.includes('\u2014')) return `${f} em-dash`;
    const long = longSentence(text);
    if (long) return `${f} sentence of 30 words or more: ${long}`;
  }
  return undefined;
};

/** R1, R23: docs/ and README.md are exactly what the generator writes, with no em-dash. */
export const generated: Check = ({ root }) => {
  const files = generate(root);
  for (const [p, want] of files) {
    const full = path.join(root, p);
    if (!fs.existsSync(full)) return `${p} missing`;
    if (fs.readFileSync(full, 'utf8') !== want) return `${p} differs from the generator`;
    if (want.includes('\u2014')) return `${p} em-dash`;
  }
  for (const p of docsOnDisk(root)) if (!files.has(p)) return `${p} not written by the generator`;
  return undefined;
};

/** Anchors a Markdown file offers: explicit {#id} attributes and slugs of other headings. */
export function anchorsOf(markdown: string): Set<string> {
  const out = new Set<string>();
  for (const line of markdown.split('\n')) {
    const h = /^#{1,6}\s+(.*)$/.exec(line);
    if (!h) continue;
    const text = h[1] as string;
    const explicit = /\{#([^}\s]+)\}\s*$/.exec(text);
    if (explicit) out.add(explicit[1] as string);
    else out.add(slugify(text));
  }
  for (const m of markdown.matchAll(/\{#([^}\s]+)\}/g)) out.add(m[1] as string);
  return out;
}

/** R15: relative links in docs/ resolve to generated files, links in README.md to repository files, and anchors to headings. */
export const links: Check = ({ root }) => {
  const files = [...docsOnDisk(root).filter((f) => f.endsWith('.md')), 'README.md'];
  const generatedSet = new Set(generate(root).keys());
  for (const f of files) {
    const text = readText(root, f);
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1] as string;
      if (/^(https?:|mailto:)/.test(target)) continue;
      const [file, anchor] = target.split('#') as [string, string | undefined];
      const resolved = file === '' ? f : path.posix.normalize(path.posix.join(path.posix.dirname(f), file));
      const inDocs = f.startsWith('docs/');
      if (inDocs && !generatedSet.has(resolved)) return `${f} -> ${target}`;
      if (!inDocs && !fs.existsSync(path.join(root, resolved))) return `${f} -> ${target}`;
      if (anchor && resolved.endsWith('.md') && !anchorsOf(readText(root, resolved)).has(anchor)) return `${f} -> ${target}`;
    }
  }
  return undefined;
};

/** Runs the Vitest suite. */
export const test: Check = ({ root }) => {
  const bin = path.join(root, 'node_modules', '.bin', 'vitest');
  const r = spawnSync(bin, ['run'], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, AFRA_IN_CHECKS: '1' } });
  return r.status === 0 ? undefined : 'vitest';
};

export const CHECKS: [string, Check][] = [
  ['schema', schema],
  ['ids', ids],
  ['cite', cite],
  ['tools', tools],
  ['invariants', invariants],
  ['conformance', conformance],
  ['paths', paths],
  ['refs', refs],
  ['tracer', tracer],
  ['content', content],
  ['generated', generated],
  ['links', links],
  ['test', test],
];

export function defaultContext(root: string = ROOT): Context {
  return {
    root,
    cacheDir: process.env.AFRA_REPO_CACHE ?? path.join(root, '.cache', 'repos'),
    today: new Date().toISOString().slice(0, 10),
  };
}

/** Runs the named checks, or all of them, in order; prints one line for the first failure and returns the exit code. */
export function runChecks(names: string[], ctx: Context = defaultContext(), write: (line: string) => void = (l) => process.stderr.write(`${l}\n`)): number {
  const chosen = names.length ? CHECKS.filter(([n]) => names.includes(n)) : CHECKS;
  if (names.length && chosen.length !== names.length) {
    write(`CHECK ${names.join(',')} FAILED: unknown check`);
    return 2;
  }
  for (const [name, fn] of chosen) {
    let bad: string | undefined;
    try {
      bad = fn(ctx);
    } catch (e) {
      bad = `error ${(e as Error).message.split('\n')[0]}`;
    }
    if (bad) {
      write(`CHECK ${name} FAILED: ${bad}`);
      return 1;
    }
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const code = runChecks(process.argv.slice(2));
  if (code === 0) process.stdout.write('checks passed\n');
  process.exit(code);
}
