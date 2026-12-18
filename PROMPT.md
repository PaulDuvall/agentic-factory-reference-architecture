# Prompt: build the Agentic Factory Reference Architecture

This file is committed as `PROMPT.md` in a bare-bones repository: `PROMPT.md`, a stub `README.md` and `.claude/settings.json`. A Claude Code cloud session follows it end to end. Replace the stub README when the generator produces the real one.

## Unattended run

Paul is not available during this run. Do not stop to ask him anything.

- When a decision is needed, take the option most consistent with the sources. Record it in `OPEN-QUESTIONS.md` with the choice made, the alternative, and why.
- Work on `main`. Commit and push to `origin main` after every task, so progress survives if the session ends.
- If a source cannot be fetched, record the URL and error in `OPEN-QUESTIONS.md` and continue with the rest.
- First, push a one-line `notes/run-report.md` ("Run started") to `origin main` to prove pushes work. If it fails, try one `claude/` branch. If that fails too, keep working and committing locally, and put the exact error in the first line of every message you write, so Paul sees it when he returns.
- The session's GitHub proxy may refuse git or API access to repositories not attached to the session, even public ones. If cloning FACTORY or TENANT fails, read each file you need from `https://raw.githubusercontent.com/<owner>/<repo>/<sha>/<path>`.
- Do not create or push tags. The cloud session's GitHub proxy rejects them. Paul tags releases.
- If a push that touches `.github/workflows/` is rejected, move the workflow to `notes/ci.yml.proposed`, record the error, and continue.
- Use Node 24 if it is installed. If not, install it from nodejs.org with a verified checksum, or use the installed LTS and record the choice.
- End by writing `notes/run-report.md`: what was built, what failed, FACTORY's gaps against the baseline profile, and the open questions. Push it last.

## Parameters

| Name | Value |
|---|---|
| RA_REPO | `PaulDuvall/agentic-factory-reference-architecture` |
| RA_NAME | Agentic Factory Reference Architecture (AFRA) |
| RA_VERSION | `0.1.0` |
| FACTORY | `PaulDuvall/factory` at `80df81396252cb65f92acc922827a9aea63b5a96` |
| TENANT | `PaulDuvall/factory-tenant-export` at `40fbd97fdd18c233cd74f8f1013909ed47dca255` |
| STACK | TypeScript on Node 24, Vitest, MkDocs Material for the site |

## Goal

Build a reference architecture (RA). It is a tool-agnostic definition of the component slots a secure agentic software factory needs, the invariants each slot must hold, and the evidence each slot emits. Any implementation fills the slots with its own tools. FACTORY is one complete filling. TENANT is one team using it. A customer's filling, made during an engagement, is another.

The RA is mostly documentation, but its source of record is structured data. Markdown pages are generated from YAML. Checks keep the YAML, the generated pages and the implementations' conformance files consistent.

## What this is not

- Not an implementation. Nothing here builds, signs or deploys an application.
- Not a vendor guide. Tool names appear only in `example_tools`.
- Not a change to FACTORY or TENANT. Read them at their pinned SHAs. Never push to them.

## Writing

You write everything: code, schemas, tables and the narrative. Narrative means the introduction, a page per architecture type, an overview per zone, and the rationale for each slot.

- Ground every factual claim in the sources below. Structured rows cite `owner/repo/path@sha` or a URL. Narrative links to the slot, decision or post it draws on.
- Keep the argument the sources make: the agent authors without authority, the pipeline holds the keys, and the receipt, not a reviewer, decides what ships. Do not add positions the sources do not take.
- Narrative lives in `content/` as Markdown fragments. The generator stitches them together with the tables. `docs/` stays fully generated.
- Write for an engineering, platform or security lead mapping their own tools onto the slots. Lead each page with what the reader can do with it.

## Sources of record (read-only)

