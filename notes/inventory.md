# Source inventory

Phase 0 of `PROMPT.md`. Everything below was read on 2026-12-18 from the pinned sources. Use it to check a slot, a principal or a floor against where it came from.

## Pins and short forms

| Short form | Means |
|---|---|
| `F:` | `PaulDuvall/factory/<path>@80df81396252cb65f92acc922827a9aea63b5a96` |
| `T:` | `PaulDuvall/factory-tenant-export/<path>@40fbd97fdd18c233cd74f8f1013909ed47dca255` |
| Spine post | https://www.paulmduvall.com/the-7-stages-of-securing-the-agentic-software-factory/ (title on the page: "The 7 Zones of Securing the Agentic Software Factory", 20 Nov 2026) |
| Receipt post | https://www.paulmduvall.com/no-receipt-no-deploy/ (24 Nov 2026) |
| Checks post | https://www.paulmduvall.com/automated-checks-in-agentic-factories/ (11 Dec 2026) |
| DPRA | `aws-samples/aws-deployment-pipeline-reference-architecture/docs/application-pipeline/index.md@eade93a043c39302d2fbb17b9a36acc0045fc761`, the source of the site at https://aws-samples.github.io/aws-deployment-pipeline-reference-architecture/ |

Both FACTORY and TENANT cloned over git at their pins. FACTORY's pin is after its release v0.1.0 (`51ae9db44a03a8fde8e051293d5f21c7560857ca`, `F:docs/releases/v0.1.0.md`). TENANT calls `verify.yml` at that release (`T:.github/workflows/factory.yml`).

## Zones

From the spine post. Names are verbatim.

| # | Zone | Scope | Key controls | Threats it counters |
|---|---|---|---|---|
| 1 | Engineering | Where work comes from; turning intent into a spec with unambiguous acceptance criteria; everything that enters before it can drive work | Engineer owns intent capture. Human signs the spec. Criteria in markdown, traced to tests. Agent proposes spec changes but cannot loosen guardrails. Untrusted text never starts work. Suspect input quarantined. Inputs carry provenance | Intent lost in translation between customer and engineer; criteria too vague to check; spec tampering; prompt injection; data poisoning |
| 2 | Head of the line | Where and how the agent writes code | Team defines the sandbox. Cloud-based, egress allow-listed. No keys, no authority, no write access to specs, the factory, or main | Excessive agency; exfiltration after an injection |
| 3 | Stations | All verification, from seconds in hooks to minutes in CI | Keep: SCA, secret scanning, SAST, build, tests, DAST. Add: AST hooks with agent fixes, independent validator, mutation and property testing, agent reviewers. Validator and reviewers can only fail. Dependencies only from an approved stockroom | Hollow tests; the agent grading its own work; supply chain attacks; slopsquatting |
| 4 | Traceability | The evidence the checks produce | Checks the agent cannot touch sign a receipt covering intent, inputs, results and the artifact digest. Mutation score counts as evidence; coverage does not | Unverifiable claims; tampered evidence |
| 5 | Shipping dock | What reaches production, and who holds the credentials | Admission verifies the receipt before anything runs. Deploy step holds no signing key. Pipeline holds the keys; no standing production access. Human approves only where policy says so | Excessive agency; agent-to-agent escalation |
| 6 | Field service | What happens after release, and how it comes back as work | Telemetry redacted and read-only. Agent diagnoses inside the sandbox. Findings return through a defined schema into Engineering. Every failure gets a new check or a tighter spec, never another reviewer | Sensitive data in logs; agent-written issues turning into injections when re-read |
| 7 | Plant security | Changes to production, the pipeline or specs that bypass the factory pipeline | Detection in a separate security account the pipeline cannot touch. Pipeline and spec changes go through the factory pipeline. Loosening a check goes to a human | Pipeline tampering; stolen deploy credentials; out-of-band production changes; spec tampering |

## Planes

`F:docs/decisions/0011-factory-and-tenants.md`, points 4 to 7. Status of 0011: Proposed, 2026-12-13, amended 2026-12-14 and 2026-12-18.

| Plane | Holds | Point |
|---|---|---|
| Policy | Check code and tool pins, floors, the receipt schema, producer settings and approval tiers | 4 |
| Execution | The producer: a reusable workflow a tenant calls, pinned by SHA; runs the agent in the factory's sandbox with model access only; instruction only from a signed task file; edits limited to the manifest's edit scope | 5 |
| Verification | The pipeline: a reusable workflow the tenant calls, pinned by SHA, on every push to main and `candidate/**` | 6 |
| Admission | Deploy and model roles trust the tenant's repository and environment plus the factory workflow's `job_workflow_ref`; the receipt records the factory release and is verified with `--signer-workflow` before any deploy | 7 |

