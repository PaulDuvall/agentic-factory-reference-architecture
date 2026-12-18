# Open questions

Everything this run could not settle from the sources. Each row gives the choice made, the alternative, and why. A row Paul has answered says so in its Choice made column. Every other row waits on his answer.

## Run conditions

| # | Question | Choice made | Alternative | Why |
|---|---|---|---|---|
| R1 | `PROMPT.md` was not in the repository when the run started, though the prompt says it is committed | Committed the prompt text from the session's opening message as `PROMPT.md` | Leave it out | The README stub points to it, and the slots cite its tracer scope |
| R2 | The session named a `claude/` development branch; `PROMPT.md` says to work on `main` | Worked on `main` | Work on the `claude/` branch | The opening message said to follow `PROMPT.md` end to end, which is an explicit instruction |
| R3 | The session's network proxy refused `aws-samples.github.io`, `slsa.dev` and `agentbaseline.org` with HTTP 403 on CONNECT | Read DPRA and SLSA from their source repositories over git, pinned by SHA | Read the published sites | The repositories hold the same text, and a SHA pin is a stronger citation than a site URL |
| R4 | The Agent Baseline reference architecture at `https://agentbaseline.org/reference-architecture` could not be fetched. The proxy refused the host, and the session's tool policy refused a scrape through another service | Read the paper from `agentbaseline/agentbaseline` at `d842a1bb34a42e9d7c0d54a1b12ead9e0e59e283` on 2026-12-18. Its title and version line match the source `PROMPT.md` names. Mapped 106 rows, 32 with no equivalent. The 21 rows that cite Agent Baseline control IDs map from the control names the paper gives | Map it from memory, or wait for the site | `PROMPT.md` says to read each crosswalk source. The repository holds the paper, and a SHA pin is a stronger citation than a site URL |
| R5 | mkdocs-with-pdf 0.9.3, the PDF plugin DPRA uses, reports 35 errors in strict mode. Each is an in-page anchor it rewrote itself, such as `#relation/:dpra` | `mkdocs-pdf.yml` builds the PDF with `strict: false`. The HTML build stays strict and validates every link and anchor | Drop the PDF, or patch the plugin | The PDF renders all 21 pages, and the HTML build already proves every link |
| R6 | On 2026-12-18, Material for MkDocs printed that it reaches end of life on 2027-05-05 and named a successor | Pinned Material 9.8.3, the latest release | Move to the successor now | No source of this architecture names the successor, and Material still builds the site |

## Questions `PROMPT.md` asks to record

| # | Question | Choice made | Alternative | Why |
|---|---|---|---|---|
| Q1 | Repository name and short name | Kept `agentic-factory-reference-architecture`, short name AFRA | A shorter repository name | The repository already exists under that name, and CLAUDE.md uses AFRA |
| Q2 | Licence. DPRA puts its documents under CC BY-SA 4.0 and its sample code under MIT-0. FACTORY is MIT | Answered by Paul on 2026-12-18: MIT for the whole repository, in `LICENSE`, with FACTORY's copyright line | CC BY-SA 4.0 for documents and MIT-0 for code, as DPRA does | One licence matches FACTORY and allows the most reuse. Share-alike would add friction for customers who publish their own adapted versions |
| Q3 | Does zone 7 detection need a fifth plane? | Answered by Paul on 2026-12-18: keep four planes. `z7-security-account`, `z7-drift-detection` and `z7-control-tests` stay in the verification plane | Add a detection plane | Decision 0011 names four planes. The loose fit affects 3 of 63 slots and no invariant. A fifth plane would split AFRA from FACTORY |
| Q4 | Are three architecture types enough? | Kept delivery-line, factory-line and tenant-contract | Add a type for the producer or for detection | Every slot fits at least one of the three, and no source names a fourth |
| Q5 | Who owns the receipt schema? Decision 0011 point 4 puts it in the factory's policy plane. This architecture defines abstract receipt claims | Answered by Paul on 2026-12-18: keep the abstract claims. `schemas/receipt.schema.json` states the claims only, with no format, signer or tool | Defer to FACTORY's schema and define nothing here | Customers need the claims to map their own receipts. The format stays the implementation's. Deferring would make the architecture depend on one implementation |
| Q6 | Is the shipping dock its own tracer control, or part of traceability's? | Answered by Paul on 2026-12-18: keep both tracer rows, check attestations in zone 4 and the admission verifier in zone 5 | Merge them into one tracer row | `PROMPT.md` says to keep both rows. Signing evidence and refusing a deploy sit in different planes. An attestation no deploy checks stops nothing |

## Source conflicts

When two sources disagree, the newer one was preferred. The conflict is recorded here, not resolved.