| Source | Use it for |
|---|---|
| FACTORY `README.md` | Checks table, "Who holds which keys", approval tiers, repository map |
| FACTORY `docs/decisions/0011-factory-and-tenants.md` | Four planes, tenant contract, floors, check rules, release and pinning model |
| FACTORY `docs/decisions/0004-factory-model.md` | Spec-to-receipt model, task file, producer, receipt, deploy tiers |
| FACTORY `docs/decisions/0002-agent-receipt.md` | Receipt contents |
| FACTORY `docs/decisions/0010-approval-policy.md` | Approval tiers; loosening and tightening on evidence |
| FACTORY `practices.yaml`, `docs/practices.md` | Practice IDs, coverage, `enforced_by`, reasons for `not-shown` and `partial` |
| FACTORY `docs/factory-map.md` | Factory analog per control; where the picture is not literal |
| FACTORY `floors.json`, `tenant.json` | Floors and manifest fields |
| FACTORY `scenarios/scenarios.yaml` | Bad-change IDs and their failure lines |
| TENANT `tenant.json`, `.github/workflows/factory.yml`, `specs/` | What a tenant holds and how it calls the factory |
| https://www.paulmduvall.com/the-7-stages-of-securing-the-agentic-software-factory/ | The seven zones: names, scope, key controls, threats |
| https://www.paulmduvall.com/no-receipt-no-deploy/ | Receipt claims, the on-ramp, failure examples |
| https://www.paulmduvall.com/automated-checks-in-agentic-factories/ | Stations, ratchet |
| https://aws-samples.github.io/aws-deployment-pipeline-reference-architecture/ | Structure only. See "Structure to borrow" |

When two sources disagree, prefer the newer one. Record the conflict in `OPEN-QUESTIONS.md`. Do not resolve it.

## The model

### Layers

| Layer | Holds | Where |
|---|---|---|
| Reference architecture | Slots, invariants, evidence, interfaces | This repository |
| Reference implementation | One complete filling of the slots | FACTORY |
| Reference tenant | One team's use of that implementation | TENANT |
| Customer implementation | A team's own tools in the same slots | `conformance/TEMPLATE.yaml`, filled during an engagement |

Every implementation, the reference ones included, is described by a conformance file. The RA links to an implementation only through its conformance file.

### Two axes

Each slot sits at one zone and one plane.

- **Zone**: where in the flow. Use the seven zone names from the spine post verbatim: Engineering, Head of the line, Stations, Traceability, Shipping dock, Field service, Plant security.
- **Plane**: who owns and runs it. Use decision 0011's four: policy, execution, verification, admission. If a slot fits none (zone 7 detection may not), log it in `OPEN-QUESTIONS.md`. Do not invent a fifth plane.

### Architecture types

DPRA splits its content by pipeline type. Split this RA by architecture type:

| Type | Covers | Main zones |
|---|---|---|
| Delivery line | One tenant change from signed spec to production and back as new work | 1 to 6 |
| Factory line | Changes to the factory itself: check code, floors, receipt schema, releases, the pipeline for the pipeline | 7, plus the policy plane |
| Tenant contract | What a team holds and may tune: pin, manifest, specs, protected paths, thresholds above the floors | 1, 3 |

### Profiles

A profile is a named subset of slots. Each slot lists the profiles it belongs to.

| Profile | Contains | Purpose |
|---|---|---|
| tracer | One control per zone, below | The smallest factory one change can travel through end to end |
| baseline | Every `MUST` slot | A factory a team can run in production |
| full | Every `MUST` and `SHOULD` slot | The target state |

Seed the tracer profile from Paul's tracer-bullet scope (stated 2026-12-03). One change goes through every zone once, with one control per zone:

| Zone | Tracer control |
|---|---|
| Engineering | One human-signed spec with acceptance criteria |
| Head of the line | The agent runs with no production credentials |
| Stations | Automated behavioral acceptance tests traced to the spec's criteria |
| Traceability | One signed attestation that the tests passed on the exact build |
| Shipping dock | Deploy refuses an artifact without that attestation |
| Field service | Error rate triggers automatic rollback; the failure becomes a new acceptance criterion |
| Plant security | The agent cannot write the pipeline definition; a security account alerts on any change; a human reviews each alert |

