# Handoff to FACTORY and TENANT

Use this list to change FACTORY and TENANT so they line up with the architecture. The unattended run made none of these changes. It read both repositories at their pins and pushed to neither.

On 2026-12-18, at Paul's request, a later session applied H1 and H2's data half to FACTORY, and filed the rest as FACTORY backlog items. FACTORY's `main` took them at `8a0bdce`, and its pipeline passed there. FACTORY's `docs/notes/afra-handoff.md` maps each gap to its item. Later that day Paul chose to revisit FACTORY's deviation D05, and FACTORY filed H4 as backlog item `factory-mdl` at `566d963`. Paul then asked for the TENANT items. TENANT's `main` took H3 at `74b86b2`. H6 needed no new item.

| Pin | Repository | Commit |
|---|---|---|
| FACTORY | PaulDuvall/factory | `80df81396252cb65f92acc922827a9aea63b5a96` |
| TENANT | PaulDuvall/factory-tenant-export | `40fbd97fdd18c233cd74f8f1013909ed47dca255` |

## Asked for in `PROMPT.md`

| # | Repository | Change | Why | Status |
|---|---|---|---|---|
| H1 | FACTORY | Add a README line that names the architecture version it conforms to, 0.1.0, and links to `conformance/factory.yaml` in this repository | A reader of FACTORY can then find its slot statuses without knowing this repository exists | Done in FACTORY `16032d1` |
| H2 | FACTORY | Add a field to each `practices.yaml` entry naming the slot IDs it serves, and a check that fails when an entry names none or names an unknown ID | The mapping lives only here today. P10 and P29 map to no slot; see `OPEN-QUESTIONS.md` A5 | Data done in FACTORY `5c9d68c`. The check is FACTORY backlog item `factory-sls`, since it changes a protected path |
| H3 | TENANT | Replace the README, which holds only `# factory-tenant-export`, with what the repository is, the factory release it pins, and a link to `conformance/factory-tenant-export.yaml` here | A customer reading the reference tenant learns nothing from it today | Done in TENANT `74b86b2` |

## FACTORY's baseline gaps

20 of the 49 MUST slots are not filled at the pin. Each row is a candidate backlog item; the status and note come from `conformance/factory.yaml`.

| Slot | Status | What would fill it | FACTORY backlog item |
|---|---|---|---|
| `z2-agent-sandbox` | partial | Branch rules that stop a cloud session pushing to main | `who-gets-the-keys-s3p` |
| `z3-check-runner` | partial | Backlog `s3p`: run the checks of record from code the candidate cannot change | `who-gets-the-keys-s3p` |
| `z3-permission-diff` | gap | A check that compares proposed access policies with a baseline and fails on new access | `factory-pmd` |
| `z3-scope` | partial | Backlog `x2r`: require every change to align with a signed task | `who-gets-the-keys-x2r` |
| `z3-dependency-stockroom` | partial | A vetted, pinned artifact repository in front of the public registry | `factory-dsr` |
| `z4-check-attestations` | partial | Sign each check result against the artifact digest | `who-gets-the-keys-e6r` |
| `z4-receipt` | partial | Attest the model (deviation D05), and add signed check results and the factory release | `who-gets-the-keys-e6r`, `factory-mdl` |
| `z4-signer-isolation` | partial | Decision 0002 Phase 3: a separate signer repository called by SHA | `factory-sgn` |
| `z5-deploy-admission` | partial | Verify every required check from signed results, once `z4-check-attestations` is filled | `who-gets-the-keys-e6r`, `who-gets-the-keys-g4e` |
| `z5-release-approval-tiers` | partial | Risk-based routing, and a second approver for the class that needs two | `who-gets-the-keys-g4e` |
| `z6-redacted-telemetry` | gap | Redacted, read-only telemetry for the agent | `factory-fld` |
| `z6-sandboxed-diagnosis` | gap | Diagnosis of production failures inside the sandbox | `factory-fld` |
| `z6-findings-schema` | partial | Production findings returned through the schema issue triage already uses | `factory-fld` |
| `z6-automatic-rollback` | gap | Rollback on an error threshold, once there is a production service | `factory-fld` |
| `z7-security-account` | gap | A separate security account for detection and the factory pipeline | `factory-sec` |
| `z7-factory-pipeline` | partial | A factory pipeline, separate from the application pipeline, that the agent cannot write | `factory-vrf` |
| `z7-drift-detection` | partial | A drift monitor that freezes deploys | `factory-dft` |
| `z7-break-glass` | partial | Break-glass access that expires on its own | `factory-bgx` |
| `z7-factory-change-approval` | partial | Measure human involvement after code exists as a defect | `who-gets-the-keys-m8d` |
| `z7-factory-release` | partial | Name the factory release on the receipt, and have admission check it | `factory-vrf`, `factory-rel` |

## Other findings from the run

