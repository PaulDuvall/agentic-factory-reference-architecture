// Fetches the desired state (AFRA's main) and the actual state (each conformance file, and each implementation's
// main) from GitHub when the page loads, then draws it. Decisions live in model.js; this file only fetches and draws.
// Every value from GitHub reaches the page through textContent or an attribute, never as markup.
import { byZone, coverageById, headline, implementations, inProfile, liveSlot, statusOf, summarize, usedStatuses } from './model.js';

const AFRA = 'PaulDuvall/agentic-factory-reference-architecture';
const API = 'https://api.github.com';
const RAW = 'https://raw.githubusercontent.com';
const GH = 'https://github.com';
const LABEL = { filled: 'Filled', partial: 'Partial', gap: 'Gap', waived: 'Waived', tenant: 'Held by tenants', unrecorded: 'Not recorded' };

const ui = { impl: '', profile: 'baseline', driftOnly: false };
let data = null;
let rate = { remaining: null, reset: null, used: 0 };

/** Builds an element. Children that are strings become text nodes. */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}

const short = (sha) => String(sha ?? '').slice(0, 7);
const enc = (p) => String(p).split('/').map(encodeURIComponent).join('/');
const blob = (repo, sha, path) => `${GH}/${repo}/blob/${sha}/${enc(path)}`;
const link = (href, text) => h('a', { href, rel: 'noopener', target: '_blank' }, text);
const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '');

class FetchError extends Error {
  constructor(url, status, reset) {
    super(`${status} from ${url}`);
    this.status = status;
    this.reset = reset;
  }
}

async function get(url, kind) {
  const r = await fetch(url, kind === 'json' ? { headers: { Accept: 'application/vnd.github+json' } } : {});
  if (url.startsWith(API)) {
    rate.used += 1;
    const left = r.headers.get('x-ratelimit-remaining');
    const reset = r.headers.get('x-ratelimit-reset');
    if (left !== null) rate.remaining = Number(left);
    if (reset !== null) rate.reset = Number(reset);
  }
  if (!r.ok) throw new FetchError(url, r.status, rate.remaining === 0 ? rate.reset : null);
  return kind === 'json' ? r.json() : r.text();
}

const parse = (text) => globalThis.jsyaml.load(text);
const raw = (repo, sha, path) => get(`${RAW}/${repo}/${sha}/${enc(path)}`, 'text').then(parse);

/** The implementation's main since the pin: GitHub's compare answer, its head, and the practices file at both ends. */
async function loadLive(doc) {
  const { repo, commit, practices_file: practicesFile } = doc.implementation;
  const out = { doc, ahead: null, behind: null, head: null, headDate: null, baseDate: null, changes: null, pinCov: null, headCov: null, error: null };
  try {
    const cmp = await get(`${API}/repos/${repo}/compare/${commit}...HEAD`, 'json');
    const commits = Array.isArray(cmp.commits) ? cmp.commits : [];
    out.ahead = cmp.ahead_by;
    out.behind = cmp.behind_by;
    out.baseDate = cmp.base_commit?.commit?.committer?.date ?? null;
    if (cmp.total_commits === 0) out.head = commit;
    else if (commits.length >= cmp.total_commits) {
      out.head = commits.at(-1).sha;
      out.headDate = commits.at(-1).commit?.committer?.date ?? null;
    } else {
      const head = await get(`${API}/repos/${repo}/commits/HEAD`, 'json');
      out.head = head.sha;
      out.headDate = head.commit?.committer?.date ?? null;
    }
    const files = Array.isArray(cmp.files) ? cmp.files : [];
    out.changes = { files, truncated: files.length >= 300 };
  } catch (e) {
    out.error = e;
  }
  if (practicesFile && out.head) {
    const read = (sha) => raw(repo, sha, practicesFile).then(coverageById, () => null);
    [out.pinCov, out.headCov] = await Promise.all([read(commit), read(out.head)]);
  }
  return out;
}

async function load() {
  rate = { remaining: null, reset: null, used: 0 };
  const head = await get(`${API}/repos/${AFRA}/commits/main`, 'json');
  const sha = head.sha;
  const [zones, planes, profiles, slots, listing] = await Promise.all([
    raw(AFRA, sha, 'architecture/zones.yaml'),
    raw(AFRA, sha, 'architecture/planes.yaml'),
    raw(AFRA, sha, 'architecture/profiles.yaml'),
    raw(AFRA, sha, 'architecture/slots.yaml'),
    get(`${API}/repos/${AFRA}/contents/conformance?ref=${sha}`, 'json'),
  ]);
  const paths = listing.filter((f) => f.type === 'file' && /\.ya?ml$/.test(f.name)).map((f) => f.path);
  const order = (d) => (d.implementation.role === 'reference-implementation' ? 0 : 1);
  const docs = implementations(await Promise.all(paths.map((p) => raw(AFRA, sha, p))))
    .sort((a, b) => order(a) - order(b) || a.implementation.name.localeCompare(b.implementation.name));
  const impls = await Promise.all(docs.map(loadLive));
  return {
    afra: { sha, date: head.commit?.committer?.date ?? null },
    zones: zones.zones, planes: planes.planes, profiles: profiles.profiles, slots: slots.slots, impls,
    at: new Date(),
  };
}

