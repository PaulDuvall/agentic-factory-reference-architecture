// @ts-check
// The viewer's model: pure functions, with no DOM and no network. app.js fetches the YAML and GitHub's answers,
// parses them and passes plain objects here. test/viewer.test.ts drives these functions with the repository's own files.

/**
 * @typedef {{ id: string, name: string, zone: number, plane: string, level: string, profiles: string[],
 *   purpose?: string, invariants?: string[], evidence?: string, practices?: string[] }} Slot
 * @typedef {{ status: string, via?: string, tools?: string[], paths?: string[], proving_scenarios?: string[],
 *   practices?: string[], notes?: string, waiver?: { owner?: string, reason?: string, expires?: string } }} Entry
 * @typedef {{ name: string, role?: string, repo: string, commit: string, practices_file?: string,
 *   factory_pin?: { repo: string, commit: string, release?: string } }} Implementation
 * @typedef {{ template?: boolean, implementation: Implementation, slots: Record<string, Entry> }} Conformance
 * @typedef {{ filename: string, status: string, previous_filename?: string }} ChangedFile
 * @typedef {{ path: string, file: string, status: string, to?: string }} PathChange
 * @typedef {{ id: string, pin: string | undefined, main: string | undefined }} PracticeChange
 * @typedef {{ known: boolean, paths: PathChange[], missing: string[], practices: PracticeChange[],
 *   conflicts: string[], drifted: boolean }} Live
 * @typedef {{ files: ChangedFile[], truncated: boolean } | null} Changes
 */

/** The statuses a conformance file records, plus the one the viewer shows when a file gives a slot none. */
export const STATUSES = /** @type {const} */ (['filled', 'partial', 'gap', 'waived', 'tenant', 'unrecorded']);

/** Practice coverage values that count as shown. Any other value keeps a slot that cites it from `filled` (R17). */
export const SHOWN = new Set(['good-only', 'good+bad']);

/** File statuses in GitHub's compare answer that leave the path absent at the head commit. */
const GONE = new Set(['removed']);

/**
 * WHETHER a slot belongs to a profile. Each slot lists its profiles (R19).
 * @param {Slot} slot
 * @param {string} profile
 */
export function inProfile(slot, profile) {
  return Array.isArray(slot.profiles) && slot.profiles.includes(profile);
}

/**
 * The conformance files that describe implementations: every file but the template.
 * @param {Conformance[]} docs
 */
export function implementations(docs) {
  return docs.filter((d) => d && d.template !== true && d.implementation && typeof d.implementation.name === 'string');
}

/**
 * Coverage by practice ID, from a practices file such as FACTORY's practices.yaml.
 * @param {unknown} doc
 * @returns {Map<string, string>}
 */
export function coverageById(doc) {
  /** @type {Map<string, string>} */
  const out = new Map();
  const list = doc && typeof doc === 'object' ? /** @type {{ practices?: unknown }} */ (doc).practices : undefined;
  if (!Array.isArray(list)) return out;
  for (const p of list) {
    if (p && typeof p === 'object' && typeof p.id === 'string') out.set(p.id, String(p.coverage));
  }
  return out;
}

/**
 * The changes between the pin and the head to each evidence path. A path names a file, or a directory when other
 * changed files sit under it.
 * @param {string[]} paths
 * @param {ChangedFile[]} files
 * @returns {PathChange[]}
 */
export function pathChanges(paths, files) {
  /** @type {PathChange[]} */
  const out = [];
  for (const raw of paths) {
    const p = raw.replace(/\/+$/, '');
    const under = `${p}/`;
    for (const f of files) {
      if (f.filename === p || f.filename.startsWith(under)) {
        out.push({ path: raw, file: f.filename, status: f.status });
      } else if (f.previous_filename && (f.previous_filename === p || f.previous_filename.startsWith(under))) {
        out.push({ path: raw, file: f.previous_filename, status: 'moved', to: f.filename });
      }
    }
  }
  return out;
}

/**
 * What changed at the implementation's head for one slot: evidence paths, and the coverage of the practices it cites.
 * A slot recorded `filled` is in conflict at the head WHEN a practice it cites is no longer shown there (R17).
 * @param {Entry | undefined} entry
 * @param {Changes} changes the head's changed files since the pin, or null when GitHub did not answer
 * @param {Map<string, string> | null} pinCoverage
 * @param {Map<string, string> | null} headCoverage
 * @returns {Live}
 */
