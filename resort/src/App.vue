<script setup lang="ts">
import { computed, watchEffect } from 'vue';
import { useRoute } from 'vue-router';
import { findPassBySlug } from '@resort/data/passLookup';
import PwaPromptBar from '@resort/components/PwaPromptBar.vue';
import type { PassTheme } from '@resort/types/pass';

const route = useRoute();

const activeTheme = computed<PassTheme>(() => {
  if (route.name === 'pass') {
    const pass = findPassBySlug(String(route.params.slug || ''));
    if (pass?.theme === 'architect') return 'architect';
  }
  return 'guest';
});

watchEffect(() => {
  document.documentElement.setAttribute('data-theme', activeTheme.value);
});
</script>

<template>
  <div class="tactile-shell" :data-theme="activeTheme">
    <!-- Subtle Tactile Paper Grain Overlay -->
    <svg
      class="pointer-events-none fixed inset-0 w-full h-full z-50"
      :style="{ opacity: 'var(--grain-opacity)' }"
      aria-hidden="true"
    >
      <filter id="cardstock-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.85"
          numOctaves="3"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#cardstock-grain)" opacity="0.22" />
    </svg>

    <RouterView />
    <PwaPromptBar />
  </div>
</template>
