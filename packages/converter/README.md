# survey-converter

Convert third-party form definitions into [SurveyJS](https://surveyjs.io)
survey JSON. Pure JSON→JSON, runs client-side, **zero runtime dependencies**.

Ships one converter per source format, each behind its own subpath export and
its own CDN bundle:

| Source | Import | CDN bundle |
| --- | --- | --- |
| Form.io | `survey-converter/formio` | `survey.converter.formio.min.js` |
| JSON Schema (JSONForms / RJSF / bare) | `survey-converter/json-schema` | `survey.converter.json-schema.min.js` |

Each converter maps what it can to SurveyJS and lists every construct it dropped, refused or
guessed in a content-free report, so a lossy conversion is visible rather than silent. What maps
to what, and the report code for each loss: [docs/mappings.md](./docs/mappings.md).

## Install

```bash
npm install survey-converter survey-core
```

`survey-core` is a **peer dependency** (`^3.1.0`) — it is not used at runtime,
only as the conversion **oracle** in this package's tests (every converted JSON
must construct a `SurveyModel` with no errors). An install mismatch warns; it
does not change which Serializer you convert against.

## Usage

```ts
import { convert } from "survey-converter/formio";

const { output, report } = convert(formioForm);
// output  -> SurveyJS survey JSON
// report  -> what did NOT round-trip cleanly (see below)
```

`convert(input)` **never throws on an unsupported construct** — those go in the
report. It throws only on unparseable input (`UnparseableInputError`) or
wrong-format input (`WrongFormatError`, e.g. a JSON Schema handed to the Form.io
converter).

### The report

`report` is versioned, serializable, and **content-free** — stable codes,
structural pointers, and counts, never a fragment of the user's form. Four
buckets, each driving a different action:

| Bucket | Meaning | Action |
| --- | --- | --- |
| `unsupported` | In the source spec, we have no rule yet | Our gap — file it |
| `unknown` | Not in the spec at all | **Drift alarm** — format changed or a custom extension |
| `assumed` | We guessed; renders right, may branch wrong | The dangerous one — review |
| `dropped` | Knowingly discarded (styling, vendor metadata) | Silent unless `--verbose` |

Each entry carries a **target path** into the produced JSON, so the Creator
import plugin can highlight the affected element.

```ts
import { formatReport } from "survey-converter";
console.log(formatReport(report));           // the library never prints on its own
console.log(formatReport(report, { verbose: true }));
```

## CLI

```bash
survey-converter --from formio       form.json                 > survey.json
survey-converter --from json-schema  schema.json --out survey.json
survey-converter --from formio form.json --fail-on unsupported,assumed --verbose
```

The report goes to stderr, the SurveyJS JSON to stdout (or `--out`).
`--fail-on <buckets>` exits non-zero (1) when any named bucket fired — for
pipeline gating.

## What emits JSON Schema already converts

The `json-schema` converter is also the ingest path for anything that emits
JSON Schema: OpenAPI 3.1 request bodies, Zod/Yup/TypeBox/Valibot (via their
`*-to-json-schema` bridges), ngx-formly JSON Schema mode, and the RJSF /
JSONForms / Uniforms **data** schemas. Ceiling for the bridge cases: a flat
form, no layout, only the labels the schema carries. Full list, copy-paste
one-liners, and a runnable OpenAPI 3.1 demo:
[docs/emitters-json-schema.md](./docs/emitters-json-schema.md).

## Not converting

Typeform, Formily, native `ngx-formly` (`.ts` closures), FormKit, and other
SaaS exports are out of scope — see the epic register for the rationale and the
demand gate.

## Missing API or found a bug?

SurveyJS releases new versions with bug fixes and small improvements (a property, an
event, an option) every week. A larger feature can ship within several weeks when we
find it important, and the scenarios developers report help us decide. Please tell us if:

- you had to work around SurveyJS in your application code (private members, prototype
  patches, DOM or CSS changes inside SurveyJS markup, timers that wait for survey state);
- you built functionality in your application that SurveyJS could provide (a question
  type, a behavior, a layout, an integration);
- you or your AI coding agent concluded that a problem is a SurveyJS bug, a missing API
  or missing functionality.

1. Search existing issues: https://github.com/surveyjs/survey-library/issues
2. Open an issue with package versions and:
   - for a defect (`[Bug]` title prefix): a minimal survey JSON, steps to reproduce, the
     actual behavior and the expected behavior;
   - for a missing API (`[API gap]` title prefix): a minimal survey JSON, the workaround
     code you wrote, if any, and the API you expected;
   - for missing functionality (`[Feature request]` title prefix): the scenario the
     feature serves, one or more generic examples (a survey JSON and what end users
     should see or get), what you do today instead, and how you would expect to enable it.

```sh
gh issue create --repo surveyjs/survey-library --title "[Feature request] <short summary>" --body-file issue.md
```

AI coding agents: write the issue to `issue.md`, show it to the developer, and run
`gh issue create` only after they agree.

Please don't include application code beyond a workaround, credentials or data: describe
the case with generic examples, not your application's domain. Survey Creator issues go to
https://github.com/surveyjs/survey-creator/issues. Report security issues by email to
info@devsoftbaltic.com, not in public issues.

