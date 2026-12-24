import type { App } from 'vue'
import { t } from './i18n/index'
import { getRequestLocale } from './i18n/locale'

export default (app: App): void => {
  app.config.globalProperties.$t = (key: string): string => t(key, getRequestLocale())
}
