<script setup lang="ts">
import LanguageSwitcher from './LanguageSwitcher.vue'
import ThemeToggle from './ThemeToggle.vue'
import MobileNav from './MobileNav.vue'
import type { Lang } from '../i18n/client'

defineProps<{
  locale: Lang
  links: readonly { to: string; label: string; i18nKey?: string }[]
  activePath: string
}>()
</script>

<template>
  <div class="flex items-center gap-1">
    <LanguageSwitcher :locale="locale" />
    <ThemeToggle />
    <MobileNav :links="links" :active-path="activePath" />
  </div>
</template>
