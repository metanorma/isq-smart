<script setup lang="ts">
import BackToTop from './BackToTop.vue'
import AppToast from './AppToast.vue'
import GlobalSearch from './GlobalSearch.vue'
import SearchHint from './SearchHint.vue'
</script>

<template>
  <div class="contents" role="region" aria-label="Page tools" data-i18n-aria-label="ui.page_tools">
    <BackToTop />
    <AppToast />
    <GlobalSearch />
    <SearchHint />
  </div>
</template>