Paul had not decided whether the shipping dock is separate from traceability in the tracer. Keep both rows and log the question.

### Slot schema

Each slot in `architecture/slots.yaml` has these fields:

| Field | Rule |
|---|---|
| `id` | Stable kebab-case, prefixed by zone, e.g. `z2-agent-sandbox`. Never reused or renamed outside a major release |
| `name` | Short noun phrase |
| `zone` | 1 to 7 |
| `plane` | policy, execution, verification or admission |
| `types` | One or more architecture types |
| `level` | `MUST`, `SHOULD` or `MAY`, per RFC 2119. DPRA marks required actions inline and unevenly; mark every slot |
| `profiles` | tracer, baseline, full |
| `purpose` | One sentence restating a cited source |
| `invariants` | At least one, EARS-style ("The <slot> shall …", "When …, the <slot> shall …"), each observable by a check or test |
| `inputs`, `outputs` | Artifacts in and out |
| `evidence` | What the slot contributes to the receipt, or `none` |
| `trust_boundary` | Who may change the slot's configuration, and who never may. The agent is always in "never" for policy-plane slots |
| `threats` | At least one, named as in the spine post's tables |
| `proving_scenarios` | FACTORY bad-change IDs that show the slot rejecting a change, or `not demonstrated` with a reason |
| `on_ramp` | Starting mode and target mode, e.g. recorded to blocking, or human-approved to evidence-approved |
| `practices` | FACTORY practice IDs |
| `example_tools` | Introduced as "include but are not limited to"; open source first; not endorsements |
| `sources` | At least one citation |

### Seed slot list

Confirm each candidate against the sources before writing it. Drop any you cannot cite and list it in `OPEN-QUESTIONS.md`. Add any slot the sources show that this list misses.

| Zone | Candidate slots |
|---|---|
| 1 Engineering | Signed spec store; acceptance-criteria format with requirement IDs; approver identity on a hardware key; task card scoping one delivery; untrusted-input intake and quarantine; input provenance |
| 2 Head of the line | Team-defined agent sandbox; egress allowlist; credential boundary with no standing keys; fast-feedback hooks; producer that starts the agent only from a signed task |
| 3 Stations | Check runner; secrets; SCA with expiring waivers; SAST; IaC; workflow hardening and pinning; lint and typecheck; tests; property tests; mutation with a ratchet; trace (spec, test, code, both directions); signature verification; scope; dependency allowlist and stockroom; independent validator (fail-only); agent reviewer (fail-only); DAST |
| 4 Traceability | Build provenance; per-check attestations; receipt as a signed predicate; transparency log; signer out of the agent's reach |
| 5 Shipping dock | Admission verifier that checks the receipt before anything runs; short-lived federated deploy identity; irreversible-change approval; release approval by risk tier; progressive deploy and rollback |
| 6 Field service | Redacted read-only telemetry; diagnosis inside the sandbox; findings returned through a schema to zone 1; andon and circuit breaker |
| 7 Plant security | Separate security account; factory pipeline; production, pipeline and spec drift detection; break-glass; organization guardrails; approval policy with an evidence log |

### Interfaces (`schemas/`)

| Schema | Holds |
|---|---|
| `slot.schema.json` | The slot fields above |
| `conformance.schema.json` | `ra_version`; implementation repo, commit SHA and release; per slot: status (`filled`, `partial`, `gap`, `waived`), tools, paths, proving scenarios, notes. A waiver needs an owner, a reason and an expiry |
| `receipt.schema.json` | Abstract claims only: intent (spec IDs and signature), inputs (commit, task, agent, model), results (per check: name, version, result), artifact digest, factory release, signer identity. Derive from decision 0002 and the receipt post |
| `tenant-contract.schema.json` | Decision 0011 point 8's manifest fields and point 9's floors, stated without tool names |

