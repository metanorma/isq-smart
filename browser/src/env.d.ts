/// <reference types="astro/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}

declare namespace App {
  interface Locals {
    locale: import('./i18n/locale').Locale
  }
}
