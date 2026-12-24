import { config } from '@vue/test-utils'
import { t } from '../i18n/index'

config.global.mocks = {
  ...config.global.mocks,
  $t: (key: string) => t(key),
}
