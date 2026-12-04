<script setup lang="ts">
import { ref, computed } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { getAllWritingPosts } from '@/utils/writing';
import AppHeader from '@/components/AppHeader.vue';
import AppFooter from '@/components/AppFooter.vue';
import RoleFitModal from '@/components/RoleFitModal.vue';

const route = useRoute();
const router = useRouter();
const posts = computed(() => getAllWritingPosts());
const roleFitOpen = ref(false);
const legacyAlertDismissed = ref(false);
const showLegacyAlert = computed(
  () => !legacyAlertDismissed.value && route.query.from === 'legacy-blog'
);

function dismissLegacyAlert() {
  legacyAlertDismissed.value = true;
  void router.replace({ path: '/writing' });
}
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

      <div
        v-if="showLegacyAlert"
        role="status"
        class="mt-gutter-xl p-gutter-lg rounded-md border border-primary/40 dark:border-dark-primary/40 bg-surface-elevated dark:bg-dark-surface-elevated flex items-start justify-between gap-gutter-md"
      >
        <div class="space-y-1">
          <p class="font-mono text-mono-sm uppercase tracking-wider text-primary dark:text-dark-primary">
            Legacy Link Redirected
          </p>
          <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant">
            You followed an older <code class="font-mono text-mono-sm">/blog/</code> link that was retired during the site migration. All current engineering notes and architecture articles are listed below.
          </p>
        </div>
        <button
          type="button"
          aria-label="Dismiss notice"
          class="font-mono text-mono-sm text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface shrink-0 cursor-pointer"
          @click="dismissLegacyAlert"
        >
          ✕
        </button>
      </div>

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
