<script setup lang="ts">
import { useCvData } from '@/composables/useCvData';

const { cvData } = useCvData();
</script>

<template>
  <footer
    class="py-gutter-xl border-t border-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md print:hidden"
  >
    <div class="flex flex-wrap items-center gap-gutter-sm font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant">
      <a
        :href="`https://${cvData.header.linkedin}`"
        target="_blank"
        rel="noopener noreferrer"
        class="hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
      >
        LinkedIn
      </a>
      <span aria-hidden="true">·</span>
      <a
        :href="`https://${cvData.header.github}`"
        target="_blank"
        rel="noopener noreferrer"
        class="hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
      >
        GitHub
      </a>
      <span aria-hidden="true">·</span>
      <a
        :href="`mailto:${cvData.header.email}`"
        class="hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
      >
        Email
      </a>
    </div>

    <div class="flex items-center gap-gutter-sm font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
      <a
        href="/llms.txt"
        target="_blank"
        rel="noopener noreferrer"
        class="text-primary dark:text-dark-primary hover:underline"
      >
        llms.txt
      </a>
      <span aria-hidden="true">·</span>
      <a
        href="/cv.json"
        target="_blank"
        rel="noopener noreferrer"
        class="text-primary dark:text-dark-primary hover:underline"
      >
        cv.json
      </a>
    </div>
  </footer>
</template>