function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.get('impl')) ui.impl = q.get('impl');
  if (q.get('profile')) ui.profile = q.get('profile');
  ui.driftOnly = q.get('changed') === '1';
}

function writeHash() {
  const q = new URLSearchParams({ impl: ui.impl, profile: ui.profile });
  if (ui.driftOnly) q.set('changed', '1');
  history.replaceState(null, '', `#${q}`);
}

function liveFor(impl) {
  return new Map(data.slots.map((s) => [s.id, liveSlot(impl.doc.slots[s.id], impl.changes, impl.pinCov, impl.headCov)]));
}

function seg(container, items, current, pick) {
  container.replaceChildren(...items.map((it) => h('button', {
    type: 'button', 'aria-pressed': String(it.id === current), onclick: () => pick(it.id),
  }, it.label)));
}

function render() {
  const impl = data.impls.find((i) => i.doc.implementation.name === ui.impl) ?? data.impls[0];
  ui.impl = impl.doc.implementation.name;
  const profile = data.profiles.find((p) => p.id === ui.profile) ?? data.profiles.find((p) => p.id === 'baseline') ?? data.profiles[0];
  ui.profile = profile.id;
  writeHash();
  const live = liveFor(impl);
  const sum = summarize(data.slots, impl.doc, profile.id, live);
  const used = new Set(usedStatuses(data.slots, impl.doc));
  for (const el of document.querySelectorAll('#legend [data-status]')) el.hidden = !used.has(el.dataset.status);
  const conflictsKnown = Boolean(impl.pinCov);
  document.querySelector('#legend [data-key="conflict"]').hidden = !conflictsKnown;
  const { repo, commit } = impl.doc.implementation;

  document.getElementById('headline').textContent = headline(ui.impl, profile.name, sum, impl.ahead);
  const sub = document.getElementById('sub');
  sub.replaceChildren(
    'Desired state: AFRA ', link(`${GH}/${AFRA}/commit/${data.afra.sha}`, short(data.afra.sha)), ` on main (${day(data.afra.date)}). `,
    `${profile.name} profile: ${profile.purpose ?? ''} `,
    `Recorded state: ${ui.impl}'s conformance file, pinned at `, link(`${GH}/${repo}/commit/${commit}`, short(commit)),
    impl.head && impl.head !== commit
      ? h('span', {}, `. ${repo} main is at `, link(`${GH}/${repo}/commit/${impl.head}`, short(impl.head)),
        impl.headDate ? ` (${day(impl.headDate)})` : '', ', ', link(`${GH}/${repo}/compare/${commit}...${impl.head}`, `${impl.ahead} commits ahead`), '.')
      : '.',
  );

  seg(document.getElementById('impls'), data.impls.map((i) => ({ id: i.doc.implementation.name, label: i.doc.implementation.name })), ui.impl, (id) => { ui.impl = id; render(); });
  seg(document.getElementById('profiles'), data.profiles.map((p) => ({
    id: p.id, label: `${p.name} ${data.slots.filter((s) => inProfile(s, p.id)).length}`,
  })), ui.profile, (id) => { ui.profile = id; render(); });
  document.getElementById('drift-only').checked = ui.driftOnly;

  const figs = [
    ['filled', 'Filled'], ['partial', 'Partial'], ['gap', 'Gap'], ['waived', 'Waived'], ['tenant', 'Held by tenants'], ['unrecorded', 'Not recorded'],
  ].filter(([k]) => !['waived', 'tenant', 'unrecorded'].includes(k) || sum.counts[k] > 0)
    .map(([k, label]) => h('div', { class: 'fig' }, h('b', {}, String(sum.counts[k])), h('span', {}, `${label} of ${sum.total}`)));
  figs.push(h('div', { class: `fig${sum.drifted ? ' hot' : ''}` }, h('b', {}, impl.changes ? String(sum.drifted) : '?'), h('span', {}, 'Changed at main')));
  if (conflictsKnown) figs.push(h('div', { class: `fig${sum.conflicts ? ' hot' : ''}` }, h('b', {}, String(sum.conflicts)), h('span', {}, 'Conflicts at main')));
  document.getElementById('figs').replaceChildren(...figs);

  const notes = [];
  if (impl.error) notes.push(errorText(impl.error, `GitHub did not answer for ${repo}, so changes at main are unknown.`));
  if (impl.changes?.truncated) notes.push('GitHub lists at most 300 changed files, so some changes at main may be missing.');
  if (impl.behind) notes.push(`The pin is not on ${repo} main's history: main is ${impl.behind} commits behind it.`);
  if (impl.doc.implementation.practices_file && impl.head && !impl.headCov) notes.push(`${impl.doc.implementation.practices_file} could not be read at main.`);
  const status = document.getElementById('status');
  status.hidden = notes.length === 0;
  status.className = 'note err';
  status.replaceChildren(...notes.map((n) => h('p', { style: 'margin:0 0 4px' }, n)));

  const zonesEl = document.getElementById('zones');
  zonesEl.replaceChildren(...byZone(data.slots, data.zones).map(({ zone, slots }) => {
    const z = data.zones.find((x) => x.id === zone);
    const shown = slots.filter((s) => !ui.driftOnly || live.get(s.id)?.drifted);
    const scoped = slots.filter((s) => inProfile(s, profile.id));
    const filled = scoped.filter((s) => statusOf(impl.doc.slots[s.id]) === 'filled').length;
    if (!shown.length) return null;
    return h('section', { class: 'zone', id: `zone-${zone}` },
      h('h2', {}, `${zone}. ${z.name}`),
      h('p', {}, `${filled} of ${scoped.length} ${profile.name.toLowerCase()} slots filled`),
      h('div', { class: 'tiles' }, ...shown.map((s) => tile(s, impl, live.get(s.id), profile.id))));
  }).filter(Boolean));
  if (!zonesEl.children.length) zonesEl.replaceChildren(h('p', { class: 'note' }, 'No slot changed at main since the pin.'));

  document.getElementById('sources').replaceChildren(
    h('p', {}, `Read live from GitHub at ${data.at.toLocaleTimeString()}. Desired state: `,
      link(`${GH}/${AFRA}/tree/${data.afra.sha}/architecture`, `architecture/ at ${short(data.afra.sha)}`),
      '. Recorded state: ', link(`${GH}/${AFRA}/tree/${data.afra.sha}/conformance`, 'conformance/'),
      `. Changes at main: GitHub's compare of each pin with the repository's main.`),
    h('p', {}, `This load used ${rate.used} of the 60 GitHub API requests an hour allowed without sign-in from one network`,
      rate.remaining !== null ? `; ${rate.remaining} remain.` : '.'),
    h('p', {}, 'A changed tag means a fresh look is due, not that the slot is wrong. The conformance file stays the record until it is re-pinned.'),
  );
}