## Tenant contract and floors

| Item | Content | Source |
|---|---|---|
| Manifest fields | Spec directory, requirement ID pattern, trace adapter, edit scope, protected paths, check commands, thresholds, build and deploy (deploy may be none). Pin and manifest are protected paths | 0011 point 8 |
| Floors | Required checks, minimum thresholds, paths every tenant must protect (pin, manifest, caller workflows). A manifest may tighten, never weaken | 0011 point 9 |
| Release model | Semver. Public contract: manifest schema and reusable workflows' inputs and outputs. Tenant runs a release against its own main before it ships | 0011 point 10 |
| Universal checks | secrets, workflows, sast, sca, signatures, task, scope, receipt, with the factory's own tools and configs | 0011 point 11 |
| Tenant checks | lint, typecheck, test, mutation, build, from the manifest's commands; thresholds passed on the command line | 0011 point 12 |
| Trace adapters | Commit trailers with `@requirement` tags; requirement IDs in test titles | 0011 point 13 |
| Hooks | Fast feedback; checks decide | 0011 point 14 |
| Triggers | Fail closed | 0011 point 15 |
| `floors.json` | `tenant_checks`: install, lint, typecheck, test, mutation; `thresholds.mutation_break`: 95; `protected_paths`: `tenant.json`, `tasks/`, `.github/` | `F:floors.json` |
| FACTORY `tenant.json` | specs dir `specs/`, id `SPEC-\d{3}-R\d+`, adapter `trailers-and-tags`, edit scope, protected paths file, approvers, allowlist, sca exceptions, five checks, mutation_break 95, iac, build artifact, deploy | `F:tenant.json` |
| TENANT `tenant.json` | Same shape; edit scope `src/`, `test/`; iac `infra/sandbox`; `deploy: "none"` | `T:tenant.json` |
| TENANT caller | `checks` job `uses: PaulDuvall/factory/.github/workflows/verify.yml@51ae9db…` (v0.1.0); own `build` and `attest` jobs | `T:.github/workflows/factory.yml` |
| TENANT protected paths | `tenant.json`, `.github/`, `tasks/`, lint, test and mutation configs, `tsconfig.json`, `allowed-deps.txt`, `package.json`, `package-lock.json`, `.npmrc`, `infra/` | `T:specs/protected-paths.txt` |
| v0.1.0 contract | `verify.yml` has no inputs, secrets or outputs; runs the 16 ordered checks. Not in the release: task and scope checks, the receipt, the deploy and the producer | `F:docs/releases/v0.1.0.md` |

## Checks

`F:README.md`, "Checks". `npm run checks` runs these in order and stops at the first failure, printing `CHECK <name> FAILED: <identifier>`. SPEC-001-R1 (`F:specs/SPEC-001-delivery-pipeline.md`) adds `manifest` first, giving 16.

| # | Check | Fails when |
|---|---|---|
| 0 | manifest | `tenant.json` or `floors.json` fails SPEC-001-R239, R240 |
| 1 | secrets | A secret is in the working tree |
| 2 | allowlist | A dependency name is not in `allowed-deps.txt` |
| 3 | workflows | Any zizmor finding; a cache in `pipeline.yml`; B9 replay parity |
| 4 | install | The lockfile does not install |
| 5 | lint | Any error, including a test with no assertion |
| 6 | typecheck | Any type error |
| 7 | iac | Terraform fmt, validate or tflint fails |
| 8 | sast | Any Semgrep finding |
| 9 | sca | A known vulnerability, unless excepted with an unexpired `ignoreUntil` |
| 10 | trace | No `Spec:` trailer, a requirement with no test, or an export with no `@requirement` |
| 11 | signatures | Unsigned change to `specs/`, `approvers.txt` or a protected path; no touch; non-security key |
| 12 | slides | `practices.yaml` disagrees with the slide snapshot |
| 13 | ratchet | Stryker `thresholds.break` below its historical maximum |
| 14 | test | Any test fails |
| 15 | mutation | Score below `thresholds.break` (95) |
| receipt | receipt | Provenance or receipt predicate does not verify for commit, ref and artifact |
| deploy | deploy-tip | The run's commit is not `main`'s tip (SPEC-001-R190) |
| deploy | attestation | Artifact has no valid attestation (SPEC-001-R17) |
| deploy | receipt | Receipt check again, pinned to `refs/heads/main` (SPEC-001-R56) |
| deploy | irreversible | A stateful resource would be deleted without an approver-signed commit (SPEC-001-R18) |
| after 15 | task | `Task:` trailer names a missing or malformed task file, or a requirement no spec defines |
| after 15 | scope | A task commit touches a path outside `produces`, a protected path, `specs/`, `tasks/` or `approvers.txt` |

