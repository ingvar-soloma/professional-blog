import { createRouter, createWebHistory } from 'vue-router';
import { resolvePassSlug } from '@resort/data/passLookup';
import HubLandingView from '@resort/views/HubLandingView.vue';
import PassProfileView from '@resort/views/PassProfileView.vue';
import PassNotFoundView from '@resort/views/PassNotFoundView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'hub',
      component: HubLandingView,
      beforeEnter: (to) => {
        const idParam = to.query.id;
        const rawId = Array.isArray(idParam) ? idParam[0] : idParam;
        if (typeof rawId === 'string' && rawId.trim()) {
          const resolved = resolvePassSlug(rawId);
          return { path: `/${resolved ?? rawId.trim()}`, replace: true };
        }
        return true;
      },
    },
    {
      path: '/134269',
      redirect: '/root',
    },
    {
      path: '/:slug',
      name: 'pass',
      component: PassProfileView,
      beforeEnter: (to) => {
        const rawSlug = String(to.params.slug || '');
        const resolved = resolvePassSlug(rawSlug);
        if (resolved && resolved !== rawSlug) {
          return { path: `/${resolved}`, replace: true };
        }
        return true;
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: PassNotFoundView,
    },
  ],
});

export default router;
