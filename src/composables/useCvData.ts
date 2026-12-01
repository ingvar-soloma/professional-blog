import { ref, computed } from 'vue';
import type { CvData, RoleLensId } from '@/types/cv';
import defaultCvJson from '../../public/cv.json';

declare global {
  interface Window {
    __INJECTED_CV_DATA__?: Partial<CvData>;
  }
}

function deepMerge<T>(target: T, source?: Partial<T>): T {
  if (!source) return target;
  const result = { ...(target as Record<string, unknown>) };
  const src = source as Record<string, unknown>;
  for (const key of Object.keys(src)) {
    const val = src[key];
    const targetVal = result[key];
    if (
      val !== null &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      targetVal !== null &&
      typeof targetVal === 'object' &&
      !Array.isArray(targetVal)
    ) {
      result[key] = deepMerge(targetVal, val as Partial<unknown>);
    } else if (val !== undefined) {
      result[key] = val;
    }
  }
  return result as T;
}

const injectedData =
  typeof window !== 'undefined' ? window.__INJECTED_CV_DATA__ : undefined;

const mergedCvData = ref<CvData>(
  deepMerge(defaultCvJson as unknown as CvData, injectedData)
);

function getInitialLens(): RoleLensId {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const lensParam = params.get('lens');
    if (lensParam === 'architect_presales' || lensParam === 'ai_platform_fde') {
      return lensParam;
    }
  }
  return 'architect_presales';
}

const activeLens = ref<RoleLensId>(getInitialLens());

export function useCvData() {
  const cvData = computed(() => mergedCvData.value);

  const currentLensConfig = computed(() => {
    return cvData.value.roleLenses[activeLens.value] ?? cvData.value.roleLenses.architect_presales;
  });

  const setLens = (lens: RoleLensId) => {
    activeLens.value = lens;
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('lens', lens);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const orderedSkillEntries = computed(() => {
    const order = currentLensConfig.value.featuredSkillCategories || [];
    const skills = cvData.value.skills;
    const keys = Object.keys(skills);
    const sortedKeys = [
      ...order.filter((k) => keys.includes(k)),
      ...keys.filter((k) => !order.includes(k)),
    ];
    return sortedKeys.map((category) => ({
      category,
      items: skills[category] ?? [],
    }));
  });

  return {
    cvData,
    activeLens,
    currentLensConfig,
    setLens,
    orderedSkillEntries,
  };
}
