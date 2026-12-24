# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Purpose

This repo produces the **ISQ Browser** — a static site for browsing the ISO 80000 & IEC 80000 series of quantities, units, and mathematical notation.

## Naming Convention: ISO 80000 & IEC 80000

The 80000 series is **NOT** published as "ISO/IEC 80000". Individual parts are published separately by ISO or IEC. Use one of these forms:

- **"ISO 80000 & IEC 80000"** — when referring to the full series
- **"ISO|IEC 80000 series"** — when referring to the series as a collective
- **"ISQ"** — short form for the International System of Quantities
- **"ISO 80000-{part}"** or **"IEC 80000-{part}"** — when citing a specific part (use the actual publisher)

**NEVER** use:
- "ISO/IEC 80000" — this implies a dual-logo publication, which is incorrect
- Bare "80000" without prefix — always say "ISO 80000" or "IEC 80000" or "the ISO 80000 & IEC 80000 series"

The Ruby gems live in their own repositories:
- **sdu-smart** — https://github.com/metanorma/sdu-smart (`SduSmart` module)
- **isq** — https://github.com/metanorma/isq (`Isq` module)

## Repository Layout

| Directory | Description |
|---|---|
| `browser/` | Astro 7 + Vue 3 (islands) + TypeScript + Tailwind CSS v4 static site |
| `browser/build/` | Build-time data pipeline: the two Vite plugins and their `stages/` |
| `browser/public/ontologies/` | ISQ domain ontology layer (`isq.ttl`, shapes, examples) |
| `browser/public/exports/` | Pre-generated RDF downloads (TTL/JSON-LD) |
| `bin/` | Dev scripts: `bin/check` (type check), `bin/dev`, `bin/build` |
| `docs/adr/` | Architecture decision records (e.g. Pendrill concept hierarchy) |

## Commands

Run from `browser/` (CI uses Node 24; `.nvmrc` pins 24):

```bash
npm run dev          # Astro dev server → http://localhost:4321
npm run build        # astro build → browser/dist/
npm run build:check  # astro build && tsc type check
npm run check        # astro sync && tsc --noEmit --runExternalCode (app + build + tests)
npm run lint         # Biome lint
npm test             # vitest run
npm run test:e2e     # Playwright E2E + axe checks against built dist/ (build first)
npx vitest run src/data/__tests__/urn.test.ts    # single test file
npx vitest run -t "some test name"               # single test by name
bin/check            # from repo root: type check (astro sync + tsc)
```

`npm run dev` / `npm run build` automatically run three npm pre-scripts:
- `scripts/generate-messages.mjs` compiles `src/i18n/messages.yaml` → `src/i18n/messages.ts`. Edit the YAML, never the generated TS.
- `scripts/render-math.mjs` pre-renders AsciiMath formulas from the YAML dataset to MathML/LaTeX in `src/data/generated/math-cache.json` (skipped when newer than sources).
- `scripts/render-asciidoc.mjs` parses all dataset def/remarks fields with Ceradoc (`ceradoc` devDependency, batched `parseToCore`) into a content-hash-keyed CoreModel cache in `src/data/generated/asciidoc-cache.ts` (skipped when dataset sources/versions are unchanged). `src/data/asciidoc.ts` walks the cached CoreModel to HTML at build time; `src/data/asciidocInline.ts` is the cache-free inline renderer used by client-safe modules. Ceradoc must stay out of client bundles.

Tests use Vitest + happy-dom (`browser/vitest.config.ts`) and cover `src/**/__tests__/*.test.ts` and `build/__tests__/*.test.ts`. Playwright tests in `browser/tests/e2e/` cover smoke flows and axe accessibility checks against a built `dist/`.

CI: `.github/workflows/build.yml` runs lint, build, type-check, unit tests and E2E/axe tests on pull requests; `deploy.yml` runs the same checks, builds once, and publishes `browser/dist/` to GitHub Pages on push to `main`.

## External Data Repos

The browser reads raw data files from three GitHub repos at build time. Clone or symlink them inside this repo:

```bash
cd isq-smart
git clone https://github.com/metanorma/iso-iec-80000.git    # YAML source data (private)
git clone https://github.com/unitsml/unitsdb.git             # UnitsML units/dimensions
git clone https://github.com/metanorma/sdu-smart.git         # SmartSDU TTL (ontology browser)
```

Paths are configurable via env vars (defaults assume these directories exist at repo root):

| Env var | Default | Source | Read from |
|---|---|---|---|
| `ISO_80000_DIR` | `iso-iec-80000` | `metanorma/iso-iec-80000` | `sources/dataset/*.yaml` |
| `UNITSDB_DIR` | `unitsdb` | `unitsml/unitsdb` | `*.yaml` |
| `SDU_SMART_DIR` | `sdu-smart` | `metanorma/sdu-smart` | `reference-docs/.../information_model/` |

