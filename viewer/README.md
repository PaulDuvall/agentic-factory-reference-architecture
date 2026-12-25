# Viewer: desired state against actual state

Use this page to see, slot by slot, what the architecture asks for and what each implementation has. It reads GitHub each time it loads, so it shows `main` as it is now, with no rebuild.

## What it shows

| Layer | Source | Read at |
|---|---|---|
| Desired state | `architecture/zones.yaml`, `planes.yaml`, `profiles.yaml`, `slots.yaml` | This repository's `main` |
| Recorded state | Each file under `conformance/` but the template | This repository's `main` |
| Changes since the pin | GitHub's compare of the conformance file's `commit` with the implementation's `main` | The implementation's `main` |
| Practice coverage | The file `practices_file` names, if the conformance file names one | The pin and the implementation's `main` |

Each tile is a slot. Its fill is the recorded status: solid for filled, a half bar for partial, a dashed outline for gap, hatching for waived, a grey fill for held by tenants. The legend lists only the statuses the chosen implementation's tiles use. It shows the conflict key only beside the conflicts count, which needs the implementation's practices file. A tile outside the chosen profile is faded. A tag marks a slot that needs a fresh look at `main`:

| Tag | Meaning |
|---|---|
| changed | An evidence path, or a file under it, changed since the pin, or a cited practice's coverage changed |
| evidence gone | An evidence file was removed or moved at `main` |
| conflict | The slot is recorded `filled`, and a practice it cites is no longer `good-only` or `good+bad` at `main` (SPEC-RA-001-R17) |

A tag does not change the record. The conformance file stays the record until someone re-pins it and the checks pass.

## Run it

CI publishes the site to GitHub Pages on each push to `main`, with this page at `/viewer/` (SPEC-RA-001-R29). The repository's Pages source must be GitHub Actions; until then the `pages` job fails.

To run it locally, serve the folder rather than opening the file, since the page uses ES modules:

```bash
python3 -m http.server --directory viewer 8000
```

Then open `http://localhost:8000`. The URL's `#impl=…&profile=…&changed=1` keeps the chosen view.

Each load makes four to six GitHub API requests. GitHub allows 60 an hour from one network without sign-in. The page sends no token and stores nothing.

## Files

| File | Role |
|---|---|
| `index.html` | Markup and styles, and a link to the zones diagram the site publishes |
| `model.js` | Pure functions: profiles, changes at `main`, conflicts, counts. `test/viewer.test.ts` drives them |
| `app.js` | Fetches from GitHub and draws, using `model.js` |
| `vendor/js-yaml-5.5.1.umd.min.js` | YAML parser, unchanged from the npm package |

## Provenance of the YAML parser

| Field | Value |
|---|---|
| Package | `js-yaml` 5.5.1, MIT, published to npm on 2026-12-06 |
| Tarball | `https://registry.npmjs.org/js-yaml/-/js-yaml-5.5.1.tgz` |
| Tarball integrity | `sha512-yGfcrUmqLe9gF2XWYmoS05HHltnn8w+OW/F7EYBUXXTnqTRjOcliEcSQ/K4joI5ioKhwkAemxHAnxMNuwT5JLg==` |
| File in the tarball | `package/dist/browser/js-yaml.umd.min.js` |
| File SHA-256 | `ea3e32e3c3f165430d6bbc3daf8ea8ab3f5dc7038847243925b3f40305bc7736` |
| License | `vendor/js-yaml.LICENSE`, copied from the tarball |

The test suite fails if the vendored file's SHA-256 differs from the value above.
