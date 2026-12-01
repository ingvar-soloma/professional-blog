<script setup lang="ts">
import { ref, computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useCvData } from '@/composables/useCvData';
import { useRoleFitStatus } from '@/composables/useRoleFitStatus';
import { getAllWritingPosts } from '@/utils/writing';
import type { ArchitectureBlueprint } from '@/types/cv';
import AppHeader from '@/components/AppHeader.vue';
import AppFooter from '@/components/AppFooter.vue';
import BlueprintModal from '@/components/BlueprintModal.vue';
import RoleFitModal from '@/components/RoleFitModal.vue';

const { cvData } = useCvData();
const { isRoleFitVisible } = useRoleFitStatus();

const recentPosts = computed(() => getAllWritingPosts().slice(0, 3));
const activeBlueprint = ref<ArchitectureBlueprint | null>(null);
const roleFitOpen = ref(false);

function openBlueprint(blueprintId?: string) {
  if (!blueprintId) return;
  activeBlueprint.value =
    cvData.value.blueprints.find((b) => b.id === blueprintId) ?? null;
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface">
    <AppHeader @open-role-fit="roleFitOpen = true" />

    <main class="flex-1 w-full max-w-5xl mx-auto px-gutter-lg md:px-page-margin">
      <!-- Editorial Hero -->
      <section class="py-section md:py-20 border-b border-outline-variant dark:border-dark-outline-variant">
        <div class="inline-flex items-center gap-gutter-sm font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-lg">
          <span class="w-2 h-2 rounded-full bg-primary dark:bg-dark-primary inline-block" aria-hidden="true" />
          <span>{{ cvData.header.availability || 'AVAILABLE FOR B2B & ADVISORY' }} · {{ cvData.header.location.toUpperCase() }}</span>
        </div>

        <h1 class="font-display text-display-lg-mobile md:text-display-lg text-on-surface dark:text-dark-on-surface max-w-3xl mb-gutter-lg text-balance">
          Solutions Architect — Practical AI &amp; Distributed Backend Systems.
        </h1>

        <p class="font-headline text-headline-lg text-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl mb-gutter-xl text-pretty">
          Helping engineering teams and C-level leaders design pragmatic AI pipelines (RAG, MCP, evaluation) and scalable backend architectures.
        </p>

        <div class="flex flex-wrap items-center gap-gutter-md">
          <RouterLink
            to="/cv"
            class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-ink dark:bg-dark-on-surface text-on-ink dark:text-dark-surface font-label text-label-lg hover:opacity-90 transition-opacity duration-120 ease-out"
          >
            View Interactive CV →
          </RouterLink>

          <button
            v-if="isRoleFitVisible()"
            type="button"
            class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated text-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-outline dark:hover:border-dark-outline transition-colors duration-120 ease-out cursor-pointer"
            @click="roleFitOpen = true"
          >
            Check Role Fit (AI)
          </button>
        </div>
      </section>

      <!-- Selected Architecture Case Studies -->
      <section class="py-section border-b border-outline-variant dark:border-dark-outline-variant">
        <div class="flex items-baseline justify-between gap-gutter-md mb-gutter-xl">
          <h2 class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant">
            SELECTED ARCHITECTURE CASE STUDIES
          </h2>
          <span class="font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            0{{ cvData.projects.length }} SYSTEMS
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
          <article
            v-for="project in cvData.projects"
            :key="project.id || project.title"
            class="h-full flex flex-col justify-between p-gutter-lg rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated hover:border-outline dark:hover:border-dark-outline transition-colors duration-120 ease-out"
          >
            <div>
              <header class="mb-gutter-sm">
                <span class="block font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-xs">
                  {{ project.domainLabel || project.tags.slice(0, 3).join(' · ') }}
                </span>
                <h3 class="font-title text-title-md text-on-surface dark:text-dark-on-surface text-balance">
                  {{ project.title }}
                </h3>
              </header>
              <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty mb-gutter-lg">
                {{ project.desc }}
              </p>
            </div>
            <footer class="pt-gutter-sm border-t border-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                class="inline-flex items-center gap-gutter-xs font-mono text-mono-md text-primary dark:text-dark-primary hover:underline cursor-pointer"
                @click="openBlueprint(project.blueprintId)"
              >
                Read Blueprint →
              </button>
            </footer>
          </article>
        </div>
      </section>

      <!-- Recent Writing -->
      <section class="py-section">
        <div class="flex items-baseline justify-between gap-gutter-md mb-gutter-lg">
          <h2 class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant">
            WRITING &amp; ARCHITECTURE NOTES
          </h2>
          <RouterLink
            to="/writing"
            class="font-mono text-mono-md text-primary dark:text-dark-primary hover:underline"
          >
            All articles →
          </RouterLink>
        </div>

        <div class="border-t border-outline-variant dark:border-dark-outline-variant divide-y divide-outline-variant dark:divide-dark-outline-variant">
          <article
            v-for="post in recentPosts"
            :key="post.slug"
            class="py-gutter-lg grid grid-cols-1 md:grid-cols-12 gap-gutter-sm md:gap-gutter-xl items-baseline"
          >
            <div class="md:col-span-3">
              <time
                :datetime="post.date"
                class="font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums"
              >
                {{ post.date }}
              </time>
            </div>
            <div class="md:col-span-9">
              <h3 class="font-headline text-headline-md text-on-surface dark:text-dark-on-surface mb-gutter-xs text-balance">
                <RouterLink
                  :to="`/writing/${post.slug}`"
                  class="hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
                >
                  {{ post.title }}
                </RouterLink>
              </h3>
              <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                {{ post.summary }}
              </p>
            </div>
          </article>
        </div>
      </section>

      <AppFooter />
    </main>

    <BlueprintModal :blueprint="activeBlueprint" @close="activeBlueprint = null" />
    <RoleFitModal :open="roleFitOpen" @close="roleFitOpen = false" />
  </div>
</template>