CI checks out all three repos as workspace subdirectories (sdu-smart is sparse-checked to `reference-docs`).

**Read-only consumer rule:** these three repos are immutable inputs. Never modify them and never propose PRs to them. Any ontology term, class, or property this site needs is modelled in this repo's own layer: `browser/public/ontologies/isq.ttl` (plus `isq.shacl.ttl`, `isq-examples.ttl`), subclassing or referencing upstream terms.

## Browser Architecture

- **Framework**: Astro 7 with static output and file-based routing in `src/pages/` — `.astro` pages and some `.mdx` prose pages. No client-side router. Vue 3 components are hydrated islands for interactive parts only; plain `.astro` markup ships no JS.
- **Base path**: `base: '/isq-smart/'` in `astro.config.ts` (GitHub Pages). Build internal links with `asset()` from `src/lib/PathResolver.ts`; never hardcode root-relative paths. `src/site.config.ts` is the single source for `SITE_URL` and `EXCLUDED_PARTS` (parts omitted from build and runtime).
- **Build-time data pipeline**: `browser/build/` has two Vite plugins sharing one `BuildContext` (`build/buildContext.ts`):
  - `yaml-data-plugin.ts` runs the ordered stages in `build/stages/` (load-entries, parts, units, dimensions, xrefs, documents, kinds, hierarchy, entities, concept-links) over the YAML datasets.
  - `ontology-data-plugin.ts` + `ontology-extract.ts` parse the Turtle files (sdu-smart core ontology, SHACL shapes, taxonomies, plus `public/ontologies/isq*.ttl`) with n3.
  Both write TypeScript modules into `src/data/generated/` (gitignored, ~50 modules): regenerated on every build, cached in dev after first run. Astro pages read them in frontmatter at build time → static HTML.
- **Data layer**: `src/data/` holds runtime models over the generated modules (`PartRegistry`, `EntryModel`, `DataLoader`, `ontologyConfig`, `ontologyViewModel`, serializers, `urn`). `src/lib/` holds cross-cutting helpers (nav, search, accents, RDF/Turtle writing).
- **Ontology**: two layers — SmartSDU core (`smart:` prefix, from sdu-smart TTL) and the ISQ domain (`isq:`, from `public/ontologies/isq.ttl`). `src/data/ontologyConfig.ts` is the single source of truth for namespaces and class/property qnames; `src/composables/useOntology.ts` provides qname lookup; `OntologyPanelLayout.vue` renders the shared panels. Concept model: `docs/adr/001-pendrill-concept-hierarchy.md`.
- **i18n (EN/FR)**: UI strings live in `src/i18n/messages.yaml` (compiled to `messages.ts`). `/fr/...` pages are real static routes injected from `src/pages` at the same URLs by `build/i18n-routes.ts`; middleware (`src/middleware.ts`) exposes the request locale through `AsyncLocalStorage`, so `asset()` localizes page links automatically while leaving assets/RDF exports untouched. `BaseLayout` emits `lang`, localized canonical/OG metadata and `hreflang` alternates; `build/i18n-html.ts` applies the shared message catalog to built French HTML; Vue components use `$t` registered in `src/vue-app.ts`; `LanguageSwitcher` navigates between locale route pairs (no in-place page swap). Dataset/French names and part metadata are rendered locale-aware. Server-side helpers `t()`/`tMap()` live in `src/i18n/index.ts`; dataset entries carry `en`/`fr` text directly.
- **Navigation / routes**: `src/lib/nav.ts` defines the header — core links (`Quantities`, `Math`, `Units`) plus an `Explore` group with `Learn` and `Services` sections. Main routes: `/quantities`, `/kinds`, `/math`, `/units`, `/dimensions`, `/ontology`, `/documents`, `/presentations`, `/methodology`, `/about`, `/reference`, `/terminology`.

### RDF exports

Two mechanisms:

- `*.jsonld.ts` / `*.ttl.ts` endpoint files next to page routes (e.g. `quantities/part-[part]/[id].jsonld.ts`, `ontology/full.ttl.ts`) emit per-entry JSON-LD and Turtle at build time. Helpers: `src/data/TurtleSerializer.ts`, `JsonLdSerializer.ts`, `src/lib/rdf.ts`, `turtle-writer.ts`.
- `public/exports/` holds pre-generated RDF files produced by the `rake export:all` task in the isq gem. These are **downloadable files only** — the browser does not consume them at build or runtime.
