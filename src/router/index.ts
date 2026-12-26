import { createRouter, createWebHistory } from 'vue-router';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, updatePageMeta } from '@/utils/seo';
import { getAllWritingPosts } from '@/utils/writing';

const writingAliasRoutes = getAllWritingPosts().flatMap((post) =>
  (post.aliases ?? [])
    .filter((alias) => alias && alias !== post.slug)
    .map((alias) => ({
      path: `/writing/${alias}`,
      redirect: `/writing/${post.slug}`,
    }))
);

const legacyBlogPostRedirects = getAllWritingPosts().map((post) => ({
  path: `/blog/${post.slug}`,
  redirect: `/writing/${post.slug}`,
}));

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: {
        title: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
      },
    },
    {
      path: '/cv',
      name: 'cv',
      component: () => import('@/views/CvView.vue'),
      meta: {
        title: 'CV — Ihor Solomianyi | Solutions Architect & Practical AI',
        description:
          'Interactive engineering CV for Ihor Solomianyi — Solutions Architect specializing in practical AI pipelines (RAG, MCP, evaluation), technical consulting, and scalable backend systems.',
      },
    },
    {
      path: '/writing',
      name: 'writing',
      component: () => import('@/views/WritingListView.vue'),
      meta: {
        title: 'Writing — Ihor Solomianyi',
        description:
          'Architecture notes, technical deep-dives, and engineering essays on AI agents, AST indexing, RAG, MCP, and system design by Ihor Solomianyi.',
      },
    },
    ...writingAliasRoutes,
    ...legacyBlogPostRedirects,
    {
      path: '/blog',
      redirect: { path: '/writing', query: { from: 'legacy-blog' } },
    },
    {
      path: '/blog/:pathMatch(.*)*',
      redirect: { path: '/writing', query: { from: 'legacy-blog' } },
    },
    {
      path: '/work/:id',
      name: 'blueprint',
      component: () => import('@/views/BlueprintView.vue'),
      meta: {
        title: 'Architecture Blueprint — Ihor Solomianyi',
        description: DEFAULT_DESCRIPTION,
      },
    },
    {
      path: '/writing/:slug',
      name: 'writing-post',
      component: () => import('@/views/WritingPostView.vue'),
      meta: {
        title: 'Article — Ihor Solomianyi',
        description: DEFAULT_DESCRIPTION,
      },
    },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.afterEach((to) => {
  if (to.name === 'writing-post' || to.name === 'blueprint') {
    return;
  }
  updatePageMeta({
    title: String(to.meta?.title ?? DEFAULT_TITLE),
    description: String(to.meta?.description ?? DEFAULT_DESCRIPTION),
    path: to.path,
    type: 'website',
  });
});

export default router;
