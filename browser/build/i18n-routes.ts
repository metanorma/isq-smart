import { readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AstroIntegration } from 'astro'

export interface LocaleRoute {
  pattern: string
  entrypoint: string
}

const SKIP_FILES = new Set(['404.astro'])

export function frenchPatternForFile(relativePath: string): string | null {
  const name = relativePath.split(/[\\/]/).pop() ?? ''
  if (!name.endsWith('.astro') || SKIP_FILES.has(name)) return null
  if (relativePath.split(/[\\/]/).includes('fr')) return null
  let pattern = relativePath.replace(/\\/g, '/').replace(/\.astro$/, '')
  pattern = pattern.replace(/(^|\/)index$/, '')
  pattern = pattern ? `/${pattern}` : ''
  return pattern === '' ? '/fr' : `/fr${pattern}`
}

function walk(dir: string, root: string, out: LocaleRoute[]): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const info = statSync(path)
    if (info.isDirectory()) {
      if (name === 'fr') continue
      walk(path, root, out)
      continue
    }
    const rel = relative(root, path).split(sep).join('/')
    const frPattern = frenchPatternForFile(rel)
    if (!frPattern) continue
    out.push({ pattern: frPattern, entrypoint: `./${relative(join(root, '..', '..'), path).split(sep).join('/')}` })
  }
}

/** Build the list of /fr mirror routes from the source page directory. */
export function collectFrenchRoutes(pagesDir: string): LocaleRoute[] {
  const routes: LocaleRoute[] = []
  walk(pagesDir, pagesDir, routes)
  return routes.sort((a, b) => a.pattern.localeCompare(b.pattern))
}

export function i18nRoutesIntegration(): AstroIntegration {
  return {
    name: 'isq-i18n-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute, config }) => {
        const pagesDir = fileURLToPath(new URL('./src/pages', config.root))
        for (const route of collectFrenchRoutes(pagesDir)) {
          injectRoute({ pattern: route.pattern, entrypoint: route.entrypoint, prerender: true })
        }
      },
    },
  }
}