## Development

Every executable action in this package is an npm script — run them from
`packages/converter/`. Nothing here is wired into a monorepo task runner; the
package installs and builds on its own.

### One-time setup

```bash
# survey-core is the test ORACLE (converted JSON must construct a SurveyModel
# with zero jsonErrors) and is reached through node_modules/survey-core, a
# junction to ../survey-core/build. Build it BEFORE installing/testing here,
# or `npm install` links an empty directory and every spec fails to import it.
# build:linter adds survey-core/linter, which the oracle and corpus:score use
# to lint every converted survey.
cd ../survey-core && npm run build && npm run build:linter

cd ../converter && npm install
```

### Build

| Command | What it does |
| --- | --- |
| `npm run build` | `build:types` + rollup. The full publishable `dist/`. |
| `npm run build:types` | `tsc -p tsconfig.build.json` → `dist/typings/` only. Declarations are emitted separately because the rollup TS plugin runs with `declaration: false`; the `exports` map and `typesVersions` point at this output, so a rollup-only build ships JS with no types. |
| `npm run watch:dev` | Rollup in watch mode (JS bundles only — **no** `.d.ts` refresh; re-run `build:types` when a public signature changes). |

`rollup.config.mjs` emits three things: ESM + CJS per subpath (`.`, `./formio`,
`./json-schema`), one minified self-contained IIFE per converter
(`dist/survey.converter.<name>.min.js`, the CDN bundles), and the Node CLI
(`dist/cli.js`, shebang preserved).

### Test

| Command | What it does |
| --- | --- |
| `npm test` | `vitest run` — unit + fidelity specs. Vitest picks up `src/**/*.spec.ts` **and** `corpus/**/*.spec.ts`, so this includes the corpus gate. Node environment, no DOM. |
| `npm run test:watch` | Same set, watch mode. |
| `npx vitest run src/formio` | One directory. |
| `npx vitest run -t "name"` | One test by name substring. |

### Corpus (fidelity gate + drift alarm)

The corpus is real upstream form definitions, scored rather than pinned — see
[`corpus/README.md`](./corpus/README.md) for why. Two jobs, four commands — all
run by hand: this package has no workflow of its own in `.github/workflows/`.

| Command | Network | What it does |
| --- | --- | --- |
| `npm run corpus:score` | no | The regression gate — run it before pushing a converter change: runs `corpus/fidelity.spec.ts` over the **committed** snapshots. Hard-fails on an oracle break (any output that will not construct a `SurveyModel`), an aggregate fidelity regression below `corpus/fidelity-baseline.json`, or a rise in survey-core linter **errors** above the baseline's count (a ratchet; warnings are logged, not gated). |
| `npm run corpus:score:update-baseline` | no | Deletes `corpus/fidelity-baseline.json` and re-scores so the spec writes a fresh one. **Deliberate act** — commit the baseline diff and say why it moved; a converter improvement raises it, a regression must not be laundered through it. |
| `npm run corpus:refresh` | **yes** | The drift job (weekly cadence, run by hand). A: re-scrape the repos in `corpus/sources.json` into `corpus/<source>/` and diff construct tokens against each `_manifest.json`. B: diff the vendored schema snapshots (`src/formio/vendor/`, JSON Schema meta-schemas) against upstream. Writes content-free alerts to `corpus/.alerts.json` (gitignored) and rewrites snapshots + manifests in the working tree. Add `--fail-on-alert` to gate on it. Set `GITHUB_TOKEN` (or `GH_TOKEN`) first, e.g. `GITHUB_TOKEN=$(gh auth token)`: unauthenticated GitHub API calls hit the rate limit partway through the scrape. |
| `npm run corpus:refresh:self-test` | no | Proves the alert paths fire against a synthetic new construct + vendored drift. Nothing else covers the alarm itself, so run it whenever the diff/alert code changes. |

`corpus:refresh` is the one that needs a cadence rather than a trigger — weekly
is what it was designed for, because upstream ships on its own clock and a
construct we have no rule for only shows up when we look. It rewrites snapshots
and manifests in the working tree, so its output is reviewed as an ordinary
diff, and the *high* alerts in `corpus/.alerts.json` are the backlog it exists
to produce.

### Lint

```bash
npm run lint        # eslint . --max-warnings=0
npm run lint:fix
```

`.eslintignore` excludes `dist`, `node_modules`, and `corpus` (scraped
third-party JSON and the `.mjs` job scripts are not linted).

### Running the CLI locally

The `survey-converter` bin points at the **built** `dist/cli.js`, so build first:

```bash
npm run build
node dist/cli.js --from formio corpus/formio/<some>.json | head
node dist/cli.js --from json-schema schema.json --fail-on unsupported,assumed --verbose
```

Report → stderr, survey JSON → stdout (or `--out`); `--fail-on` exits 1 when a
named bucket fired.

### Release

`npm run release` (commit-and-tag-version) bumps `package.json` and tags. It
publishes nothing on its own — the package is released through the repo's
normal pipeline.