export function liveSlot(entry, changes, pinCoverage, headCoverage) {
  /** @type {Live} */
  const live = { known: changes !== null, paths: [], missing: [], practices: [], conflicts: [], drifted: false };
  if (!entry) return live;
  if (changes) {
    live.paths = pathChanges(entry.paths ?? [], changes.files);
    live.missing = [...new Set(live.paths.filter((c) => GONE.has(c.status) || c.status === 'moved')
      .filter((c) => c.file === c.path.replace(/\/+$/, ''))
      .map((c) => c.path))];
  }
  if (pinCoverage && headCoverage) {
    for (const id of entry.practices ?? []) {
      const pin = pinCoverage.get(id);
      const main = headCoverage.get(id);
      if (pin !== main) live.practices.push({ id, pin, main });
      if (entry.status === 'filled' && !SHOWN.has(main ?? '')) live.conflicts.push(id);
    }
  }
  live.drifted = live.paths.length > 0 || live.practices.length > 0 || live.conflicts.length > 0;
  return live;
}

/**
 * The status the viewer shows for a slot: the recorded one, or `unrecorded` when the file gives none.
 * @param {Entry | undefined} entry
 * @returns {string}
 */
export function statusOf(entry) {
  return entry && STATUSES.includes(/** @type {never} */ (entry.status)) ? entry.status : 'unrecorded';
}

/**
 * The statuses the chosen implementation's tiles show, in STATUSES order, so the legend lists only those.
 * Tiles outside the chosen profile still show, so every slot counts.
 * @param {Slot[]} slots
 * @param {Conformance} doc
 * @returns {string[]}
 */
export function usedStatuses(slots, doc) {
  const seen = new Set(slots.map((s) => statusOf(doc.slots[s.id])));
  return STATUSES.filter((s) => seen.has(s));
}

/**
 * Counts for one implementation and one profile: each status, and how many of those slots drifted at the head.
 * @param {Slot[]} slots
 * @param {Conformance} doc
 * @param {string} profile
 * @param {Map<string, Live>} [live]
 */
export function summarize(slots, doc, profile, live) {
  /** @type {Record<string, number>} */
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  let total = 0;
  let drifted = 0;
  let conflicts = 0;
  for (const slot of slots) {
    if (!inProfile(slot, profile)) continue;
    total += 1;
    const status = statusOf(doc.slots[slot.id]);
    counts[status] = (counts[status] ?? 0) + 1;
    const l = live?.get(slot.id);
    if (l?.drifted) drifted += 1;
    if (l && l.conflicts.length) conflicts += 1;
  }
  return { total, counts, drifted, conflicts };
}

/**
 * One sentence that states the finding for the chosen implementation and profile.
 * @param {string} name
 * @param {string} profileName
 * @param {{ total: number, counts: Record<string, number>, drifted: number }} sum
 * @param {number | null} ahead commits on the head since the pin, or null when GitHub did not answer
 */
export function headline(name, profileName, sum, ahead) {
  const filled = sum.counts.filled ?? 0;
  const base = `${name} fills ${filled} of ${sum.total} ${profileName.toLowerCase()} slots at its pin`;
  if (ahead === null) return `${base}.`;
  if (ahead === 0) return `${base}, and its main has not moved since.`;
  const commits = ahead === 1 ? '1 commit' : `${ahead} commits`;
  if (sum.drifted === 0) return `${base}. Its main is ${commits} ahead, with no change to these slots' evidence.`;
  const slotsWord = sum.drifted === 1 ? '1 of these slots has' : `${sum.drifted} of these slots have`;
  return `${base}. Its main is ${commits} ahead, and ${slotsWord} changed evidence since.`;
}

/**
 * Slots grouped by zone, in zone order, each zone's slots in file order.
 * @param {Slot[]} slots
 * @param {{ id: number }[]} zones
 * @returns {{ zone: number, slots: Slot[] }[]}
 */
export function byZone(slots, zones) {
  return zones.map((z) => ({ zone: z.id, slots: slots.filter((s) => s.zone === z.id) }));
}
