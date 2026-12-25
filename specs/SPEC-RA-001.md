# SPEC-RA-001: The reference architecture repository

Intent: an engineering, platform or security lead can map their own tools onto the slots, and trust that the data, the pages and every conformance file agree.

Status: drafted by the agent on 2026-12-18 from `PROMPT.md`. Not yet signed by an approver.

Each row is a requirement in EARS form. The test that verifies it carries the row's ID in its title, under `test/`. "The checks" means `npm run checks`, which runs `scripts/checks.ts`.

| Term | Meaning |
|---|---|
| source of record | The YAML under `architecture/`, `conformance/` and `crosswalks/`, and the fragments under `content/` |
| slot | One entry of `architecture/slots.yaml` |
| conformance file | One YAML file under `conformance/` |
| template | `conformance/TEMPLATE.yaml`, marked `template: true` |
| citation | A string `owner/repo/path@<40-hex SHA>`, optionally followed by `#<anchor>`, or an `https://` URL |
| release tag | A git tag of this repository named `v<major>.<minor>.<patch>` |

## Requirements

| ID | Requirement |
|---|---|
| SPEC-RA-001-R1 | THE repository SHALL treat `architecture/*.yaml` as the source of record, and WHEN the generator runs, it SHALL write every file under `docs/` and `README.md` from the source of record alone. |
| SPEC-RA-001-R2 | Each slot SHALL carry every field of `schemas/slot.schema.json`, with at least one invariant, one threat and one citation. |
| SPEC-RA-001-R3 | WHEN a slot's level is `MUST`, each conformance file SHALL give it a status, and a `waived` status SHALL name an owner, a reason and an expiry date that has not passed. |
| SPEC-RA-001-R4 | Each conformance file SHALL name an RA version equal to the version in `package.json`, and the implementation's full 40-character commit SHA. |
| SPEC-RA-001-R5 | Each path in a conformance file, and each path in a citation of a repository with a conformance file, SHALL exist at the cited SHA. |
| SPEC-RA-001-R6 | Each proving scenario ID and practice ID in a slot or a conformance file SHALL exist in FACTORY's `scenarios/scenarios.yaml` and `practices.yaml` at the commit `conformance/factory.yaml` pins. |
| SPEC-RA-001-R7 | A name listed in any slot's `example_tools` SHALL appear in no other prose field of `architecture/*.yaml` and in no fragment under `content/`. |
| SPEC-RA-001-R8 | Each invariant SHALL contain the word "shall". |
| SPEC-RA-001-R9 | WHEN a slot ID present at the latest release tag is missing from `architecture/slots.yaml`, THEN the checks SHALL fail unless that tag's major version is 0 or `package.json` names a higher major version. |
| SPEC-RA-001-R10 | THE generated site SHALL include `docs/coverage.md`, a matrix with one row per slot and one column per non-template conformance file, each cell holding that file's status. |
| SPEC-RA-001-R11 | Each crosswalk row SHALL map to one or more existing slot IDs or to `no-equivalent`, and SHALL carry a citation. |
| SPEC-RA-001-R12 | THE tracer profile SHALL hold at least one slot in each of the seven zones. |
| SPEC-RA-001-R13 | WHEN the checks run, they SHALL run schema, ids, cite, tools, invariants, conformance, paths, refs, tracer, content, generated, links and test in that order, SHALL stop at the first failure, and SHALL print one line `CHECK <name> FAILED: <identifier>` for it. |
| SPEC-RA-001-R14 | Each zone, architecture type and slot SHALL have a non-empty narrative fragment at `content/zones/<zone key>.md`, `content/types/<type id>.md` and `content/slots/<slot id>.md`. |
| SPEC-RA-001-R15 | Each relative link in a file under `docs/` or in `README.md` SHALL resolve to a file the generator wrote, and each `#anchor` on it SHALL match a heading in that file. |
| SPEC-RA-001-R16 | Each citation SHALL match the citation form in the terms table. |
| SPEC-RA-001-R17 | IF a conformance file names a `practices_file`, THEN a slot it marks `filled` SHALL cite no practice that the implementation's file marks `not-shown` or `partial`. |
| SPEC-RA-001-R18 | Each slot's zone, plane, types, profiles and threats SHALL exist in `zones.yaml`, `planes.yaml`, `types.yaml`, `profiles.yaml` and the zones' threat lists, and its ID prefix SHALL match its zone. |
| SPEC-RA-001-R19 | A slot SHALL list `baseline` and `full` WHEN its level is `MUST`, only `full` WHEN it is `SHOULD`, neither WHEN it is `MAY`, and `tracer` only WHEN it is `MUST`. |
| SPEC-RA-001-R20 | WHEN a slot's plane is `policy`, its `trust_boundary.never` SHALL name the agent. |
| SPEC-RA-001-R21 | THE receipt schema SHALL reject a receipt that lacks intent, inputs, results, artifact digest, factory release or signer identity, or whose model is `not recorded`. |
| SPEC-RA-001-R22 | THE tenant-contract schema SHALL accept FACTORY's `tenant.json` and `floors.json` at its pin once translated field by field, and SHALL reject a manifest without a deploy field, or without a build field when its deploy is not `none`. |
| SPEC-RA-001-R23 | Files under `docs/` and `content/` SHALL contain no em-dash, and each prose sentence in `content/` SHALL be under 30 words. |
| SPEC-RA-001-R24 | THE CI workflow SHALL set `permissions: {}` at the top, pin every action by a full commit SHA and use no cache. |
| SPEC-RA-001-R25 | WHEN the viewer at `viewer/index.html` loads, it SHALL read the architecture and conformance files from this repository's `main` on GitHub. It SHALL show every slot by zone, with the chosen implementation's recorded status, counted per profile as `docs/coverage.md` counts it. |
| SPEC-RA-001-R26 | WHEN an evidence path in a conformance file, or a file under it, changed between the pinned commit and the implementation's `main`, THEN the viewer SHALL mark the slot changed and name the path. WHEN that file was removed or moved, it SHALL mark the evidence gone. |
| SPEC-RA-001-R27 | IF a conformance file names a `practices_file`, THEN the viewer SHALL mark a `filled` slot as a conflict WHEN a practice it cites is neither `good-only` nor `good+bad` at `main`. It SHALL list each cited practice whose coverage differs between the pin and `main`. |
| SPEC-RA-001-R28 | THE viewer SHALL parse YAML with a vendored parser whose SHA-256 matches the value in `viewer/README.md`, and that parser SHALL read each file the viewer loads into the same data as the checks' parser. |
| SPEC-RA-001-R29 | WHEN CI runs on a push to `main`, it SHALL publish the built site, with the viewer at `/viewer/`, to GitHub Pages. Only the deploy job SHALL hold Pages write and ID token permissions, and it SHALL not run for a pull request. |
| SPEC-RA-001-R30 | THE home page and the README SHALL show a diagram that the generator draws from `architecture/zones.yaml`, `planes.yaml` and `slots.yaml`: zones 1 to 6 in order inside zone 7, each with its slot count by level and by plane, and the image's text SHALL state the same counts. Both SHALL link the live viewer, and the viewer SHALL link the diagram. |
| SPEC-RA-001-R31 | A conformance entry MAY record the status `tenant`, meaning the implementation is a factory and each tenant's own repository holds the slot. IF an entry records `tenant`, THEN its file's role SHALL not be `reference-tenant`, and the slot's types SHALL include `tenant-contract`. The coverage page, the README and the viewer SHALL count `tenant` apart from `gap`. |
| SPEC-RA-001-R32 | THE viewer's legend SHALL list only the statuses that at least one slot of the chosen implementation shows. It SHALL show the conflict key only when it shows the conflicts count, which needs the implementation's practices file. |