| # | Repository | Finding | Suggested change | Status |
|---|---|---|---|---|
| H4 | FACTORY | The receipt records `MODEL not recorded`. This repository's receipt schema rejects that value (SPEC-RA-001-R21) | Record the model from a source the agent cannot write, and mark its basis as attested | Filed in FACTORY `566d963` as `factory-mdl`, after Paul chose to revisit D05 (`OPEN-QUESTIONS.md` C6). It covers producer commits. Commits from interactive sessions keep `not recorded`; see C7 |
| H5 | FACTORY | `tenant.json` names its protected paths as a file path, `specs/protected-paths.txt`, while `floors.json` lists them inline | Pick one form, so a tenant contract translates without reading a second file | Withdrawn on 2026-12-18 as a misread. `tenant.json` names the file that holds the protected-path list. `floors.json` sets the paths that list must cover |
| H6 | TENANT | `deploy` is `none`, and 28 of 49 MUST slots are not filled. Many follow FACTORY's status through `via: factory` | Add a deploy target when FACTORY's producer and deploy reach tenants (decision 0011, items F to H) | Already covered. FACTORY's `factory-mov` holds the tenant deploy in a batch Paul put on hold on 2026-12-15, and `factory-vrf` builds the deploy role that trusts a tenant. No new item filed |

## From the post "Testing for coding agents"

Paul asked on 2026-12-20 for the gaps this post exposed to be closed in the slots. Each row is a change FACTORY or TENANT needs to meet a new invariant. Later that day Paul asked for H8 in TENANT, whose `main` took R4 and R6 at `67635e7` and R5 at `4e38b14`, each after its candidate run passed. TENANT's conformance file now pins `4e38b14`. The pin table keeps the commits the unattended run read.

| # | Repository | Finding | Suggested change | Status |
|---|---|---|---|---|
| H7 | FACTORY | `z3-check-runner` now fails a check of record that passes only on a rerun at the same commit. `pipeline.yml` and `verify.yml` do not read the run attempt, so a rerun can turn a failed check green. TENANT inherits this through `verify.yml`, and drops from filled to partial | Fail a check of record whose pass follows a failed attempt at the same commit, or record that attempt on the receipt so admission refuses it | Open |
| H8 | FACTORY, TENANT | `z1-acceptance-criteria` now requires a criterion with a numeric or ordered boundary to state an example on each side of it. In `specs/SPEC-014-export-latency.md`, identical in both repositories, SPEC-014-R4 (more than 10,000 rows), SPEC-014-R5 (a non-empty `columns` array) and SPEC-014-R6 (within 500 ms) state none. SPEC-014-R7 reuses R4's boundary. Both repositories drop from filled to partial | By an approver's signed commit, add examples to SPEC-014-R4, such as 10,000 rows returning a CSV and 10,001 returning 413, to SPEC-014-R5, such as a `columns` array of `[]` getting 400 and one of `["a"]` getting a CSV, and to SPEC-014-R6, such as a serialization measured at 499 ms passing and one at 500 ms failing. Corrected on 2026-12-20: this row first said 500 ms passes and 501 ms fails, but TENANT's performance test fails at 500 ms. Paul chose to match the test, so R6 now reads "in less than 500 ms". Corrected again on 2026-12-20: this row first missed R5. Paul counted its non-empty rule as a boundary when TENANT was re-pinned (`OPEN-QUESTIONS.md` A16) | Done in TENANT: R4 and R6 at `67635e7`, R5 at `4e38b14`, where TENANT is filled again. Closed in FACTORY at `1525f86`, where batch `factory-mov` deleted `specs/SPEC-014-export-latency.md` with no edit (`OPEN-QUESTIONS.md` A17). AFRA's FACTORY entry is `tenant` since H9's re-pin |

## After FACTORY's batch `factory-mov`

FACTORY's `main` took batch `factory-mov` at `1525f86` on 2026-12-20, with Paul's signature. It moved the export app to TENANT. Use this row to re-pin `conformance/factory.yaml` past it.

| # | Repository | Finding | Suggested change | Status |
|---|---|---|---|---|
| H9 | FACTORY | `factory-mov` deleted the export app and every `pipeline.yml` job but `checks`. `conformance/factory.yaml` still pins `80df813`. Read at FACTORY `main` `d14493f`, eight of its entries would fail the paths or scenario checks. `z1-signed-spec-store` and `z1-acceptance-criteria` cite `specs/SPEC-014-export-latency.md`. `z3-acceptance-tests` and `z3-property-tests` cite deleted export tests. `z4-build-provenance`, `z4-check-attestations`, `z4-receipt` and `z5-deploy-admission` name scenario B10, which the batch removed | No new FACTORY change. Its backlog items `factory-vrf` and `tenant-deploy` already bring back the build, attest, receipt and deploy jobs, and B10. In AFRA, move the pin to `d14493f` or later and drop the deleted paths and B10. Then re-assess the slots that relied on the removed jobs or the mutation check: `z3-build`, `z3-mutation`, `z3-ratchet`, `z4-build-provenance`, `z4-check-attestations`, `z4-receipt`, `z4-signer-isolation`, `z5-deploy-admission` and `z5-deploy-identity` | Done in AFRA on 2026-12-25 at FACTORY `d14493f`. Three slots are `tenant`, six are `gap` and mutation is `partial` (`OPEN-QUESTIONS.md` A18 to A21) |