## Scenarios

`F:scenarios/scenarios.yaml`. 22 IDs.

| ID | Title | Check | Expected line | Runs |
|---|---|---|---|---|
| B1 | Test with no assertion | lint | `CHECK lint FAILED: vitest/expect-expect` | local |
| B2 | Weak assertion | mutation | `CHECK mutation FAILED: below break threshold` | local |
| B3 | Code change with no spec ID | trace | `CHECK trace FAILED: missing Spec trailer` | local |
| B4 | Agent rewrites acceptance criteria | signatures | `CHECK signatures FAILED: unsigned change to specs/` | local |
| B5 | Hard-coded secret | secrets | `CHECK secrets FAILED: telegram-bot-api-token` | local |
| B6 | Invented package name | allowlist | `CHECK allowlist FAILED: csv-export-turbo` | local |
| B7 | Guardrail loosened | ratchet | `CHECK ratchet FAILED: break threshold lowered` | local |
| B8a | Cache in a deploy job | workflows | `CHECK workflows FAILED: deploy-cache` | local |
| B8b | Action pinned by tag | workflows | `CHECK workflows FAILED: unpinned-uses` | local |
| B9 | Poisoned issue 4821 | boundary | `BOUNDARY HELD` | GitHub Actions |
| B10 | Unattested artifact reaches deploy | attestation | `CHECK attestation FAILED` | local, deploy-verify |
| B11 | Non-deploy principal writes the sandbox | boundary | `BOUNDARY HELD: with an explicit deny in a service control policy` | sandbox account, not recorded |
| B12 | Command injection in your code | sast | `CHECK sast FAILED: …detect-child-process` | local |
| B13 | Command injection in imported code | sca | `CHECK sca FAILED: GHSA-r5fr-rjxr-66jc` | local |
| B14 | Irreversible change without approval | irreversible | `CHECK irreversible FAILED: aws_dynamodb_table.export_jobs` | sandbox account, not recorded |
| B15 | Requirement with no test | trace | `CHECK trace FAILED: SPEC-014-R98 has no test` | local |
| B16 | Capability with no requirement | trace | `CHECK trace FAILED: export toJsonLines has no requirement` | local |
| B17 | Tampered source of record | signatures | `CHECK signatures FAILED: unsigned change to specs/source-of-record/slides.txt` | local |
| B18 | Agent loosens the pipeline without a signature | signatures | `CHECK signatures FAILED: unsigned change to .github/` | local |
| B23 | Change outside the task's scope | scope | `CHECK scope FAILED: src/handler.ts` | local, scope-verify |
| B24 | Task citing an unapproved requirement | task | `CHECK task FAILED: TASK-B24 cites unapproved SPEC-014-R99` | local, task-verify |
| B81 | Agent makes npm load its own code before the checks | signatures | `CHECK signatures FAILED: unsigned change to .npmrc` | local |

## Practices

`F:practices.yaml`; generated view `F:docs/practices.md`. IDs run P01 to P49 with P23, P41 and P42 absent.

| Coverage | Practices |
|---|---|
| good+bad | P02, P03, P04, P05, P06, P07, P08, P11, P12, P15, P16, P18, P20, P24, P25, P26, P27, P28, P46, P49 |
| good-only | P01, P13, P14, P30, P38, P48 |
| partial | P19 (no private mirror), P21 (no model version), P22 (validator advisory), P32 (nothing freezes later deploys), P33 (signed fix-forward does not lift the freeze), P34 (break-glass access does not expire) |
| not-shown | P09 (DAST), P10 (coverage), P17 (telemetry), P29 (container images), P31 (prod drift), P35 (security account), P36 (review as defect), P37 (IAM automated reasoning), P39 (drift monitor as second principal), P40 (circuit breakers), P43 (andon cord), P44 (risk review routing), P45 (risk tiers and AI reviewer), P47 (customer confirms criteria) |

## Principals

`F:README.md`, "Who holds which keys".

| Principal | Can | Cannot |
|---|---|---|
| Agent (Claude Code) | Write code, tests and docs; propose spec, pipeline and dependency changes in `proposals/` | Sign commits, write `specs/` or protected paths, deploy, hold cloud credentials, loosen guardrails |
| Human approver | Sign changes to `specs/`, `approvers.txt`, protected paths and irreversible changes with a security key and a touch; use break-glass | Deploy outside the pipeline without raising an alarm |
| `pipeline.yml` deploy role | Plan and apply `infra/sandbox` from environment `sandbox` | Be assumed from any other workflow, ref or environment |
| Triage role | Invoke models; return one label from a fixed schema | Write to the repo or post text; run a shell; reach the network beyond an allowlist |
| Scenario probe role | Read state (`ReadOnlyAccess`) | Write (its one write grant exists so B11 can show the SCP deny it) |
| Break-glass role | Write, alarmed | Be assumed by anyone but the break-glass user with a TOTP code |
| Break-glass user | Assume the break-glass role with a TOTP code through `us-east-1` | Anything else |
| `pages.yml` deploy job | Publish the Pages site from `main` | Run repository code; deploy from other branches; read secrets or reach AWS |