| # | Conflict | Choice made | Alternative | Why |
|---|---|---|---|---|
| C1 | DPRA marks DAST recommended in Test (Gamma). The spine post lists DAST among the checks to keep | Answered by Paul on 2026-12-18: `z3-dast` is SHOULD, as DPRA has it, and sits only in the full profile | MUST, as the newer spine post implies | Paul's answer sets aside the newer-source rule for this row. The spine post, dated 2026-11-20, is newer than DPRA's commit of 2026-02-18. FACTORY's unfilled MUST slots drop from 21 to 20 |
| C2 | DPRA requires progressive deployment in Prod. The posts do not name it | Answered by Paul on 2026-12-18: `z5-progressive-deploy` stays SHOULD | MUST, as DPRA has it | The newer sources do not require it. FACTORY's README lists its example tools under "Not shown" |
| C3 | DPRA requires an SBOM. None of the three posts names one | The DPRA SBOM row maps to no equivalent | Add an SBOM slot | No newer source asks for one. The agent bill of materials covers agent inputs, not the artifact's packages |
| C4 | The spine post's URL says "7 stages"; its title says "7 Zones" | Called them zones, as the title and `PROMPT.md` do | Call them stages | "Stage" means a pipeline stage only in this repository |
| C5 | DPRA rolls back automatically in Prod. The posts do not name rollback; `PROMPT.md`'s tracer profile does | `z6-automatic-rollback` is MUST and a tracer slot | SHOULD, beside progressive deploy | The tracer profile in `PROMPT.md` names it for field service |
| C6 | AFRA's receipt schema rejects a model `not recorded` (SPEC-RA-001-R21). It accepts an agent-written value labelled `reported`. FACTORY's owner decision D05 keeps the model `not recorded`, because nothing attests it | Answered by Paul on 2026-12-18: revisit D05 in FACTORY, and keep R21. FACTORY filed H4 as backlog item `factory-mdl`. It records the producer's model, which the pipeline sets and the agent cannot write, labelled attested. C7 covers the commits it leaves out | Let R21 accept `not recorded` | Relaxing R21 would weaken the receipt for every implementation, not only FACTORY |
| C7 | FACTORY's interactive agent sessions run under rules that forbid a model identifier in anything they push, and nothing else attests which model ran (FACTORY deviation D05). Their commits cannot meet R21 | Answered by Paul on 2026-12-18: keep R21 strict. A receipt for such a commit fails R21, so FACTORY's `z4-receipt` stays partial for it. The producer path, where the pipeline sets the model, is the one that conforms | Add a value that states the model is unknown and why, and let admission route such changes to a stricter approval tier | R21 exists so the receipt, not a reviewer, decides what ships. A receipt that admits an unknown model hands that decision back to a reviewer |

## Architecture choices the sources leave open

| # | Question | Choice made | Alternative | Why |
|---|---|---|---|---|
| A1 | Where do agent hooks sit? `PROMPT.md`'s seed list put them in zone 2 | `z3-agent-hooks`, in Stations | Keep them in zone 2 | The spine post's zone 3 lists AST hooks with agent fixes. Its scope runs from seconds in hooks to minutes in CI |
| A2 | Is human approval of an irreversible action its own slot? | Merged into `z3-destructive-change`, with tiers in `z5-release-approval-tiers` | A separate zone 5 slot | The checks post puts the approval inside the destructive change check and records it on the receipt |
| A3 | Plane assignments for slots decision 0011 does not place, such as input quarantine, provenance and telemetry | Assigned by who holds the control: execution near the agent, verification for checks, policy for signed settings | Leave the plane empty | The slot schema requires one plane per slot. Each such assignment is an inference |
| A4 | Levels for checks-post stations the posts do not call required: property tests, test integrity, independent tests, validator, agent reviewer and context scan | SHOULD | MUST | The spine post lists them under "Add", not "Keep" |
| A5 | FACTORY practices P10 and P29 map to no slot. P10 says coverage is not evidence on its own. P29 pins container images by hash, and FACTORY uses none | Left unmapped | Map P10 to `z3-mutation` and P29 to `z3-dependency-stockroom` | P10 restates a rule `z3-mutation` already holds. P29 has nothing to show at the pin |
| A6 | FACTORY's pin is after its release v0.1.0, not at it | Pinned the commit `PROMPT.md` names and recorded the release in `conformance/factory.yaml` | Pin the release commit | `PROMPT.md` names the commit. Decision 0011, which many slots cite, changed after the release |
| A7 | TENANT has no deploy. Should its deploy slots be `waived` or `gap`? | `gap` | `waived` | A waiver needs an owner, a reason and an expiry. No source gives them, and the run invents none |
| A8 | SLSA v1.2 also has a Source track, and the CNCF Secure Software Factory has an Appendix C | Mapped only the SLSA Build track and the body of the SSF paper | Map both | `PROMPT.md` asks for the build pipeline. Each crosswalk's scope records what was left out |
| A9 | `z1-customer-confirmed-criteria` comes from the spine post's starting moves, not a zone's key controls | SHOULD | MUST | The post offers it as one of four places to start |
