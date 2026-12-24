import { PathResolver } from './PathResolver'
import { getRequestLocale, localizeAssetPath, type Locale } from '../i18n/locale'

export function asset(path: string, locale: Locale = getRequestLocale()): string {
  return PathResolver.default.resolve(localizeAssetPath(path, locale))
}
