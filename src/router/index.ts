import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '@/views/HomeView.vue';
import CvView from '@/views/CvView.vue';
import WritingListView from '@/views/WritingListView.vue';
import WritingPostView from '@/views/WritingPostView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: 'Ihor Solomianyi — Solutions Architect & Practical AI' },
    },
    {
      path: '/cv',
      name: 'cv',
      component: CvView,
      meta: { title: 'CV — Ihor Solomianyi | Solutions Architect & Practical AI' },
    },
    {
      path: '/writing',
      name: 'writing',
      component: WritingListView,
      meta: { title: 'Writing — Ihor Solomianyi' },
    },
    {
      path: '/writing/:slug',
      name: 'writing-post',
      component: WritingPostView,
      meta: { title: 'Article — Ihor Solomianyi' },
    },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.afterEach((to) => {
  if (typeof document !== 'undefined' && to.meta?.title) {
    document.title = String(to.meta.title);
  }
});

export default router;
