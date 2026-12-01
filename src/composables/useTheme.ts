import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';

const STORAGE_KEY = 'ingvarsoloma-theme-override';

export function useTheme() {
  const route = useRoute();
  const userOverride = ref<'light' | 'dark' | null>(
    (typeof window !== 'undefined' ? (localStorage.getItem(STORAGE_KEY) as 'light' | 'dark' | null) : null)
  );

  const routeDefault = computed<'light' | 'dark'>(() => {
    return route.path.startsWith('/cv') ? 'light' : 'dark';
  });

  const theme = computed<'light' | 'dark'>(() => {
    // On /cv, always default to light unless explicitly toggled by user
    return userOverride.value ?? routeDefault.value;
  });

  const isDark = computed(() => theme.value === 'dark');

  const toggleTheme = () => {
    const next = isDark.value ? 'light' : 'dark';
    userOverride.value = next;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, next);
    }
  };

  const resetThemeOverride = () => {
    userOverride.value = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  watch(
    isDark,
    (dark) => {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', dark);
      }
    },
    { immediate: true }
  );

  return {
    theme,
    isDark,
    toggleTheme,
    resetThemeOverride,
  };
}