Record claims FACTORY does not produce yet (for example, the model version) as `partial` in its conformance file. Do not weaken the schema to fit it.

### Principals and metrics

- `architecture/principals.yaml`: agent, approver, deploy role, producer, untrusted-input reader, probe, break-glass, security monitor. For each, `can` and `cannot`. Generalize FACTORY's "Who holds which keys" table.
- `architecture/metrics.yaml`: only metrics a source names. Candidates: DPRA's four (lead time, deploy frequency, mean time between failure, mean time to recover); human involvement after code exists, counted as a defect (practice P36); escaped defects and approvals per tier (FACTORY `docs/factory-log.md`); the mutation floor.

## Structure to borrow from DPRA

| DPRA | This RA |
|---|---|
| Top-level section per pipeline type | Top-level section per architecture type |
| Stages containing actions | Zones containing slots |
| Inline bold "required" on some actions | `level` on every slot |
| Tools as "include but are not limited to" examples | `example_tools`, same disclaimer |
| Reference implementations under `examples/` in the same repository | Conformance files pointing to separate repositories pinned by SHA |
| Metrics list | `metrics.yaml` |
| MkDocs Material site, PDF version | Same |

## Crosswalks

`crosswalks/<name>.yaml` maps each external control or section to slot IDs, or to `no-equivalent`, with a citation. Fetch and read each source. Do not map from memory.

| Crosswalk | Source |
|---|---|
| `dpra.yaml` | AWS Deployment Pipeline Reference Architecture, application pipeline |
| `cncf-ssf.yaml` | CNCF TAG Security, "The Secure Software Factory: A Reference Architecture to Securing the Software Supply Chain" (May 2022) |
| `agent-baseline.yaml` | Agent Baseline, "The Secure Software Factory: A Reference Architecture", Version 1, agentbaseline.org/reference-architecture (October 2026) |
| `slsa.yaml` | SLSA build track, current version (verify it) |

The generated page "Relation to other reference architectures" opens with a short comparison of scope, then the table.

## Repository layout

| Path | Holds |
|---|---|
| `architecture/` | `zones.yaml`, `planes.yaml`, `types.yaml`, `profiles.yaml`, `slots.yaml`, `principals.yaml`, `metrics.yaml` |
| `schemas/` | JSON Schemas above |
| `conformance/` | `factory.yaml`, `factory-tenant-export.yaml`, `TEMPLATE.yaml` (every slot, tools blank) |
| `crosswalks/` | One file per external architecture |
| `content/` | Narrative Markdown fragments: introduction, type pages, zone overviews, slot rationale |
| `docs/` | Generated pages only; never edited by hand |
| `scripts/` | `generate.ts`, `checks.ts` (one function per check) |
| `specs/SPEC-RA-001.md` | EARS requirements for this repository |
| `test/` | Vitest tests, titled by requirement ID |
| `notes/` | `inventory.md`, `handoff.md` |
| `OPEN-QUESTIONS.md` | Everything you could not resolve from sources |
| `CLAUDE.md` | Conventions and the writing rules |
| `mkdocs.yml`, `.github/workflows/ci.yml` | Site and pipeline |

## Requirements to write in `specs/SPEC-RA-001.md`

Write each as an EARS row with an ID and a test. At minimum:

1. The repository shall treat `architecture/*.yaml` as the source of record, and `docs/` shall be generated from it.
2. Each slot shall carry every field in the slot schema, with at least one invariant, one threat and one citation.
3. When a slot's level is `MUST`, each conformance file shall give it a status, and a `waived` status shall name an owner, a reason and an unexpired date.
4. Each conformance file shall name an RA version and the implementation's full commit SHA.
5. Each path in a conformance file shall exist at that SHA.
6. Each proving scenario and practice ID shall exist in FACTORY at its pinned SHA.
7. A tool name shall appear only in `example_tools`.
8. Each invariant shall contain "shall".
9. When a slot ID is removed or renamed, the next release shall be a major version.
10. The site shall render a coverage matrix of slots against implementations.
11. Each crosswalk row shall map to slot IDs or `no-equivalent`, with a citation.
12. The tracer profile shall hold at least one slot in each zone.

