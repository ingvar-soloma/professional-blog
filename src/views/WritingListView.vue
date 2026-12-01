<script setup lang="ts">
import { ref, computed } from 'vue';
import { RouterLink } from 'vue-router';
import { getAllWritingPosts } from '@/utils/writing';
import AppHeader from '@/components/AppHeader.vue';
import AppFooter from '@/components/AppFooter.vue';
import RoleFitModal from '@/components/RoleFitModal.vue';

const posts = computed(() => getAllWritingPosts());
const roleFitOpen = ref(false);
</script>

<template>
  <div class="min-h-screen flex flex-col bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface">
    <AppHeader @open-role-fit="roleFitOpen = true" />

    <main class="flex-1 w-full max-w-5xl mx-auto px-gutter-lg md:px-page-margin">
      <section class="py-section border-b border-outline-variant dark:border-dark-outline-variant">
        <span class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant block mb-gutter-sm">
          WRITING &amp; ARCHITECTURE NOTES
        </span>
        <h1 class="font-display text-display-lg-mobile md:text-display-lg text-on-surface dark:text-dark-on-surface mb-gutter-md">
          Engineering Notes
        </h1>
        <p class="font-headline text-headline-lg text-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl text-pretty">
          Field notes on AI systems architecture, deterministic evaluation, tooling optimization, and backend engineering.
        </p>
      </section>

      <section class="py-section">
        <div class="border-t border-outline-variant dark:border-dark-outline-variant divide-y divide-outline-variant dark:divide-dark-outline-variant">
          <article
            v-for="post in posts"
            :key="post.slug"
            class="py-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-sm md:gap-gutter-xl items-baseline"
          >
            <div class="md:col-span-3 flex flex-col gap-gutter-xs">
              <time
                :datetime="post.date"
                class="font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums"
              >
                {{ post.date }}
              </time>
              <span class="font-mono text-mono-sm text-on-surface-variant dark:text-dark-on-surface-variant">
                {{ post.readTime }}
              </span>
            </div>

            <div class="md:col-span-9">
              <h2 class="font-headline text-headline-lg text-on-surface dark:text-dark-on-surface mb-gutter-sm text-balance">
                <RouterLink
                  :to="`/writing/${post.slug}`"
                  class="hover:text-primary dark:hover:text-dark-primary transition-colors duration-120 ease-out"
                >
                  {{ post.title }}
                </RouterLink>
              </h2>
              <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty mb-gutter-md">
                {{ post.summary }}
              </p>
              <div class="flex flex-wrap gap-gutter-xs">
                <span
                  v-for="tag in post.tags"
                  :key="tag"
                  class="px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {{ tag }}
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <AppFooter />
    </main>

    <RoleFitModal :open="roleFitOpen" @close="roleFitOpen = false" />
  </div>
</template>
