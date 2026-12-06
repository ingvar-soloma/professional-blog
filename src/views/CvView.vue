<script setup lang="ts">
import { ref, computed, watchEffect, onBeforeUnmount } from 'vue';
import { RouterLink } from 'vue-router';
import { Terminal, Printer } from 'lucide-vue-next';
import { useCvData } from '@/composables/useCvData';
import { useRoleFitStatus } from '@/composables/useRoleFitStatus';
import type { ArchitectureBlueprint, CvAchievement } from '@/types/cv';
import BlueprintModal from '@/components/BlueprintModal.vue';
import RoleFitModal from '@/components/RoleFitModal.vue';

const {
  cvData,
  activeLens,
  currentLensConfig,
  setLens,
  orderedSkillEntries,
} = useCvData();

const { isRoleFitVisible } = useRoleFitStatus();

const activeBlueprint = ref<ArchitectureBlueprint | null>(null);
const roleFitOpen = ref(false);

const orderedProjects = computed(() => {
  const preferred = currentLensConfig.value.highlightedBlueprintIds || [];
  return [...cvData.value.projects].sort((a, b) => {
    const idxA = a.blueprintId ? preferred.indexOf(a.blueprintId) : 99;
    const idxB = b.blueprintId ? preferred.indexOf(b.blueprintId) : 99;
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
});

function isHighlightedForLens(ach: CvAchievement): boolean {
  if (!ach.lenses || ach.lenses.length === 0) return true;
  return ach.lenses.includes(activeLens.value);
}

function openBlueprint(blueprintId?: string) {
  if (!blueprintId) return;
  activeBlueprint.value =
    cvData.value.blueprints.find((b) => b.id === blueprintId) ?? null;
}

const initialTitle = typeof document !== 'undefined' ? document.title : '';

watchEffect(() => {
  if (typeof document === 'undefined') return;
  const name = cvData.value.header.name;
  const lensLabel = currentLensConfig.value.label;
  if (name && lensLabel) {
    document.title = `${name} - CV (${lensLabel})`;
  }
});

onBeforeUnmount(() => {
  if (typeof document !== 'undefined' && initialTitle) {
    document.title = initialTitle;
  }
});

function handlePrint() {
  window.print();
}
</script>

<template>
  <div class="min-h-screen flex flex-col print:block print:min-h-0 bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface">
    <!-- Top Utility Bar (Hidden in Print) -->
    <header
      class="sticky top-0 z-30 bg-surface dark:bg-dark-surface border-b border-outline-variant dark:border-dark-outline-variant print:hidden"
    >
      <div
        class="max-w-5xl mx-auto px-gutter-lg md:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
      >
        <div class="flex items-center gap-gutter-md">
          <RouterLink
            to="/"
            class="font-mono text-mono-md uppercase text-on-surface-variant dark:text-dark-on-surface-variant hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
          >
            ← Overview
          </RouterLink>

          <div role="tablist" aria-label="Role Lens" class="inline-flex items-center p-gutter-xs rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-subtle dark:bg-dark-surface-elevated">
            <button
              type="button"
              role="tab"
              :aria-selected="activeLens === 'architect_presales'"
              :class="
                activeLens === 'architect_presales'
                  ? 'bg-surface-elevated dark:bg-dark-surface text-primary dark:text-dark-primary border-outline-variant dark:border-dark-outline-variant'
                  : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface border-transparent'
              "
              class="px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg border transition-colors duration-120 ease-out cursor-pointer"
              @click="setLens('architect_presales')"
            >
              Solutions Architect &amp; Presales
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeLens === 'ai_platform_fde'"
              :class="
                activeLens === 'ai_platform_fde'
                  ? 'bg-surface-elevated dark:bg-dark-surface text-primary dark:text-dark-primary border-outline-variant dark:border-dark-outline-variant'
                  : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface border-transparent'
              "
              class="px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg border transition-colors duration-120 ease-out cursor-pointer"
              @click="setLens('ai_platform_fde')"
            >
              AI Platform &amp; FDE
            </button>
          </div>
        </div>

        <div class="flex items-center gap-gutter-sm">
          <button
            v-if="isRoleFitVisible()"
            type="button"
            class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated text-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-outline dark:hover:border-dark-outline transition-colors duration-120 ease-out cursor-pointer"
            @click="roleFitOpen = true"
          >
            <Terminal class="w-4 h-4 text-primary dark:text-dark-primary" />
            <span>Check Role Fit (AI)</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-ink dark:bg-dark-on-surface text-on-ink dark:text-dark-surface font-label text-label-lg hover:opacity-90 transition-opacity duration-120 ease-out cursor-pointer"
            @click="handlePrint"
          >
            <Printer class="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Main Editorial CV Document -->
    <main class="cv-print-root flex-1 print:flex-none w-full max-w-5xl mx-auto px-gutter-lg md:px-page-margin py-section">
      <!-- Editorial Header -->
      <section class="cv-print-header pb-gutter-xl border-b border-outline-variant dark:border-dark-outline-variant">
        <h1 class="font-display text-display-lg-mobile md:text-display-lg text-on-surface dark:text-dark-on-surface mb-gutter-sm text-balance">
          {{ cvData.header.name }}
        </h1>

        <p class="font-headline text-headline-lg text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-lg text-pretty">
          {{ currentLensConfig.headline }}
        </p>

        <div class="cv-mono-print cv-header-links flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
          <span>{{ cvData.header.location }}</span>
          <span aria-hidden="true">·</span>
          <span class="inline-flex items-center gap-gutter-xs text-on-surface dark:text-dark-on-surface">
            <span class="w-2 h-2 rounded-full bg-primary dark:bg-dark-primary inline-block" aria-hidden="true" />
            <span class="text-primary dark:text-dark-primary">{{ cvData.header.availability || 'Available' }}</span>
          </span>
          <span aria-hidden="true">·</span>
          <a :href="`mailto:${cvData.header.email}`" class="text-primary dark:text-dark-primary underline underline-offset-2">
            {{ cvData.header.email }}
          </a>
          <span aria-hidden="true">·</span>
          <a :href="`https://${cvData.header.linkedin}`" target="_blank" rel="noopener noreferrer" class="text-primary dark:text-dark-primary underline underline-offset-2">
            LinkedIn
          </a>
          <span aria-hidden="true">·</span>
          <a :href="`https://${cvData.header.github}`" target="_blank" rel="noopener noreferrer" class="text-primary dark:text-dark-primary underline underline-offset-2">
            GitHub
          </a>
          <span aria-hidden="true">·</span>
          <a :href="`https://${cvData.header.blog}`" target="_blank" rel="noopener noreferrer" class="text-primary dark:text-dark-primary underline underline-offset-2">
            {{ cvData.header.blog }}
          </a>
        </div>
      </section>

      <!-- Asymmetric 12-Col Sections -->
      <div class="divide-y divide-outline-variant dark:divide-dark-outline-variant">
        <!-- SUMMARY -->
        <section class="cv-print-compact py-gutter-xl grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-gutter-lg md:gap-gutter-xl">
          <div class="md:col-span-3 print:col-span-3">
            <h2 class="cv-section-heading font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-xs">
              SUMMARY
            </h2>
            <p class="font-mono text-mono-md text-primary dark:text-dark-primary mt-gutter-xs print:hidden">
              {{ currentLensConfig.shortLabel }}
            </p>
          </div>
          <div class="md:col-span-9 print:col-span-9 flex flex-col gap-gutter-md print:gap-2">
            <p
              v-for="(paragraph, idx) in currentLensConfig.summary"
              :key="idx"
              class="font-body text-body-md md:text-body-lg text-on-surface dark:text-dark-on-surface max-w-prose print:max-w-none text-pretty"
            >
              {{ paragraph }}
            </p>
          </div>
        </section>

        <!-- CORE COMPETENCIES -->
        <section class="cv-print-compact py-gutter-xl grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-gutter-lg md:gap-gutter-xl">
          <div class="md:col-span-3 print:col-span-3">
            <h2 class="cv-section-heading font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-xs">
              CORE COMPETENCIES
            </h2>
          </div>
          <div class="md:col-span-9 print:col-span-9">
            <div class="border-t border-outline-variant dark:border-dark-outline-variant divide-y divide-outline-variant dark:divide-dark-outline-variant">
              <div
                v-for="group in orderedSkillEntries"
                :key="group.category"
                class="py-gutter-md print:py-1 print:break-inside-avoid grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-gutter-sm sm:gap-gutter-lg items-baseline"
              >
                <div class="sm:col-span-4 print:col-span-4">
                  <h3 class="font-title text-title-md print:text-[12px] print:leading-[16px] text-on-surface dark:text-dark-on-surface">
                    {{ group.category }}
                  </h3>
                </div>
                <div class="sm:col-span-8 print:col-span-8">
                  <p class="cv-mono-print font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
                    {{ group.items.join(' · ') }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- EXPERIENCE (Per-row 12-col in print so Page 1 flows naturally without orphaned headings) -->
        <section class="cv-print-compact py-gutter-xl">
          <div
            v-for="(exp, idx) in cvData.experience"
            :key="exp.id || exp.company"
            class="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-gutter-lg md:gap-gutter-xl"
          >
            <div class="md:col-span-3 print:col-span-3">
              <h2
                v-if="idx === 0"
                class="cv-section-heading font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-xs"
              >
                EXPERIENCE
              </h2>
            </div>

            <div class="md:col-span-9 print:col-span-9">
              <article
                :class="idx > 0 ? 'pt-gutter-lg mt-gutter-lg print:mt-0 border-t border-outline-variant dark:border-dark-outline-variant' : ''"
                class="cv-experience-item flex flex-col gap-gutter-sm"
              >
                <div class="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                  <h3 class="font-headline text-headline-md text-on-surface dark:text-dark-on-surface">
                    {{ exp.company }}
                    <span class="text-on-surface-variant dark:text-dark-on-surface-variant font-normal">
                      — {{ exp.role }}
                    </span>
                  </h3>
                  <span class="cv-mono-print font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {{ exp.date }} · {{ exp.location }}
                  </span>
                </div>

                <p
                  v-if="exp.domainTags?.length"
                  class="cv-mono-print font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {{ exp.domainTags.join(' · ') }}
                </p>

                <ul class="flex flex-col gap-gutter-xs print:gap-0.5 font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant list-disc pl-gutter-md text-pretty">
                  <li
                    v-for="(ach, aIdx) in exp.achievements"
                    :key="aIdx"
                    :class="isHighlightedForLens(ach) ? '' : 'opacity-75'"
                  >
                    <span class="font-semibold text-on-surface dark:text-dark-on-surface">{{ ach.bold }}</span>
                    {{ ' ' }}{{ ach.text }}
                  </li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <!-- SELECTED ARCHITECTURE ARTIFACTS (2x2 Grid) -->
        <section class="cv-print-compact py-gutter-xl grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-gutter-lg md:gap-gutter-xl">
          <div class="md:col-span-3 print:col-span-3">
            <h2 class="cv-section-heading font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-xs">
              SELECTED ARCHITECTURE ARTIFACTS
            </h2>
          </div>
          <div class="md:col-span-9 print:col-span-9">
            <div class="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-gutter-md print:gap-2 items-stretch">
              <article
                v-for="project in orderedProjects"
                :key="project.id || project.title"
                class="cv-artifact-card h-full flex flex-col justify-between p-gutter-lg rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated hover:border-outline dark:hover:border-dark-outline transition-colors duration-120 ease-out"
              >
                <div>
                  <header class="mb-gutter-sm print:mb-1">
                    <span class="cv-mono-print block font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-xs print:mb-0.5 whitespace-nowrap truncate">
                      {{ project.domainLabel || project.tags.slice(0, 2).join(' · ') }}
                    </span>
                    <h3 class="font-title text-title-md text-on-surface dark:text-dark-on-surface">
                      {{ project.title }}
                    </h3>
                  </header>
                  <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty mb-gutter-md print:mb-0">
                    {{ project.desc }}
                  </p>
                </div>
                <footer class="pt-gutter-sm border-t border-outline-variant dark:border-dark-outline-variant print:hidden">
                  <button
                    type="button"
                    class="inline-flex items-center gap-gutter-xs font-mono text-mono-md text-primary dark:text-dark-primary hover:underline cursor-pointer"
                    @click="openBlueprint(project.blueprintId)"
                  >
                    View Blueprint →
                  </button>
                </footer>
              </article>
            </div>
          </div>
        </section>

        <!-- KEY ARCHITECTURAL PILLARS -->
        <section
          v-if="cvData.architecturalPillars?.length"
          class="cv-print-compact py-gutter-xl grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-gutter-lg md:gap-gutter-xl"
        >
          <div class="md:col-span-3 print:col-span-3">
            <h2 class="cv-section-heading font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-xs">
              KEY ARCHITECTURAL PILLARS
            </h2>
          </div>
          <div class="md:col-span-9 print:col-span-9">
            <div class="border-t border-outline-variant dark:border-dark-outline-variant divide-y divide-outline-variant dark:divide-dark-outline-variant">
              <div
                v-for="pillar in cvData.architecturalPillars"
                :key="pillar.title"
                class="py-gutter-sm print:py-1 print:break-inside-avoid grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-gutter-sm sm:gap-gutter-lg items-baseline"
              >
                <div class="sm:col-span-4 print:col-span-4">
                  <h3 class="font-title text-title-md print:text-[11.5px] print:leading-[15px] text-on-surface dark:text-dark-on-surface">
                    {{ pillar.title }}
                  </h3>
                </div>
                <div class="sm:col-span-8 print:col-span-8">
                  <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                    {{ pillar.desc }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Education & Languages Footer -->
      <footer class="cv-print-compact pt-gutter-xl mt-gutter-lg print:mt-1.5 print:block print:break-inside-avoid border-t border-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant">
          <span class="font-label text-label-lg print:text-[11.5px] text-on-surface dark:text-dark-on-surface">
            Education &amp; Languages:
          </span>
          {{ cvData.education.degree }}, {{ cvData.education.university }} ({{ cvData.education.date }}) ·
          {{ cvData.languages.map((l) => `${l.name} (${l.level})`).join(', ') }}
        </div>

        <div class="flex items-center gap-gutter-sm font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant print:hidden">
          <a href="/cv.json" target="_blank" rel="noopener noreferrer" class="text-primary dark:text-dark-primary hover:underline">
            View as JSON
          </a>
          <span aria-hidden="true">·</span>
          <a href="/llms.txt" target="_blank" rel="noopener noreferrer" class="text-primary dark:text-dark-primary hover:underline">
            llms.txt
          </a>
        </div>
      </footer>
    </main>

    <BlueprintModal :blueprint="activeBlueprint" @close="activeBlueprint = null" />
    <RoleFitModal :open="roleFitOpen" @close="roleFitOpen = false" />
  </div>
</template>
