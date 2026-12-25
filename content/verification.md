Every version, pin and SHA below was checked on 2026-12-18 against the source named in the same row. Where a check could not be made, the row says so.

## Runtime and packages {#runtime}

| Item | Value | How it was checked |
|---|---|---|
| Node.js | 24.24.0 | Tarball SHA-256 matched the [release checksums](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt). The checksum file's signature was not checked. |
| npm | 11.21.3 | Bundled with Node.js 24.24.0 |
| TypeScript | 7.1.2 | npm registry, latest on 2026-12-18 |
| Vitest | 5.1.2 | npm registry, latest on 2026-12-18 |
| yaml | 2.9.1 | npm registry, latest on 2026-12-18 |
| ajv | 8.20.0 | npm registry, latest on 2026-12-18 |
| ajv-formats | 3.0.1 | npm registry, latest on 2026-12-18 |
| @types/node | 24.19.5 | npm registry. Latest is 26.x; the 24.x line matches the Node.js major. |
| MkDocs | 1.6.1 | PyPI, latest on 2026-12-18 |
| Material for MkDocs | 9.8.3 | PyPI, latest on 2026-12-18. It printed an end-of-life date of 2027-05-05; see OPEN-QUESTIONS.md row R6. |
| mkdocs-with-pdf | 0.9.3 | The pin in DPRA's `requirements.txt` at its commit. It renders with WeasyPrint 70.0. |
| Python | 3.13 | The version the site requirements were compiled for |
| uv | 0.11.32 | Compiled the hash-pinned site requirements. FACTORY pins the same version. |

## Pinned actions {#actions}

| Action | Release | Commit | How it was checked |
|---|---|---|---|
| actions/checkout | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | Tag resolved with git ls-remote |
| actions/setup-node | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | Tag resolved with git ls-remote |
| actions/setup-python | v7.1.0 | `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0` | Tag resolved with git ls-remote |

## Continuous integration {#ci}

| Run | Commit | Result |
|---|---|---|
| [ci run 50333560124](https://github.com/PaulDuvall/agentic-factory-reference-architecture/actions/runs/50333560124) | `9406b5d` | The checks, site and PDF jobs passed on 2026-12-18 |

## Sources read {#sources}

| Source | Pin | How it was read |
|---|---|---|
| FACTORY, PaulDuvall/factory | `d14493f2488f0bae94ddd99abf9c0801542afb70` | Cloned at the pin, which moved from `80df813` on 2026-12-25. Slot citations still read `80df813`. The paths and refs checks fetch both in CI. |
| TENANT, PaulDuvall/factory-tenant-export | `4e38b14b4f091300332cf25f9e115e9f4c73e897` | Cloned at the pin, which moved from `40fbd97` on 2026-12-20. The paths check fetches it again in CI. |
| [The 7 Zones of Securing the Agentic Software Factory](https://www.paulmduvall.com/the-7-stages-of-securing-the-agentic-software-factory/) | Published 2026-11-20 | Fetched as HTML |
| [No Receipt, No Deploy](https://www.paulmduvall.com/no-receipt-no-deploy/) | Published 2026-11-24 | Fetched as HTML |
| [Automated Checks in Agentic Factories](https://www.paulmduvall.com/automated-checks-in-agentic-factories/) | Published 2026-12-11 | Fetched as HTML |
| DPRA, aws-samples/aws-deployment-pipeline-reference-architecture | `eade93a043c39302d2fbb17b9a36acc0045fc761` | Cloned. The published site was refused by the network proxy. |
| CNCF Secure Software Factory, cncf/tag-security | `5fb87f474808e02e7786d7c5548e65ffc1a6e29e` | Cloned |
| SLSA v1.2, slsa-framework/slsa | `ae7fc76215004e8fae250c877eff8919bf048e3b` | Cloned. The published site was refused by the network proxy. |
| Agent Baseline, agentbaseline/agentbaseline | `d842a1bb34a42e9d7c0d54a1b12ead9e0e59e283` | Cloned. The published site was refused by the network proxy. |

## Tool names {#tool-names}

Tool names appear only in each slot's example tools. Each was taken from a source or from a FACTORY file at its pin. They were not tested here, and none is an endorsement.