function tile(slot, impl, live, profile) {
  const status = statusOf(impl.doc.slots[slot.id]);
  const out = !inProfile(slot, profile);
  const flag = live?.conflicts.length ? h('span', { class: 'flag bad' }, 'conflict')
    : live?.missing.length ? h('span', { class: 'flag bad' }, 'evidence gone')
      : live?.drifted ? h('span', { class: 'flag' }, 'changed') : null;
  return h('button', {
    type: 'button', class: `tile s-${status}${out ? ' out' : ''}`, 'data-slot': slot.id,
    'aria-label': `${slot.name}: ${LABEL[status]}${out ? ', outside the profile' : ''}${live?.drifted ? ', changed at main' : ''}`,
    onclick: () => detail(slot, impl, live),
  }, h('span', { class: 'n' }, slot.name), h('span', { class: 'm' }, `${slot.level} · ${slot.plane} · ${LABEL[status]}`), flag, h('span', { class: 'bar' }));
}

function detail(slot, impl, live) {
  const entry = impl.doc.slots[slot.id];
  const { repo, commit } = impl.doc.implementation;
  const zone = data.zones.find((z) => z.id === slot.zone);
  document.getElementById('detail-title').textContent = slot.name;
  const body = [
    h('dl', { class: 'kv' },
      h('dt', {}, 'Slot'), h('dd', {}, h('code', {}, slot.id), ' ', link(`${GH}/${AFRA}/blob/${data.afra.sha}/docs/zones/${zone.id}-${zone.key}.md#${slot.id}`, 'slot page')),
      h('dt', {}, 'Zone'), h('dd', {}, `${zone.id}. ${zone.name}`),
      h('dt', {}, 'Plane'), h('dd', {}, slot.plane),
      h('dt', {}, 'Level'), h('dd', {}, `${slot.level}, in ${slot.profiles.join(', ') || 'no profile'}`)),
    slot.purpose ? h('p', {}, slot.purpose) : null,
    h('h3', {}, 'Desired: invariants'),
    h('ul', {}, ...(slot.invariants ?? []).map((i) => h('li', {}, i))),
    h('h3', {}, `Recorded by ${impl.doc.implementation.name} at ${short(commit)}`),
  ];
  if (!entry) body.push(h('p', {}, 'The conformance file records no status for this slot.'));
  else {
    body.push(h('dl', { class: 'kv' },
      h('dt', {}, 'Status'), h('dd', {}, LABEL[statusOf(entry)], entry.via ? ` (via ${entry.via})` : ''),
      entry.tools?.length ? [h('dt', {}, 'Tools'), h('dd', {}, entry.tools.join(', '))] : null,
      entry.practices?.length ? [h('dt', {}, 'Practices'), h('dd', {}, entry.practices.join(', '))] : null,
      entry.proving_scenarios?.length ? [h('dt', {}, 'Scenarios'), h('dd', {}, entry.proving_scenarios.join(', '))] : null,
      entry.waiver ? [h('dt', {}, 'Waiver'), h('dd', {}, `${entry.waiver.owner}, until ${entry.waiver.expires}: ${entry.waiver.reason}`)] : null));
    if (entry.notes) body.push(h('p', {}, entry.notes));
    if (entry.paths?.length) {
      body.push(h('h3', {}, 'Evidence paths'), h('ul', {}, ...entry.paths.map((p) => {
        const changes = live?.paths.filter((c) => c.path === p) ?? [];
        const state = !live?.known ? 'unknown at main'
          : !changes.length ? 'unchanged at main'
            : changes.length === 1 && changes[0].file === p.replace(/\/+$/, '')
              ? (changes[0].to ? `moved to ${changes[0].to} at main` : `${changes[0].status} at main`)
              : `${changes.length} files under it changed at main`;
        return h('li', {}, link(blob(repo, commit, p), p), ' ', changes.length ? h('span', { class: 'tag' }, state) : h('span', { style: 'color:var(--muted)' }, state),
          changes.length && impl.head && !live.missing.includes(p) ? [' ', link(blob(repo, impl.head, p), 'view at main')] : null);
      })));
    }
  }
  if (live?.practices.length || live?.conflicts.length) {
    body.push(h('h3', {}, 'Practice coverage, pin to main'), h('ul', {}, ...(entry?.practices ?? []).map((id) => {
      const ch = live.practices.find((x) => x.id === id);
      const now = ch ? ch.main : impl.headCov?.get(id);
      const was = ch ? ch.pin : now;
      return h('li', {}, `${id}: ${was ?? 'absent'} to ${now ?? 'absent'}`, live.conflicts.includes(id) ? [' ', h('span', { class: 'tag' }, 'no longer shown, so not filled at main')] : null);
    })));
  }
  if (impl.head && impl.head !== commit && live?.drifted) {
    body.push(h('p', {}, link(`${GH}/${repo}/compare/${commit}...${impl.head}`, `Compare ${short(commit)} with main on GitHub`)));
  }
  document.getElementById('detail-body').replaceChildren(...body.filter(Boolean));
  const dlg = document.getElementById('detail');
  if (!dlg.open) dlg.showModal();
}