## Checks

`npm run checks` runs these in order and stops at the first failure. Each failure prints one line: `CHECK <name> FAILED: <identifier>`.

| Check | Fails when |
|---|---|
| schema | Any YAML file fails its schema |
| ids | A slot ID is duplicated, or renamed or removed since the last release tag without a major version |
| cite | A slot, mapping or crosswalk row has no source |
| tools | A name from any `example_tools` list appears in another field |
| invariants | An invariant lacks "shall" |
| conformance | A `MUST` slot has no status, or a waiver has expired |
| paths | A conformance path does not exist at its pinned SHA (CI clones at the SHA) |
| refs | A scenario or practice ID does not exist in FACTORY at its pin |
| tracer | A zone has no tracer slot |
| content | A zone, type or slot has no narrative fragment in `content/` |
| generated | `docs/` differs from the generator's output |
| links | An internal link is broken |
| test | Any test fails |

## Work plan

Commit each task straight to `main`. No pull requests.

| Phase | Do | Then |
|---|---|---|
| 0 | Read every source. Write `notes/inventory.md`: zones, planes, practices, checks, scenarios, principals, floors, each with a citation | Continue |
| 1 | `specs/SPEC-RA-001.md`, `schemas/`, `CLAUDE.md` | Continue |
| 2 | `zones.yaml`, `planes.yaml`, `types.yaml`, `profiles.yaml`, `principals.yaml`, `slots.yaml` | Write `notes/slot-review.md`: one table of every slot (id, zone, plane, level, profiles) for Paul to review later. Continue. Slot IDs stay changeable while the version is 0.x and freeze at 1.0.0 |
| 3 | `conformance/factory.yaml`, `conformance/factory-tenant-export.yaml`, `conformance/TEMPLATE.yaml` | Continue |
| 4 | Crosswalks | Continue |
| 5 | Narrative in `content/`, generator, `mkdocs.yml`, checks, tests, CI | Continue |
| 6 | `OPEN-QUESTIONS.md`, `docs/verification.md`, `notes/handoff.md`, `notes/run-report.md` | Push, then stop |

## Done when

- `npm run checks` exits 0 locally and in CI on `main`.
- Every `MUST` slot has a status in `factory.yaml`, and its gaps match the practices FACTORY marks `not-shown` or `partial`.
- The site builds, and the coverage matrix renders.
- No row lacks a citation.
- Every zone, type and slot has its narrative in `content/`.
- The final report lists FACTORY's gaps against the baseline profile and the open questions.

## Conventions

- "Check" means automated. "Gate" means a human approval only.
- "Zone" means one of the seven. "Stage" means a pipeline stage only. "Station" means one automated check.
- Say "customer", never "client".
- Generated text uses no em-dashes, and sentences stay under 30 words.
- CI pins every action by full commit SHA, sets `permissions: {}` at the top, and uses no caches, as FACTORY's workflows do.
- Verify every tool version and URL against its registry or official docs. Record the source and date in `docs/verification.md`.
- Put changes FACTORY or TENANT need in `notes/handoff.md`. Examples: a line in FACTORY's README naming the RA version it implements, a check that every `practices.yaml` entry names a slot ID, and TENANT's empty README.

## Open questions to record, not resolve

- The repository name and short name.
- Licence. DPRA splits its docs licence from its sample-code licence. Choose for docs versus schemas and scripts.
- Whether zone 7 detection needs a fifth plane.
- Whether three architecture types are enough.
- Who owns the receipt schema. Decision 0011 point 4 makes it FACTORY policy. This RA defines abstract receipt claims. Which one does the other conform to?
- Whether the shipping dock is its own tracer control or folds into traceability.
