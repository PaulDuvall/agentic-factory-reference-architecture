# Handoff to FACTORY and TENANT

Use this list to change FACTORY and TENANT so they line up with the architecture. This run made none of these changes. It read both repositories at their pins and pushed to neither.

| Pin | Repository | Commit |
|---|---|---|
| FACTORY | PaulDuvall/factory | `80df81396252cb65f92acc922827a9aea63b5a96` |
| TENANT | PaulDuvall/factory-tenant-export | `40fbd97fdd18c233cd74f8f1013909ed47dca255` |

## Asked for in `PROMPT.md`

| # | Repository | Change | Why |
|---|---|---|---|
| H1 | FACTORY | Add a README line that names the architecture version it conforms to, 0.1.0, and links to `conformance/factory.yaml` in this repository | A reader of FACTORY can then find its slot statuses without knowing this repository exists |
| H2 | FACTORY | Add a field to each `practices.yaml` entry naming the slot IDs it serves, and a check that fails when an entry names none or names an unknown ID | The mapping lives only here today. P10 and P29 map to no slot; see `OPEN-QUESTIONS.md` A5 |
| H3 | TENANT | Replace the README, which holds only `# factory-tenant-export`, with what the repository is, the factory release it pins, and a link to `conformance/factory-tenant-export.yaml` here | A customer reading the reference tenant learns nothing from it today |

## FACTORY's baseline gaps

21 of the 50 MUST slots are not filled at the pin. Each row is a candidate backlog item; the status and note come from `conformance/factory.yaml`.

| Slot | Status | What would fill it |
|---|---|---|
| `z2-agent-sandbox` | partial | Branch rules that stop a cloud session pushing to main |
| `z3-check-runner` | partial | Backlog `s3p`: run the checks of record from code the candidate cannot change |
| `z3-permission-diff` | gap | A check that compares proposed access policies with a baseline and fails on new access |
| `z3-dast` | gap | A test of a deployed endpoint from outside |
| `z3-scope` | partial | Backlog `x2r`: require every change to align with a signed task |
| `z3-dependency-stockroom` | partial | A vetted, pinned artifact repository in front of the public registry |
| `z4-check-attestations` | partial | Sign each check result against the artifact digest |
| `z4-receipt` | partial | Attest the model (deviation D05), and add signed check results and the factory release |
| `z4-signer-isolation` | partial | Decision 0002 Phase 3: a separate signer repository called by SHA |
| `z5-admission-verifier` | partial | Verify every required check from signed results, once `z4-check-attestations` is filled |
| `z5-release-approval-tiers` | partial | Risk-based routing, and a second approver for the class that needs two |
| `z6-redacted-telemetry` | gap | Redacted, read-only telemetry for the agent |
| `z6-sandboxed-diagnosis` | gap | Diagnosis of production failures inside the sandbox |
| `z6-findings-schema` | partial | Production findings returned through the schema issue triage already uses |
| `z6-automatic-rollback` | gap | Rollback on an error threshold, once there is a production service |
| `z7-security-account` | gap | A separate security account for detection and the factory pipeline |
| `z7-factory-pipeline` | partial | A factory pipeline, separate from the application pipeline, that the agent cannot write |
| `z7-drift-detection` | partial | A drift monitor that freezes deploys |
| `z7-break-glass` | partial | Break-glass access that expires on its own |
| `z7-approval-policy` | partial | Measure human involvement after code exists as a defect |
| `z7-factory-release` | partial | Name the factory release on the receipt, and have admission check it |

## Other findings from the run

| # | Repository | Finding | Suggested change |
|---|---|---|---|
| H4 | FACTORY | The receipt records `MODEL not recorded`. This repository's receipt schema rejects that value (SPEC-RA-001-R21) | Record the model from a source the agent cannot write, and mark its basis as attested |
| H5 | FACTORY | `tenant.json` names its protected paths as a file path, `specs/protected-paths.txt`, while `floors.json` lists them inline | Pick one form, so a tenant contract translates without reading a second file |
| H6 | TENANT | `deploy` is `none`, and 29 of 50 MUST slots are not filled. Many follow FACTORY's status through `via: factory` | Add a deploy target when FACTORY's producer and deploy reach tenants (decision 0011, items F to H) |
