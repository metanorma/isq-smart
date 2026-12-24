import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { yamlDataPlugin } from './build/yaml-data-plugin'
import { ontologyDataPlugin } from './build/ontology-data-plugin'
import { distHygieneIntegration } from './build/distHygiene'
import { i18nRoutesIntegration } from './build/i18n-routes'
import { i18nHtmlIntegration } from './build/i18n-html'
import { resolveInformationModelDir } from './build/sduSmartPath'
import { BASE_PATH, SITE_URL } from './src/site.config'
import type { BuildPaths } from './build/types'

const here = import.meta.dirname
const repoRoot = resolve(here, '..')
const isoIec80000Dir = resolve(repoRoot, process.env.ISO_80000_DIR || 'iso-iec-80000')
const unitsdbDir = resolve(repoRoot, process.env.UNITSDB_DIR || 'unitsdb')
const sduSmartDir = resolve(repoRoot, process.env.SDU_SMART_DIR || 'sdu-smart')

const missingRepos: string[] = []
if (!existsSync(isoIec80000Dir)) missingRepos.push('metanorma/iso-iec-80000')
if (!existsSync(unitsdbDir)) missingRepos.push('unitsml/unitsdb')
if (!existsSync(sduSmartDir)) missingRepos.push('metanorma/sdu-smart')
if (missingRepos.length) {
  console.error(`\n[isq-smart] Missing data repos. Clone them into the repo root:\n`)
  for (const repo of missingRepos) console.error(`  git clone https://github.com/${repo}.git`)
  console.error(`\n  Or set env vars: ISO_80000_DIR, UNITSDB_DIR, SDU_SMART_DIR\n`)
  process.exit(1)
}

const paths: BuildPaths = {
  isoIec80000Dir,
  unitsdbDir,
  sduSmartDir,
  sourcesDir: resolve(isoIec80000Dir, 'sources'),
  datasetDir: resolve(isoIec80000Dir, 'sources/dataset'),
  generatedDir: resolve(here, 'src/data/generated'),
  ontologySrcDir: resolve(here, 'public/ontologies'),
  ontologyRefDir: resolveInformationModelDir(sduSmartDir),
}

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  output: 'static',
  integrations: [
    vue({ appEntrypoint: './src/vue-app.ts' }),
    mdx(),
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', fr: 'fr' } },
      serialize(item) {
        const links = item.links as { url: string; lang: string }[] | undefined
        const english = links?.find(link => link.lang === 'en')
        if (links && english && !links.some(link => link.lang === 'x-default')) {
          item.links = [...links, { url: english.url, lang: 'x-default' }]
        }
        return item
      },
    }),
    distHygieneIntegration(),
    i18nRoutesIntegration(),
    i18nHtmlIntegration(),
  ],
  vite: {
    plugins: [tailwindcss(), yamlDataPlugin(paths), ontologyDataPlugin(paths)],
    ssr: {
      external: ['@plurimath/plurimath'],
    },
    optimizeDeps: {
      exclude: ['@plurimath/plurimath'],
    },
  },
})
