import { defineMiddleware } from 'astro:middleware'
import { AsyncLocalStorage } from 'node:async_hooks'
import { localeFromPath, setServerLocaleStore, type Locale } from './i18n/locale'

const storage = new AsyncLocalStorage<Locale>()
setServerLocaleStore(storage)

export const onRequest = defineMiddleware((context, next) => {
  const locale = localeFromPath(context.url.pathname)
  context.locals.locale = locale
  return storage.run(locale, () => next())
})
