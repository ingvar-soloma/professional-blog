<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { ArrowLeft, ArrowUpRight, ExternalLink } from 'lucide-vue-next';
import { useCvData } from '@/composables/useCvData';
import { DEFAULT_DESCRIPTION, updatePageMeta } from '@/utils/seo';
import AppHeader from '@/components/AppHeader.vue';
import AppFooter from '@/components/AppFooter.vue';
import MermaidDiagram from '@/components/MermaidDiagram.vue';
import RoleFitModal from '@/components/RoleFitModal.vue';

const route = useRoute();
const { cvData } = useCvData();
const roleFitOpen = ref(false);

const blueprint = computed(() => {
  const id = String(route.params.id ?? '');
  return cvData.value.blueprints.find((b) => b.id === id) ?? null;
});

const relatedProject = computed(() => {
  if (!blueprint.value) return null;
  return cvData.value.projects.find((p) => p.blueprintId === blueprint.value?.id) ?? null;
});

const otherBlueprints = computed(() =>
  cvData.value.blueprints.filter((b) => b.id !== blueprint.value?.id)
);

const externalUrl = computed(() => blueprint.value?.repoUrl || relatedProject.value?.url || null);

watchEffect(() => {
  if (blueprint.value) {
    updatePageMeta({
      title: `${blueprint.value.title} — Architecture Blueprint`,
      description: blueprint.value.summary || DEFAULT_DESCRIPTION,
      path: `/work/${blueprint.value.id}`,
      type: 'article',
      image: `/og/work-${blueprint.value.id}.png`,
      tags: blueprint.value.stack,
    });
  } else {
    updatePageMeta({
      title: 'Blueprint not found — Ihor Solomianyi',
      description: DEFAULT_DESCRIPTION,
      path: route.path,
      type: 'website',
    });
  }
});
</script>

<template>
  <div class="min-h-screen flex flex-col bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface">
    <AppHeader @open-role-fit="roleFitOpen = true" />

    <main class="flex-1 w-full max-w-[1040px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl sm:py-gutter-2xl">
      <div class="mb-gutter-xl flex flex-wrap items-center justify-between gap-gutter-sm">
        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant hover:text-primary dark:hover:text-dark-primary transition-colors"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          Back to Home
        </RouterLink>
        <RouterLink
          to="/cv"
          class="inline-flex items-center gap-1 font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant hover:text-primary dark:hover:text-dark-primary transition-colors"
        >
          Full CV
          <ArrowUpRight class="w-3.5 h-3.5" />
        </RouterLink>
      </div>

      <article v-if="blueprint" class="flex flex-col gap-gutter-xl">
        <header class="pb-gutter-lg border-b border-outline-variant dark:border-dark-outline-variant">
          <span class="font-mono text-mono-sm uppercase text-primary dark:text-dark-primary block mb-gutter-xs">
            {{ blueprint.domainLabel }}
          </span>
          <h1 class="font-headline text-display-sm sm:text-display-md text-on-surface dark:text-dark-on-surface mb-gutter-md">
            {{ blueprint.title }}
          </h1>
          <p class="max-w-3xl font-body text-body-lg text-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {{ blueprint.summary }}
          </p>

          <div v-if="externalUrl" class="mt-gutter-md">
            <a
              :href="externalUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated font-mono text-mono-sm uppercase text-on-surface dark:text-dark-on-surface hover:border-primary dark:hover:border-dark-primary hover:text-primary dark:hover:text-dark-primary transition-colors"
            >
              View Repository / Live Project
              <ExternalLink class="w-3.5 h-3.5" />
            </a>
          </div>
        </header>

        <section>
          <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-xs">
            SYSTEM ARCHITECTURE
          </span>
          <MermaidDiagram :code="blueprint.mermaidDiagram" />
        </section>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl pt-gutter-md border-t border-outline-variant dark:border-dark-outline-variant">
          <section class="md:col-span-2">
            <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-sm">
              KEY ARCHITECTURAL TRADE-OFFS
            </span>
            <ul
              class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant list-disc pl-gutter-md flex flex-col gap-gutter-sm"
            >
              <li v-for="(item, idx) in blueprint.tradeOffs" :key="idx" class="text-pretty">
                {{ item }}
              </li>
            </ul>
          </section>

          <aside class="flex flex-col gap-gutter-lg">
            <section v-if="blueprint.metrics?.length">
              <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-sm">
                VERIFIED OUTCOMES
              </span>
              <div class="flex flex-col gap-gutter-xs">
                <span
                  v-for="metric in blueprint.metrics"
                  :key="metric"
                  class="px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated font-mono text-mono-md text-on-surface dark:text-dark-on-surface tabular-nums"
                >
                  {{ metric }}
                </span>
              </div>
            </section>

            <section>
              <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-sm">
                TECHNOLOGY STACK
              </span>
              <div class="flex flex-wrap gap-gutter-xs">
                <span
                  v-for="tech in blueprint.stack"
                  :key="tech"
                  class="px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {{ tech }}
                </span>
              </div>
            </section>
          </aside>
        </div>

        <section
          v-if="otherBlueprints.length"
          class="pt-gutter-xl mt-gutter-md border-t border-outline-variant dark:border-dark-outline-variant"
        >
          <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-md">
            MORE ARCHITECTURE BLUEPRINTS
          </span>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <RouterLink
              v-for="item in otherBlueprints"
              :key="item.id"
              :to="`/work/${item.id}`"
              class="p-gutter-md rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated hover:border-primary dark:hover:border-dark-primary transition-colors flex flex-col gap-gutter-xs"
            >
              <span class="font-mono text-mono-sm uppercase text-primary dark:text-dark-primary">
                {{ item.domainLabel }}
              </span>
              <span class="font-headline text-headline-sm text-on-surface dark:text-dark-on-surface">
                {{ item.title }}
              </span>
            </RouterLink>
          </div>
        </section>
      </article>

      <div
        v-else
        class="p-gutter-xl rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated"
      >
        <span class="font-mono text-mono-sm uppercase text-primary dark:text-dark-primary block mb-gutter-xs">
          404 · BLUEPRINT NOT FOUND
        </span>
        <h1 class="font-headline text-headline-lg text-on-surface dark:text-dark-on-surface mb-gutter-sm">
          Architecture blueprint not found
        </h1>
        <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md">
          The requested architecture case study does not exist or has been moved.
        </p>
        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 font-mono text-mono-sm uppercase text-primary dark:text-dark-primary hover:underline"
        >
          Return to Home
          <ArrowUpRight class="w-3.5 h-3.5" />
        </RouterLink>
      </div>
    </main>

    <AppFooter />
    <RoleFitModal :open="roleFitOpen" @close="roleFitOpen = false" />
  </div>
</template>
