# ISQ Browser

A static site for browsing the **ISO 80000 & IEC 80000** series of international standards — quantities, units of measurement, and mathematical notation.

Built with **Astro 7** (file-based routing, static output) and **Vue 3** islands for interactive components. All data is compiled at build time from YAML and Turtle sources.

## Naming Convention

The 80000 series is **NOT** published as "ISO/IEC 80000". Individual parts are published separately by ISO or IEC. Use one of these forms:

- **"ISO 80000 & IEC 80000"** — when referring to the full series
- **"ISO|IEC 80000 series"** — when referring to the series as a collective
- **"ISQ"** — short form for the International System of Quantities
- **"ISO 80000-{part}"** or **"IEC 80000-{part}"** — when citing a specific part (use the actual publisher)

**NEVER** use "ISO/IEC 80000" (implies a dual-logo publication, which is incorrect) or bare "80000" without a prefix.

## Quick start

```bash
npm install
npm run dev        # → http://localhost:4321
```

The Astro dev server auto-generates TypeScript data modules from YAML/Turtle sources on first start. Subsequent starts use the cached output.

## Prerequisites

- **Node.js** >= 22 (`.nvmrc` pins 24; tested with 24.x)
- **npm** >= 9

External data repos must be cloned at the repo root (or configured via env vars):

```bash
git clone https://github.com/metanorma/iso-iec-80000.git    # YAML source data
git clone https://github.com/unitsml/unitsdb.git             # UnitsML units/dimensions
git clone https://github.com/metanorma/sdu-smart.git         # SmartSDU TTL (ontology)
```

| Env var | Default | Source |
|---------|---------|--------|
| `ISO_80000_DIR` | `iso-iec-80000` | `metanorma/iso-iec-80000` |
| `UNITSDB_DIR` | `unitsdb` | `unitsml/unitsdb` |
| `SDU_SMART_DIR` | `sdu-smart` | `metanorma/sdu-smart` |

### Pinned CI data inputs

CI checks out the three data repositories at pinned commits (kept in sync across `.github/workflows/build.yml`, `deploy.yml`, and `link-check.yml`):

| Repository | Pinned commit |
|------------|---------------|
| `metanorma/iso-iec-80000` | `c26e316bab5b1561c0ccbb93be9249a985db3df6` |
| `unitsml/unitsdb` | `2b460e97dba8690cc65964599e1f68c01bbdd3b1` |
| `metanorma/sdu-smart` | `f01a626a1166eba3ff01fef5095b84818b4415ca` |

