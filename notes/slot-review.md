# Slot review

Phase 2 of `PROMPT.md`. Use this page to review every slot's zone, plane, level and profiles in one place before the IDs freeze at 1.0.0. The source of record is `architecture/slots.yaml`; this table was written from it on 2026-12-18 and is not regenerated.

Paul reviewed the IDs on 2026-12-18. Three were renamed to match their slot names: `z5-admission-verifier` became `z5-deploy-admission`, `z3-workflow-hardening` became `z3-pipeline-hardening`, and `z7-approval-policy` became `z7-factory-change-approval`. Per his answer to C1, `z3-dast` is now SHOULD.

## Counts

| Zone | MUST | SHOULD | Tracer |
|---|---|---|---|
| 1 Engineering | 8 | 1 | 2 |
| 2 Head of the line | 4 | 0 | 1 |
| 3 Stations | 19 | 8 | 2 |
| 4 Traceability | 4 | 2 | 1 |
| 5 Shipping dock | 3 | 1 | 1 |
| 6 Field service | 4 | 1 | 2 |
| 7 Plant security | 7 | 1 | 3 |
| Total | 49 | 14 | 12 |

## Changes from the seed list

| Change | Slot | Why |
|---|---|---|
| Moved from zone 2 to zone 3 | `z3-agent-hooks` | The spine post lists "AST hooks with agent fixes" among the Stations controls, and the Stations scope runs "from seconds in hooks to minutes in CI". Logged in `OPEN-QUESTIONS.md` |
| Merged into a station | `z3-destructive-change` | The seed list's irreversible-change approval. The checks post places the destructive change check in Stations, where it fails unless an approver signed the commit |
| Split | `z5-progressive-deploy`, `z6-automatic-rollback` | The tracer scope puts automatic rollback in zone 6 as a tracer control. Progressive deploy is named only by DPRA and the deck's not-shown row |
| Split | `z3-mutation`, `z3-ratchet` | The checks post describes the ratchet as its own check that runs before mutation testing |
| Split | `z3-dependency-allowlist`, `z3-dependency-stockroom` | FACTORY covers the allowlist fully and the stockroom partly (P18, P19) |
| Added | `z1-customer-confirmed-criteria` | Spine post, "Wrapping up"; FACTORY P47 |
| Added | `z1-tenant-manifest`, `z1-factory-pin`, `z3-floors`, `z7-factory-release` | Decision 0011 points 8 to 10; the tenant-contract type needs them |
| Added | `z3-build` | Spine post "Keep: ... build"; receipt post, artifact digest |
| Added | `z3-permission-diff`, `z3-test-integrity`, `z3-independent-tests`, `z3-agent-context-scan` | Checks post stations not in the seed list |
| Added | `z4-agent-bill-of-materials` | Receipt post, section 2; decision 0002 SKILL line |
| Added | `z7-control-tests` | Checks post, "Test the checks themselves" |
| Renamed | `z7-factory-change-approval` is "Factory change approval" | Spine zone 7 routes factory changes by risk; `z5-release-approval-tiers` covers release approvals |

No seed slot was dropped for want of a citation.

## Slots