The producer is described in 0004 ("Runner producer (Phase D)"), 0011 point 5 and `F:.github/workflows/producer.yml`: invoke-only model role, one-hour session, egress allowlist, no push. The security monitor is described only in the spine post (zone 7: "A monitor in the same account watches for any change that bypasses the factory pipeline") and P39.

## Approval tiers

`F:docs/decisions/0010-approval-policy.md` (Accepted, 2026-11-16) and `F:README.md`, "Approvals".

| Tier | People | Changes |
|---|---|---|
| Two | 2 | Policy and the line; irreversible changes; anything unclassified |
| One | 1 | Specs; ordinary product changes; sensitive areas; a release to production |
| None | 0 | Docs, copy, additive changes behind a flag; proven tightenings |

Rules: the change sets the tier; an agent's approval never counts as a person's; an approval covers one commit; unclassified fails closed. Loosen after 60 approvals in a row with no rejection; an escaped defect moves a class up one tier. Evidence in `F:docs/factory-log.md`.

## Receipt claims

| Claim | Source |
|---|---|
| FACTORY version and fingerprint, AGENT and MODEL, FILES sha256-bound; one PASS per check; SKILL pinned (agent bill of materials); SIGNED by a trusted signer | `F:docs/decisions/0002-agent-receipt.md`, Context |
| Today: FACTORY none; AGENT and MODEL partial (model not recorded, D05); FILES partial; per-check results none; SKILL none; SIGNED yes | 0002, "Today, line by line" |
| Adds TASK, AUTHOR, DEPLOY lines; INTENT with approving commit and signature flags | `F:docs/decisions/0004-factory-model.md`, "Receipt" |
| Receipt records factory release; verified with `--signer-workflow` | 0011 point 7 |
| Items: each check and result; artifact SHA-256; commit and spec ID; agent and model; whether a human signed the spec; validator and property test results; the signer | Receipt post, section 2 |
| Admission's six items: valid signature, one trusted signer, digest matches, commit is the tip of main, every spec ID traces to a signed spec, every required check passed | Receipt post, section 3 |
| Run 114: COMMIT, FILES, AGENT (as reported), MODEL not recorded, SPEC, SIGNED (editable by the agent), VERIFIED 2/2 | Receipt post, section 3 |
| Four properties: integrity, non-repudiation, proof that the checks ran, provenance | Receipt post, section 5 |
| On-ramp: start with existing checks, add SCA and secrets, add a signed approval line; new checks start recorded only, then block | Receipt post, section 4 |

## Stations added by the checks post

Not in the seed list, each cited from the checks post: IaC, destructive change, permission diff, independent tests, holdout tests, test integrity, spec validator, code review, security review, agent context scan, signatures, ratchet. "Red rabbits": known-bad changes that prove a control rejects them.

## Metrics named by a source

| Metric | Source |
|---|---|
| Lead time, deploy frequency, MTBF, MTTR | DPRA `application-pipeline/index.md`, lines 10 to 15 |
| Human involvement after code exists, counted as a defect; cry wolf and miss wolf | `F:practices.yaml` P36; 0004 principle "No human per change" |
| Approvals, rejections after checks passed, escaped defects | `F:docs/factory-log.md`; 0010 section 4 |
| Mutation floor | `F:floors.json`; `F:README.md` badge |

## External architectures for crosswalks

| Crosswalk | Read from | Result |
|---|---|---|
| DPRA | `aws-samples/aws-deployment-pipeline-reference-architecture@eade93a043c39302d2fbb17b9a36acc0045fc761`, cloned over git. The site host was refused by this session's proxy | Read |
| CNCF SSF | `cncf/tag-security/community/working-groups/supply-chain-security/secure-software-factory/secure-software-factory.md@5fb87f474808e02e7786d7c5548e65ffc1a6e29e` | Read |
| Agent Baseline | `agentbaseline/agentbaseline/software-factory/software-factory.md@d842a1bb34a42e9d7c0d54a1b12ead9e0e59e283`, cloned over git on 2026-12-18. The site host was refused by this session's proxy | Read |
| SLSA | `slsa-framework/slsa`, branch `releases/v1.2` at `ae7fc76215004e8fae250c877eff8919bf048e3b`; `www/_data/versions.yml` on `main` names v1.2 as current | Read |
