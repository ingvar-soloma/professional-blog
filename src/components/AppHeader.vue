<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import { Sun, Moon } from 'lucide-vue-next';
import { useTheme } from '@/composables/useTheme';
import { useRoleFitStatus } from '@/composables/useRoleFitStatus';

defineEmits<{
  (e: 'open-role-fit'): void;
}>();

const route = useRoute();
const { isDark, toggleTheme } = useTheme();
const { isRoleFitVisible } = useRoleFitStatus();

const isActive = (path: string) => {
  if (path === '/') return route.path === '/';
  return route.path.startsWith(path);
};
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-outline-variant dark:border-dark-outline-variant bg-surface dark:bg-dark-surface print:hidden"
  >
    <div
      class="max-w-5xl mx-auto px-gutter-lg md:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
    >
      <RouterLink
        to="/"
        class="font-mono text-mono-md uppercase text-on-surface dark:text-dark-on-surface hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
      >
        IHOR SOLOMIANYI
      </RouterLink>

      <nav aria-label="Primary navigation" class="flex items-center gap-gutter-md font-label text-label-lg">
        <RouterLink
          to="/"
          :class="
            isActive('/')
              ? 'text-primary dark:text-dark-primary'
              : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface'
          "
          class="transition-colors duration-120 ease-out"
        >
          Overview
        </RouterLink>
        <span class="text-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">·</span>
        <RouterLink
          to="/cv"
          :class="
            isActive('/cv')
              ? 'text-primary dark:text-dark-primary'
              : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface'
          "
          class="transition-colors duration-120 ease-out"
        >
          CV
        </RouterLink>
        <span class="text-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">·</span>
        <RouterLink
          to="/writing"
          :class="
            isActive('/writing')
              ? 'text-primary dark:text-dark-primary'
              : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface'
          "
          class="transition-colors duration-120 ease-out"
        >
          Writing
        </RouterLink>
      </nav>

      <div class="flex items-center gap-gutter-sm">
        <button
          type="button"
          :aria-label="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          class="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface hover:border-outline dark:hover:border-dark-outline transition-colors duration-120 ease-out cursor-pointer"
          @click="toggleTheme"
        >
          <Sun v-if="isDark" class="w-4 h-4" />
          <Moon v-else class="w-4 h-4" />
        </button>

        <button
          v-if="isRoleFitVisible()"
          type="button"
          class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated text-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-outline dark:hover:border-dark-outline transition-colors duration-120 ease-out cursor-pointer"
          @click="$emit('open-role-fit')"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-primary dark:bg-dark-primary inline-block" aria-hidden="true" />
          <span>Check Role Fit (AI)</span>
        </button>
      </div>
    </div>
  </header>
</template>