To update the data inputs, update these three `ref:` values in all three workflows, run `npm run build && npm test`, and merge through the normal PR flow. Checkouts use `persist-credentials: false`; CI verifies no Git credentials are persisted before running repository scripts.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Astro dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run build:check` | Build + `tsc` type-checking |
| `npm run check` | Type-check only (`astro sync` + `tsc --noEmit --runExternalCode`) |
| `npm run lint` | Biome lint |
| `npm run preview` | Serve the production build locally |
| `npm run validate:bilingual` | Validate EN/FR symmetry in the YAML dataset |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright E2E + axe accessibility + visual snapshot tests against `dist/` (build first; install Chromium once with `npx playwright install chromium`) |

For type-checking alone:

```bash
npm run check
```

## Architecture

### Stack

- **Astro 7** — host framework, file-based routing, static output
- **Vue 3** — interactive islands only (via `@astrojs/vue`)
- **Tailwind CSS 4** — via `@tailwindcss/vite`
- **Vite 8** — bundled with Astro

### Data pipeline

```
iso-iec-80000/sources/dataset/*.yaml     ─┐
unitsdb/*.yaml                            ─┤→ Vite plugins → src/data/generated/*.ts
sdu-smart/reference-docs/*.ttl            ─┤
public/ontologies/*.ttl                   ─┘
```

Two Vite plugins (`yaml-data`, `ontology-data`) read source files and generate ~50 TypeScript modules:
- `part-*.ts` — per-part entry data
- `meta.ts` — part metadata (titles, descriptions, icons)
- `domain-index.ts` — lightweight entry summaries for listing pages
- `unitsdb.ts` — UnitsML unit database
- `physical-dimensions.ts` — dimension vectors and quantity cross-references
- `ontology.ts` — parsed OWL ontology entities from Turtle files
- `iso80000.ts` — document/clause/term structure from SHACL ontology
- `symbol-cache.ts` — rendered MathML for entry/unit symbols

Prebuild scripts run before `dev`/`build`: `scripts/generate-messages.mjs` compiles i18n YAML to TypeScript, `scripts/render-math.mjs` pre-renders Plurimath MathML/LaTeX into `math-cache.json`, and `scripts/render-asciidoc.mjs` parses def/remarks fields with Ceradoc into `asciidoc-cache.ts`.

### Localization (EN/FR)

English is the default locale; French pages live at the same paths under `/fr/`.

- `src/i18n/messages.yaml` is the single UI string catalog, compiled to `src/i18n/messages.ts`.
- `build/i18n-routes.ts` injects `/fr/...` mirror routes from the `.astro` page tree automatically.
- `src/middleware.ts` stores the request locale in `AsyncLocalStorage`; `asset()` prefixes page links for French requests while leaving images, decks, ontology files and RDF exports untouched.
- `BaseLayout` sets `<html lang>`, canonical/OG metadata and `en`/`fr`/`x-default` `hreflang` alternates; `src/layouts/MdxLayout.astro` localizes MDX page metadata.
- `build/i18n-html.ts` translates built French HTML from the same catalog (streaming pass, no DOM parser); Vue islands use `$t` registered in `src/vue-app.ts` so SSR and hydration agree.
- Dataset names, definitions, units, dimensions and part metadata are rendered in the active locale; `LanguageSwitcher` navigates between locale route pairs instead of translating in place.

### Routing (file-based, no client-side router)

| Route | Page |
|-------|------|
| `/` | Home — overview with domain cards and stats |
| `/quantities` | Quantities domain — all quantity entries |
| `/quantities/part-{part}` | Part listing |
| `/quantities/part-{part}/{id}` | Entry detail |
| `/math` | Math domain |
| `/units` | Units browser (UnitsML-based) |
| `/units/{slug}` | Unit detail |
| `/dimensions` | Dimensional analysis browser |
| `/documents` | Publications listing |
| `/ontology` | OWL ontology browser |
| `/reference` | Technical reference (URNs, identifiers) |
| `/about` | Project background |

### Source directories

```
src/
  layouts/        BaseLayout.astro, DefaultLayout.astro
  pages/          Astro page templates (file-based routing)
  components/     Vue islands (interactive) + .astro components (static)
  composables/    Vue composables (useTheme, useSearch, useAccent)
  lib/            Shared utilities (asset, nav, animations, rdf)
  data/           Data layer (PartRegistry, EntryModel, DataLoader, urn, citation)
    generated/    Auto-generated TypeScript data (gitignored)
  styles/         Tailwind CSS v4 theme
```

### Vue islands

Pages are native `.astro` templates with data fetched in frontmatter. Vue components are used as hydrated islands with `client:load`, `client:idle`, or `client:visible` directives. Static content is server-rendered — no JavaScript shipped for non-interactive parts.

## Deployment

The build produces a fully static multi-page site in `dist/`:

```bash
npm run build
# dist/ contains 3,487 static HTML pages + assets
```

### GitHub Pages

Production is `https://metanorma.github.io/isq-smart/`; both the origin (`SITE_URL`) and base path (`BASE_PATH`) are configured in `src/site.config.ts` and imported by `astro.config.ts`. In dev, the base path is `/` for convenience.

### Any static host

Upload the contents of `dist/`. No SPA fallback needed — each route is a separate `.html` file.

## RDF exports

The complete current dataset is generated at build time:

- `/datasets/iso80000-all.jsonld` and `/datasets/iso80000-all.ttl` — all entries with semantic links, generated by `buildDatasetJsonLd` / `buildDatasetTurtle`.
- Per-entry `.jsonld` / `.ttl` endpoints and `ontology/full.ttl` are generated on the same graph writer.
- `/ontologies/isq-context.jsonld` is the published JSON-LD context.

`public/exports/` is a preserved historical snapshot from the Ruby rake task; it is no longer linked from Reference and is retired from `dist` during the build (`removeLegacyExportsDir`). Keep the source archive but do not publish it.