function errorText(e, fallback) {
  if (e instanceof FetchError && e.reset) {
    return `GitHub's limit of 60 requests an hour for this network is spent. It resets at ${new Date(e.reset * 1000).toLocaleTimeString()}.`;
  }
  if (e instanceof FetchError) return `${fallback} (${e.message})`;
  return `${fallback} (${e?.message ?? e})`;
}

async function start() {
  const status = document.getElementById('status');
  status.hidden = false;
  status.className = 'note';
  status.textContent = 'Fetching the slots, the profiles and each conformance file from GitHub.';
  try {
    if (!globalThis.jsyaml) throw new Error('the YAML parser did not load');
    data = await load();
  } catch (e) {
    document.getElementById('headline').textContent = 'GitHub did not answer';
    status.className = 'note err';
    status.textContent = errorText(e, 'The page could not read the architecture.');
    return;
  }
  document.getElementById('controls').hidden = false;
  document.getElementById('legend').hidden = false;
  render();
}

readHash();
addEventListener('hashchange', () => { readHash(); if (data) render(); });
document.getElementById('drift-only').addEventListener('change', (e) => { ui.driftOnly = e.target.checked; render(); });
document.getElementById('refresh').addEventListener('click', start);
document.getElementById('detail-close').addEventListener('click', () => document.getElementById('detail').close());
document.getElementById('detail').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
start();
