<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { RouterLink } from 'vue-router';
import { ArrowUpRight, X } from 'lucide-vue-next';
import type { ArchitectureBlueprint } from '@/types/cv';
import MermaidDiagram from './MermaidDiagram.vue';

const props = defineProps<{
  blueprint: ArchitectureBlueprint | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.blueprint) {
    emit('close');
  }
};

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div
    v-if="blueprint"
    class="fixed inset-0 z-50 bg-ink/40 dark:bg-dark-surface/85 flex items-center justify-center p-gutter-md print:hidden"
    role="dialog"
    aria-modal="true"
    aria-labelledby="bp-title"
    @click.self="$emit('close')"
  >
    <div
      class="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface-elevated dark:bg-dark-surface-elevated border border-outline-variant dark:border-dark-outline-variant rounded p-gutter-xl"
    >
      <div
        class="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant dark:border-dark-outline-variant"
      >
        <div>
          <span class="font-mono text-mono-sm uppercase text-primary dark:text-dark-primary block mb-gutter-xs">
            {{ blueprint.domainLabel }}
          </span>
          <h3 id="bp-title" class="font-headline text-headline-lg text-on-surface dark:text-dark-on-surface">
            {{ blueprint.title }}
          </h3>
        </div>
        <button
          type="button"
          aria-label="Close dialog"
          class="inline-flex items-center justify-center w-8 h-8 rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface hover:border-outline dark:hover:border-dark-outline cursor-pointer"
          @click="$emit('close')"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="py-gutter-lg flex flex-col gap-gutter-md">
        <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          {{ blueprint.summary }}
        </p>

        <MermaidDiagram :code="blueprint.mermaidDiagram" />

        <div>
          <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-xs">
            KEY ARCHITECTURAL TRADE-OFFS
          </span>
          <ul
            class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant list-disc pl-gutter-md flex flex-col gap-gutter-xs"
          >
            <li v-for="(item, idx) in blueprint.tradeOffs" :key="idx">
              {{ item }}
            </li>
          </ul>
        </div>

        <div v-if="blueprint.metrics?.length" class="pt-gutter-sm border-t border-outline-variant dark:border-dark-outline-variant">
          <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-xs">
            VERIFIED OUTCOMES
          </span>
          <div class="flex flex-wrap gap-gutter-sm">
            <span
              v-for="metric in blueprint.metrics"
              :key="metric"
              class="px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant bg-surface dark:bg-dark-surface font-mono text-mono-md text-on-surface dark:text-dark-on-surface tabular-nums"
            >
              {{ metric }}
            </span>
          </div>
        </div>

        <div class="pt-gutter-sm border-t border-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-xs">
              STACK
            </span>
            <p class="font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
              {{ blueprint.stack.join(' · ') }}
            </p>
          </div>
          <RouterLink
            :to="`/work/${blueprint.id}`"
            class="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant bg-surface dark:bg-dark-surface font-mono text-mono-sm uppercase text-primary dark:text-dark-primary hover:border-primary dark:hover:border-dark-primary transition-colors"
            @click="$emit('close')"
          >
            Full Case Study
            <ArrowUpRight class="w-3.5 h-3.5" />
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
