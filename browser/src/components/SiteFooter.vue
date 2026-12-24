<script setup lang="ts">
import { asset } from '../lib/asset'
</script>

<template>
  <footer class="mt-auto relative bg-brand-950">
    <div class="h-px bg-gradient-to-r from-transparent via-brand-500/30 to-transparent" />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <!-- Brand -->
        <div class="lg:col-span-1">
          <div class="flex items-center gap-2 mb-4">
            <span class="text-white/60 text-sm font-semibold tracking-tight">{{ $t('page.home.title') }}</span>
          </div>
          <p class="text-xs text-white/60 leading-relaxed max-w-xs" data-i18n="footer.brand_desc">{{ $t('footer.brand_desc') }}</p>
        </div>

        <!-- Domains -->
        <div>
          <h3 class="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3" data-i18n="footer.browse">{{ $t('footer.browse') }}</h3>
          <ul class="space-y-2 text-xs">
            <li><a :href="asset('/quantities')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.quantities_units">{{ $t('footer.quantities_units') }}</a></li>
            <li><a :href="asset('/math')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.math_notation">{{ $t('footer.math_notation') }}</a></li>
            <li><a :href="asset('/units')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.units_db">{{ $t('footer.units_db') }}</a></li>
            <li><a :href="asset('/dimensions')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.dimensions">{{ $t('footer.dimensions') }}</a></li>
            <li><a :href="asset('/kinds')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="nav.kinds">{{ $t('nav.kinds') }}</a></li>
            <li><a :href="asset('/terminology')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="nav_item.terminology">{{ $t('nav_item.terminology') }}</a></li>
            <li><a :href="asset('/about')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.about_standard">{{ $t('footer.about_standard') }}</a></li>
            <li><a :href="asset('/methodology')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="nav_item.methodology">{{ $t('nav_item.methodology') }}</a></li>
            <li><a :href="asset('/reference')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.api_reference">{{ $t('footer.api_reference') }}</a></li>
            <li><a :href="asset('/presentations')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.presentations">{{ $t('footer.presentations') }}</a></li>
          </ul>
        </div>

        <!-- Linked Data -->
        <div>
          <h3 class="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3" data-i18n="footer.linked_data">{{ $t('footer.linked_data') }}</h3>
          <ul class="space-y-2 text-xs">
            <li><a href="https://unitsml.org" class="text-white/60 hover:text-brand-300 transition-colors" target="_blank" rel="noopener">UnitsML.org</a></li>
            <li><a href="https://unitsml.org/unitsdb" class="text-white/60 hover:text-brand-300 transition-colors" target="_blank" rel="noopener">UnitsDB</a></li>
            <li><a :href="asset('/reference/urn-patterns')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.urn_identifiers">{{ $t('footer.urn_identifiers') }}</a></li>
            <li><a :href="asset('/ontology')" class="text-white/60 hover:text-brand-300 transition-colors" data-i18n="footer.jsonld_rdf">{{ $t('footer.jsonld_rdf') }}</a></li>
          </ul>
        </div>

        <!-- Vocabulary preview -->
        <div>
          <h3 class="text-xs font-semibold text-white/60 uppercase tracking-wider mb-3" data-i18n="footer.vocabulary">{{ $t('footer.vocabulary') }}</h3>
          <div class="p-3 rounded-lg bg-white/[0.04] border border-white/[0.06] font-mono text-xs leading-relaxed text-white/60 overflow-hidden">
            <pre tabindex="0" aria-label="Vocabulary preview" data-i18n-aria-label="ui.vocabulary_preview" class="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 rounded">@context: isq/ontologies/core
@type:   isq:Quantity
@id:     isq:{id}
dcterms: urn:iso:std:iso:80000:...</pre>
          </div>
        </div>
      </div>

      <!-- Bottom bar -->
      <div class="mt-10 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3">
        <span class="text-xs text-white/50 text-center sm:text-left" data-i18n="footer.disclaimer">{{ $t('footer.disclaimer') }}</span>
        <a :href="asset('/about') + '#disclaimer'" class="text-xs text-white/50 hover:text-white/80 transition-colors whitespace-nowrap" data-i18n="disclaimer.link">{{ $t('disclaimer.link') }}</a>
      </div>
    </div>
  </footer>
</template>