| ID | Zone | Plane | Level | Profiles |
|---|---|---|---|---|
| `z1-signed-spec-store` | 1 | policy | MUST | tracer, baseline, full |
| `z1-acceptance-criteria` | 1 | policy | MUST | tracer, baseline, full |
| `z1-approver-hardware-key` | 1 | policy | MUST | baseline, full |
| `z1-customer-confirmed-criteria` | 1 | policy | SHOULD | full |
| `z1-task-card` | 1 | policy | MUST | baseline, full |
| `z1-untrusted-input-quarantine` | 1 | execution | MUST | baseline, full |
| `z1-input-provenance` | 1 | verification | MUST | baseline, full |
| `z1-tenant-manifest` | 1 | policy | MUST | baseline, full |
| `z1-factory-pin` | 1 | policy | MUST | baseline, full |
| `z2-agent-sandbox` | 2 | execution | MUST | baseline, full |
| `z2-egress-allowlist` | 2 | execution | MUST | baseline, full |
| `z2-credential-boundary` | 2 | admission | MUST | tracer, baseline, full |
| `z2-signed-task-producer` | 2 | execution | MUST | baseline, full |
| `z3-check-runner` | 3 | verification | MUST | baseline, full |
| `z3-agent-hooks` | 3 | execution | SHOULD | full |
| `z3-secrets` | 3 | verification | MUST | baseline, full |
| `z3-lint-typecheck` | 3 | verification | MUST | baseline, full |
| `z3-build` | 3 | verification | MUST | baseline, full |
| `z3-acceptance-tests` | 3 | verification | MUST | tracer, baseline, full |
| `z3-trace` | 3 | verification | MUST | tracer, baseline, full |
| `z3-sast` | 3 | verification | MUST | baseline, full |
| `z3-sca` | 3 | verification | MUST | baseline, full |
| `z3-iac` | 3 | verification | MUST | baseline, full |
| `z3-destructive-change` | 3 | verification | MUST | baseline, full |
| `z3-permission-diff` | 3 | verification | MUST | baseline, full |
| `z3-pipeline-hardening` | 3 | verification | MUST | baseline, full |
| `z3-dast` | 3 | verification | SHOULD | full |
| `z3-mutation` | 3 | verification | MUST | baseline, full |
| `z3-ratchet` | 3 | verification | MUST | baseline, full |
| `z3-property-tests` | 3 | verification | SHOULD | full |
| `z3-test-integrity` | 3 | verification | SHOULD | full |
| `z3-independent-tests` | 3 | verification | SHOULD | full |
| `z3-signature-verification` | 3 | verification | MUST | baseline, full |
| `z3-scope` | 3 | verification | MUST | baseline, full |
| `z3-dependency-allowlist` | 3 | verification | MUST | baseline, full |
| `z3-dependency-stockroom` | 3 | verification | MUST | baseline, full |
| `z3-independent-validator` | 3 | verification | SHOULD | full |
| `z3-agent-reviewer` | 3 | verification | SHOULD | full |
| `z3-agent-context-scan` | 3 | verification | SHOULD | full |
| `z3-floors` | 3 | policy | MUST | baseline, full |
| `z4-build-provenance` | 4 | verification | MUST | baseline, full |
| `z4-check-attestations` | 4 | verification | MUST | tracer, baseline, full |
| `z4-receipt` | 4 | verification | MUST | baseline, full |
| `z4-signer-isolation` | 4 | admission | MUST | baseline, full |
| `z4-transparency-log` | 4 | verification | SHOULD | full |
| `z4-agent-bill-of-materials` | 4 | verification | SHOULD | full |
| `z5-deploy-admission` | 5 | admission | MUST | tracer, baseline, full |
| `z5-deploy-identity` | 5 | admission | MUST | baseline, full |
| `z5-release-approval-tiers` | 5 | policy | MUST | baseline, full |
| `z5-progressive-deploy` | 5 | admission | SHOULD | full |
| `z6-redacted-telemetry` | 6 | execution | MUST | baseline, full |
| `z6-sandboxed-diagnosis` | 6 | execution | MUST | baseline, full |
| `z6-findings-schema` | 6 | policy | MUST | tracer, baseline, full |
| `z6-automatic-rollback` | 6 | admission | MUST | tracer, baseline, full |
| `z6-andon-circuit-breaker` | 6 | policy | SHOULD | full |
| `z7-security-account` | 7 | verification | MUST | tracer, baseline, full |
| `z7-factory-pipeline` | 7 | policy | MUST | tracer, baseline, full |
| `z7-drift-detection` | 7 | verification | MUST | tracer, baseline, full |
| `z7-break-glass` | 7 | admission | MUST | baseline, full |
| `z7-org-guardrails` | 7 | admission | MUST | baseline, full |
| `z7-factory-change-approval` | 7 | policy | MUST | baseline, full |
| `z7-factory-release` | 7 | policy | MUST | baseline, full |
| `z7-control-tests` | 7 | verification | SHOULD | full |
