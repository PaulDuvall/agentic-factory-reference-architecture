// Shared loading and helpers for the generator, the checks and the tests.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const REPO = 'PaulDuvall/agentic-factory-reference-architecture';

export interface Zone {
  id: number;
  key: string;
  name: string;
  scope: string;
  key_controls: string[];
  threats: string[];
  analog: string;
  sources: string[];
}
export interface Plane { id: string; name: string; holds: string; sources: string[] }
export interface ArchType { id: string; name: string; covers: string; main_zones: number[]; main_planes?: string[]; sources: string[] }
export interface Profile {
  id: string;
  name: string;
  contains: string;
  purpose: string;
  tracer_controls?: { zone: number; control: string }[];
  sources: string[];
}
export interface Principal { id: string; name: string; can: string[]; cannot: string[]; slots: string[]; sources: string[] }
export interface Metric { id: string; name: string; definition: string; direction: string; slots: string[]; sources: string[] }
export interface Slot {
  id: string;
  name: string;
  zone: number;
  plane: string;
  types: string[];
  level: 'MUST' | 'SHOULD' | 'MAY';
  profiles: string[];
  purpose: string;
  invariants: string[];
  inputs: string[];
  outputs: string[];
  evidence: string;
  trust_boundary: { may_change: string[]; never: string[] };
  threats: string[];
  proving_scenarios: string[] | { not_demonstrated: string };
  on_ramp: { start: string; target: string };
  practices: string[];
  example_tools: string[];
  sources: string[];
}
export interface ConformanceEntry {
  status: 'filled' | 'partial' | 'gap' | 'waived' | 'tenant';
  via?: string;
  tools: string[];
  paths: string[];
  proving_scenarios: string[];
  practices?: string[];
  notes: string;
  waiver?: { owner: string; reason: string; expires: string };
}
export interface Conformance {
  file: string;
  ra_version: string;
  template?: boolean;
  implementation: {
    name: string;
    role: string;
    repo: string;
    commit: string;
    release: 'none' | { tag: string; commit: string; note?: string };
    factory_pin?: { repo: string; commit: string; release?: string };
    practices_file?: string;
    scenarios_file?: string;
    notes?: string;
  };
  slots: Record<string, ConformanceEntry>;
}
export interface CrosswalkRow {
  id: string;
  section?: string;
  control: string;
  level?: string;
  maps_to: 'no-equivalent' | string[];
  note?: string;
  source: string;
}
export interface Crosswalk {
  file: string;
  id: string;
  title: string;
  publisher: string;
  version: string;
  url: string;
  read_from: string[];
  read_on: string;
  status: 'read' | 'not-fetched';
  fetch_error?: string;
  scope: string;
  rows: CrosswalkRow[];
}
export interface Model {
  version: string;
  zones: Zone[];
  planes: Plane[];
  types: ArchType[];
  profiles: Profile[];
  principals: Principal[];
  metrics: Metric[];
  slots: Slot[];
  conformance: Conformance[];
  crosswalks: Crosswalk[];
}

