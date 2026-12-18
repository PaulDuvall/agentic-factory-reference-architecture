# Run report

Use this report to see what the unattended run of `PROMPT.md` built, what it could not do, where FACTORY falls short of the baseline profile, and which questions wait on Paul. The run started and ended on 2026-12-18.

## Result

`npm run checks` exits 0 locally and in CI on `main`. CI run [50333560124](https://github.com/PaulDuvall/agentic-factory-reference-architecture/actions/runs/50333560124) passed its checks, site and PDF jobs at commit `9406b5d`. Each later commit runs the same workflow.

## What was built

| Item | Count or state | Where |
|---|---|---|
| Zones, planes, types, profiles | 7, 4, 3, 3 | `architecture/` |
| Slots | 63: 50 MUST, 13 SHOULD, 12 in the tracer profile, at least one tracer slot per zone | `architecture/slots.yaml`, reviewed in `notes/slot-review.md` |
| Principals and metrics | 8 principals, 9 source-named metrics | `architecture/principals.yaml`, `architecture/metrics.yaml` |
| Schemas | 13, JSON Schema 2020-12, including receipt claims and the tenant contract | `schemas/` |
| Conformance files | FACTORY, TENANT and a template that lists every slot as gap | `conformance/` |
| Crosswalks | DPRA 34 rows, CNCF Secure Software Factory 24 rows, SLSA v1.2 Build track 12 rows, Agent Baseline 106 rows | `crosswalks/` |
| Narrative fragments | 82: introduction, 7 zones, 3 types, 63 slots and 8 page intros | `content/` |
| Generated pages | 21 pages under `docs/`, plus `README.md` | `scripts/generate.ts` |
| Checks | 13, in the order `PROMPT.md` sets, stopping at the first failure | `scripts/checks.ts` |
| Tests | 65 Vitest tests covering SPEC-RA-001-R1 to R24 | `test/` |
| Site | MkDocs Material, built with `--strict` and anchor validation; a PDF build as DPRA offers | `mkdocs.yml`, `mkdocs-pdf.yml`, `site-requirements/` |
| CI | `permissions: {}`, every action pinned by full SHA, no cache | `.github/workflows/ci.yml` |

15 slots have no row in any crosswalk, such as the independent validator and break-glass access. Before the Agent Baseline mapping, 28 had none. That mapping alone covers 13 slots, including the sandbox, the credential boundary and the task card.

One mapped row shows a difference, not a gap. The Agent Baseline paper lets a prompt, message or ticket start a run. AFRA lets only a signed spec or task change start work.

## What failed or was worked around

| Item | What happened | What the run did |
|---|---|---|
| Agent Baseline | The proxy refused `agentbaseline.org`. The session's tool policy refused a scrape through another service | Read the paper from `agentbaseline/agentbaseline` at `d842a1b` and mapped it. `OPEN-QUESTIONS.md` R4 |
| DPRA and SLSA sites | The proxy refused `aws-samples.github.io` and `slsa.dev` | Read both from their source repositories, pinned by SHA. `OPEN-QUESTIONS.md` R3 |
| PDF strict mode | mkdocs-with-pdf 0.9.3 counts its own rewritten anchors as 35 errors | The PDF builds without strict mode. The HTML build stays strict. `OPEN-QUESTIONS.md` R5 |
| `PROMPT.md` | Not in the repository at the start | Committed from the opening message. `OPEN-QUESTIONS.md` R1 |
| Tags | `PROMPT.md` forbids creating them | None created. Paul tags releases |

No push to FACTORY or TENANT was made. No push was rejected.

## FACTORY against the baseline profile

At commit `80df813`, FACTORY fills 29 of the 50 MUST slots. 21 are not filled: 15 partial and 6 gap. Across all 63 slots it has 32 filled, 19 partial and 12 gap.

| Slot | Status | Note from `conformance/factory.yaml` |
|---|---|---|
| `z2-agent-sandbox` | partial | A cloud session can push to main until branch rules restrict it |
| `z3-check-runner` | partial | Until backlog `s3p` lands, checks run from the commit they judge |
| `z3-permission-diff` | gap | No policy analysis runs on access policy changes |
| `z3-dast` | gap | No deployed endpoint is tested |
| `z3-scope` | partial | Only commits with a Task trailer are judged, until backlog `x2r` lands |
| `z3-dependency-stockroom` | partial | Lockfile hashes pin every package; there is no private mirror |
| `z4-check-attestations` | partial | Check results come from the run log, and nothing signs them |
| `z4-receipt` | partial | Model not recorded; no signed check results, factory version or skill line |
| `z4-signer-isolation` | partial | The signer is in the repository it signs |
| `z5-admission-verifier` | partial | "Every required check passed" is not verified from signed evidence |
| `z5-release-approval-tiers` | partial | Risk-based routing is not shown; one approver |
| `z6-redacted-telemetry` | gap | No agent reads production telemetry |
| `z6-sandboxed-diagnosis` | gap | Not shown |
| `z6-findings-schema` | partial | Only issue triage uses the schema; no production findings flow back |
| `z6-automatic-rollback` | gap | No production service and no rollback |
| `z7-security-account` | gap | Single sandbox account |
| `z7-factory-pipeline` | partial | Pipeline changes need a signature, but there is no separate factory pipeline |
| `z7-drift-detection` | partial | Production drift is not shown, and nothing freezes deploys |
| `z7-break-glass` | partial | Access does not expire on its own |
| `z7-approval-policy` | partial | Human involvement is not measured as a defect |
| `z7-factory-release` | partial | The receipt does not name the release |

How the gaps line up with FACTORY's own `practices.yaml`:

| Direction | Result |
|---|---|
| Every practice FACTORY marks partial or not-shown sits on a slot that is not filled | Holds. The `refs` check enforces it (SPEC-RA-001-R17) |
| Practices marked partial or not-shown that no slot cites | P10 and P29 only. See `OPEN-QUESTIONS.md` A5 |
| Unfilled MUST slots that cite such a practice | 11 of 21 |
| Unfilled MUST slots whose practices FACTORY rates higher | 10 of 21. Their status rests on FACTORY's decisions, backlog items `s3p` and `x2r`, and run 114's receipt |

`notes/handoff.md` turns each row into a candidate change.

TENANT fills 21 of the 50 MUST slots. It has no deploy, and 22 of its slots follow FACTORY's status.

## Open questions

`OPEN-QUESTIONS.md` holds 26 rows, each with the choice made, the alternative and why. The ones that need Paul first:

| Row | Question |
|---|---|
| Q2 | Licence: no licence file was added |
| Q3 | Whether zone 7 detection needs a fifth plane |
| Q5 | Who owns the receipt schema |
| Q6 | Whether the shipping dock keeps its own tracer row |
| C1, C2 | DAST is MUST and progressive deploy is SHOULD, against DPRA's levels |

## Next steps for Paul

1. Answer the rows above in `OPEN-QUESTIONS.md`.
2. Apply `notes/handoff.md` to FACTORY and TENANT.
3. Tag `v0.1.0` once the answers land.
