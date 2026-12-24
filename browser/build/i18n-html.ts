import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AstroIntegration } from 'astro'
import { messages } from '../src/i18n/messages'
import { MessageLookup } from '../src/i18n/MessageLookup'
import { buildTextMatcher } from '../src/i18n/TextMatcher'
import { FRA } from '../src/i18n/Language'
import { isLocalizablePagePath, localizePath } from '../src/i18n/locale'
import { BASE_PATH } from '../src/site.config'

const lookup = new MessageLookup(messages as unknown as Record<'en' | 'fr', Record<string, unknown>>)
const matcher = buildTextMatcher(messages as unknown as Record<string, unknown>)

const META_TRANSLATE_KEYS: Record<string, string[]> = {
  name: ['description'],
  property: ['og:description'],
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
])

const SKIP_TEXT_TAGS = new Set(['script', 'style', 'pre', 'code', 'kbd', 'input', 'textarea'])
const RAW_TEXT_TAGS = new Set(['script', 'style', 'textarea'])

const ATTR_TRANSLATIONS: [string, string][] = [
  ['data-i18n-placeholder', 'placeholder'],
  ['data-i18n-aria-label', 'aria-label'],
  ['data-i18n-title', 'title'],
]

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

function decodeAttr(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function parseAttrs(tag: string): Map<string, string> {
  const attrs = new Map<string, string>()
  const inner = tag.replace(/^<[^\s/>]+/, '').replace(/\/?>$/, '')
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g
  let match: RegExpExecArray | null
  while ((match = re.exec(inner)) !== null) {
    const name = match[1]!.toLowerCase()
    const raw = match[2] ?? match[3] ?? match[4] ?? ''
    attrs.set(name, decodeAttr(raw))
  }
  return attrs
}

function setAttr(tag: string, name: string, value: string): string {
  const escaped = escapeAttr(value)
  const pattern = new RegExp(`(\\s${name}\\s*=\\s*)(?:"[^"]*"|'[^']*'|[^\\s>]+)`, 'i')
  if (pattern.test(tag)) return tag.replace(pattern, (_, prefix: string) => `${prefix}"${escaped}"`)
  return tag.replace(/\s*(\/?>)$/, (_, end: string) => ` ${name}="${escaped}"${end}`)
}

function findTagEnd(html: string, start: number): number {
  let quote = ''
  for (let i = start; i < html.length; i++) {
    const ch = html[i]
    if (quote) {
      if (ch === quote) quote = ''
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (ch === '>') {
      return i
    }
  }
  return -1
}

function resolveMessage(key: string): string | undefined {
  const value = lookup.resolve(FRA, key)
  return value === key ? undefined : value
}

function localizeMessageHtml(html: string, base: string): string {
  const bareBase = base.endsWith('/') ? base.slice(0, -1) : base
  const normalized = base === '/isq-smart/' ? html : html.replaceAll('/isq-smart/', base)
  return normalized.replace(/(href|src)=(["'])([^"']+)\2/g, (match, attr: string, quote: string, rawUrl: string) => {
    if (!rawUrl.startsWith(`${bareBase}/`)) return match
    const path = rawUrl.slice(bareBase.length)
    if (!isLocalizablePagePath(path)) return match
    return `${attr}=${quote}${bareBase}${localizePath(path, 'fr')}${quote}`
  })
}

interface Frame {
  tag: string
  skip: boolean
  replaceStart?: number
  replacement?: string
}

interface TranslateOptions {
  base?: string
}

/** Deterministic streaming HTML translator for built French pages. */
export function translateHtml(html: string, options: TranslateOptions = {}): string {
  const base = options.base ?? BASE_PATH
  let out = ''
  let i = 0
  const stack: Frame[] = []

  const currentSkip = (): boolean => stack.length > 0 && stack[stack.length - 1]!.skip

  while (i < html.length) {
    if (html[i] !== '<') {
      const next = html.indexOf('<', i)
      const end = next === -1 ? html.length : next
      const text = html.slice(i, end)
      if (!currentSkip()) {
        const translated = matcher.translateText(text, FRA)
        out += translated === null ? text : escapeText(translated)
      } else {
        out += text
      }
      i = end
      continue
    }

    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4)
      const stop = end === -1 ? html.length : end + 3
      out += html.slice(i, stop)
      i = stop
      continue
    }

    if (html[i + 1] === '!' || html[i + 1] === '?') {
      const end = findTagEnd(html, i + 2)
      const stop = end === -1 ? html.length : end + 1
      out += html.slice(i, stop)
      i = stop
      continue
    }

    if (html[i + 1] === '/') {
      const end = findTagEnd(html, i + 2)
      if (end === -1) {
        out += html.slice(i)
        break
      }
      const closing = html.slice(i, end + 1)
      const tagName = closing.slice(2).replace(/>$/, '').trim().toLowerCase()
      let frame = stack.pop()
      while (frame && frame.tag !== tagName) frame = stack.pop()
      if (frame?.replaceStart !== undefined) {
        out = out.slice(0, frame.replaceStart) + (frame.replacement ?? '')
      }
      out += closing
      i = end + 1
      continue
    }

    const end = findTagEnd(html, i + 1)
    if (end === -1) {
      out += html.slice(i)
      break
    }
    let tag = html.slice(i, end + 1)
    const tagName = tag.match(/^<([^\s/>]+)/)?.[1]?.toLowerCase() ?? ''
    const selfClosing = /\/>$/.test(tag) || VOID_TAGS.has(tagName)
    const attrs = parseAttrs(tag)

    for (const [i18nAttr, targetAttr] of ATTR_TRANSLATIONS) {
      const key = attrs.get(i18nAttr)
      if (!key) continue
      const translated = resolveMessage(key)
      if (translated !== undefined) tag = setAttr(tag, targetAttr, translated)
    }

    if (tagName === 'meta') {
      const keyAttr = attrs.get('name') ?? attrs.get('property')
      if (keyAttr && (META_TRANSLATE_KEYS.name.includes(keyAttr) || META_TRANSLATE_KEYS.property.includes(keyAttr))) {
        const content = attrs.get('content')
        if (content) {
          const translated = matcher.translateText(content, FRA)
          if (translated !== null) tag = setAttr(tag, 'content', translated)
        }
      }
    }

    const parentSkip = currentSkip()
    const lang = attrs.get('lang')?.toLowerCase()
    const skipSelf = parentSkip || SKIP_TEXT_TAGS.has(tagName) || (!!lang && !lang.startsWith('fr'))

    out += tag
    i = end + 1

    if (RAW_TEXT_TAGS.has(tagName) && !selfClosing) {
      const closeRe = new RegExp(`</${tagName}\\s*>`, 'i')
      const rest = html.slice(i)
      const match = closeRe.exec(rest)
      if (!match) {
        out += rest
        i = html.length
        continue
      }
      const rawEnd = i + match.index + match[0].length
      out += html.slice(i, rawEnd)
      i = rawEnd
      continue
    }

    if (selfClosing) continue

    const htmlAttr = attrs.get('data-i18n-html')
    const i18nKey = attrs.get('data-i18n') || (htmlAttr && htmlAttr !== 'true' ? htmlAttr : undefined)
    let frame: Frame = { tag: tagName, skip: skipSelf }
    if (!parentSkip && i18nKey) {
      const translated = resolveMessage(i18nKey)
      if (translated !== undefined) {
        const isHtml = attrs.has('data-i18n-html')
        const content = isHtml ? localizeMessageHtml(translated, base) : escapeText(translated)
        frame = { tag: tagName, skip: true, replaceStart: out.length, replacement: content }
      }
    }
    stack.push(frame)
  }

  return out
}


function walkHtml(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const info = statSync(path)
    if (info.isDirectory()) walkHtml(path, out)
    else if (name.endsWith('.html')) out.push(path)
  }
}

export function localizeFrenchOutput(distDir: string, base = BASE_PATH): number {
  const frDir = join(distDir, 'fr')
  if (!existsSync(frDir)) return 0
  const files: string[] = []
  walkHtml(frDir, files)
  for (const file of files) {
    const html = readFileSync(file, 'utf-8')
    writeFileSync(file, translateHtml(html, { base }), 'utf-8')
  }
  return files.length
}

export function i18nHtmlIntegration(): AstroIntegration {
  return {
    name: 'isq-i18n-html',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const distDir = fileURLToPath(dir)
        const started = Date.now()
        const count = localizeFrenchOutput(distDir)
        logger.info(`Localized ${count} French page(s) in ${((Date.now() - started) / 1000).toFixed(1)}s`)
      },
    },
  }
}
