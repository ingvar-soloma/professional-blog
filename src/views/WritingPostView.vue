<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { getWritingPostBySlug } from '@/utils/writing';
import { splitMarkdownBlocks } from '@/utils/writingRender';
import { DEFAULT_DESCRIPTION, updatePageMeta } from '@/utils/seo';
import AppHeader from '@/components/AppHeader.vue';
import AppFooter from '@/components/AppFooter.vue';
import MermaidDiagram from '@/components/MermaidDiagram.vue';
import RoleFitModal from '@/components/RoleFitModal.vue';

const route = useRoute();
const roleFitOpen = ref(false);

const post = computed(() => {
  const slug = String(route.params.slug ?? '');
  return getWritingPostBySlug(slug);
});

const postBlocks = computed(() => (post.value ? splitMarkdownBlocks(post.value.rawMarkdown) : []));

watchEffect(() => {
  if (post.value) {
    updatePageMeta({
      title: `${post.value.title} — Ihor Solomianyi`,
      description: post.value.summary || DEFAULT_DESCRIPTION,
      path: `/writing/${post.value.slug}`,
      type: 'article',
      image: post.value.ogImage ?? `/og/${post.value.slug}.png`,
      publishedTime: post.value.date || undefined,
      tags: post.value.tags,
    });
  } else {
    updatePageMeta({
      title: 'Article not found — Ihor Solomianyi',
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

    <main class="flex-1 w-full max-w-5xl mx-auto px-gutter-lg md:px-page-margin">
      <div v-if="post" class="py-section">
        <div class="mb-gutter-xl">
          <RouterLink
            to="/writing"
            class="font-mono text-mono-md text-primary dark:text-dark-primary hover:underline"
          >
            ← Back to Writing
          </RouterLink>
        </div>

        <header class="pb-gutter-xl border-b border-outline-variant dark:border-dark-outline-variant mb-gutter-xl">
          <div class="flex flex-wrap items-center gap-gutter-md font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md tabular-nums">
            <time :datetime="post.date">{{ post.date }}</time>
            <span aria-hidden="true">·</span>
            <span>{{ post.readTime }}</span>
          </div>

          <h1 class="font-display text-display-lg-mobile md:text-display-lg text-on-surface dark:text-dark-on-surface max-w-3xl mb-gutter-lg text-balance">
            {{ post.title }}
          </h1>

          <div class="flex flex-wrap gap-gutter-xs">
            <span
              v-for="tag in post.tags"
              :key="tag"
              class="px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {{ tag }}
            </span>
          </div>
        </header>

        <article class="max-w-3xl editorial-prose">
          <template v-for="(block, idx) in postBlocks" :key="idx">
            <div v-if="block.type === 'html'" v-html="block.html" />
            <MermaidDiagram v-else-if="block.type === 'mermaid'" :code="block.code" />
          </template>
        </article>

        <section
          v-if="post.linkedinPosts?.length"
          class="max-w-3xl mt-gutter-xl pt-gutter-xl border-t border-outline-variant dark:border-dark-outline-variant"
        >
          <p class="font-mono text-mono-sm uppercase tracking-wider text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md">
            Discussion on LinkedIn
          </p>
          <div class="grid gap-gutter-md md:grid-cols-2">
            <a
              v-for="item in post.linkedinPosts"
              :key="item.url"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="group p-gutter-lg rounded-md border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated hover:border-primary dark:hover:border-dark-primary transition-colors flex flex-col justify-between gap-gutter-sm"
            >
              <div>
                <div class="flex items-center justify-between font-mono text-mono-sm text-primary dark:text-dark-primary mb-gutter-xs">
                  <span>LINKEDIN POST</span>
                  <span aria-hidden="true" class="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
                </div>
                <p class="font-medium text-on-surface dark:text-dark-on-surface leading-snug">
                  {{ item.title }}
                </p>
              </div>
              <p
                v-if="item.metrics"
                class="font-mono text-mono-sm text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums pt-gutter-xs border-t border-outline-variant/60 dark:border-dark-outline-variant/60"
              >
                {{ item.metrics }}
              </p>
            </a>
          </div>
        </section>
      </div>

      <div v-else class="py-section">
        <h1 class="font-headline text-headline-lg mb-gutter-md">Article not found</h1>
        <RouterLink to="/writing" class="font-mono text-mono-md text-primary dark:text-dark-primary hover:underline">
          ← Return to Writing
        </RouterLink>
      </div>

      <AppFooter />
    </main>

    <RoleFitModal :open="roleFitOpen" @close="roleFitOpen = false" />
  </div>
</template>