export function readText(root: string, rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

export function readYaml<T>(root: string, rel: string): T {
  return parse(readText(root, rel)) as T;
}

export function listFiles(root: string, dir: string, ext: string): string[] {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((f) => f.endsWith(ext)).sort().map((f) => `${dir}/${f}`);
}

export function loadModel(root: string = ROOT): Model {
  const pkg = JSON.parse(readText(root, 'package.json')) as { version: string };
  const conformance = listFiles(root, 'conformance', '.yaml').map((file) => ({ file, ...readYaml<Omit<Conformance, 'file'>>(root, file) }));
  // The template sorts last, so real implementations lead every table.
  conformance.sort((a, b) => Number(Boolean(a.template)) - Number(Boolean(b.template)) || a.file.localeCompare(b.file));
  return {
    version: pkg.version,
    zones: readYaml<{ zones: Zone[] }>(root, 'architecture/zones.yaml').zones,
    planes: readYaml<{ planes: Plane[] }>(root, 'architecture/planes.yaml').planes,
    types: readYaml<{ types: ArchType[] }>(root, 'architecture/types.yaml').types,
    profiles: readYaml<{ profiles: Profile[] }>(root, 'architecture/profiles.yaml').profiles,
    principals: readYaml<{ principals: Principal[] }>(root, 'architecture/principals.yaml').principals,
    metrics: readYaml<{ metrics: Metric[] }>(root, 'architecture/metrics.yaml').metrics,
    slots: readYaml<{ slots: Slot[] }>(root, 'architecture/slots.yaml').slots,
    conformance,
    crosswalks: listFiles(root, 'crosswalks', '.yaml').map((file) => ({ file, ...readYaml<Omit<Crosswalk, 'file'>>(root, file) })),
  };
}

export const CITATION = /^(https:\/\/[^\s]+|[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[^\s@]+@[0-9a-f]{40}(#[^\s]+)?)$/;

export type Citation =
  | { kind: 'url'; url: string }
  | { kind: 'repo'; repo: string; path: string; sha: string; anchor: string | undefined };

export function parseCitation(c: string): Citation | undefined {
  if (!CITATION.test(c)) return undefined;
  if (c.startsWith('https://')) return { kind: 'url', url: c };
  const m = /^([^/]+\/[^/]+)\/([^@]+)@([0-9a-f]{40})(?:#(.+))?$/.exec(c);
  if (!m) return undefined;
  return { kind: 'repo', repo: m[1] as string, path: m[2] as string, sha: m[3] as string, anchor: m[4] };
}

export function citationUrl(c: string): string {
  const p = parseCitation(c);
  if (!p) return c;
  if (p.kind === 'url') return p.url;
  return `https://github.com/${p.repo}/blob/${p.sha}/${p.path}${p.anchor ? `#${p.anchor}` : ''}`;
}

export function citationLabel(c: string): string {
  const p = parseCitation(c);
  if (!p) return c;
  if (p.kind === 'url') {
    const u = new URL(p.url);
    return `${u.hostname}${u.pathname.replace(/\/$/, '')}${u.hash}`;
  }
  return `${p.repo}: ${p.path}${p.anchor ? `#${p.anchor}` : ''} @ ${p.sha.slice(0, 7)}`;
}

export function zoneFile(z: Zone): string {
  return `zones/${z.id}-${z.key}.md`;
}

export function factoryConformance(model: Model): Conformance | undefined {
  return model.conformance.find((c) => c.implementation.role === 'reference-implementation');
}

export function implementations(model: Model): Conformance[] {
  return model.conformance.filter((c) => !c.template);
}

/** Every citation in the source of record, with where it was found. */
export function allCitations(model: Model): { where: string; citation: string }[] {
  const out: { where: string; citation: string }[] = [];
  const add = (where: string, list: string[]) => list.forEach((citation) => out.push({ where, citation }));
  model.zones.forEach((z) => add(`zone ${z.id}`, z.sources));
  model.planes.forEach((p) => add(`plane ${p.id}`, p.sources));
  model.types.forEach((t) => add(`type ${t.id}`, t.sources));
  model.profiles.forEach((p) => add(`profile ${p.id}`, p.sources));
  model.principals.forEach((p) => add(`principal ${p.id}`, p.sources));
  model.metrics.forEach((m) => add(`metric ${m.id}`, m.sources));
  model.slots.forEach((s) => add(`slot ${s.id}`, s.sources));
  model.crosswalks.forEach((c) => {
    add(`crosswalk ${c.id}`, c.read_from);
    c.rows.forEach((r) => add(`crosswalk ${c.id} row ${r.id}`, [r.source]));
  });
  return out;
}

/** Slug used for headings without an explicit {#id}, as MkDocs' default toc does for plain ASCII text. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s]+/g, '-');
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
