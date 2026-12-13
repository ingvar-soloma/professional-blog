<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useTheme } from '@/composables/useTheme';

let mermaidPromise: Promise<(typeof import('mermaid'))['default']> | null = null;
function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((m) => m.default);
  }
  return mermaidPromise;
}

const props = defineProps<{
  code: string;
}>();

const { isDark } = useTheme();
const svgHtml = ref('');
const renderError = ref(false);
const containerId = `mermaid-${Math.random().toString(36).slice(2, 10)}`;

async function renderDiagram() {
  if (!props.code?.trim()) return;
  try {
    renderError.value = false;
    const mermaid = await loadMermaid();
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark.value ? 'dark' : 'neutral',
      fontFamily: '"JetBrains Mono", monospace',
      themeVariables: isDark.value
        ? {
            background: '#0A0A0B',
            primaryColor: '#141417',
            primaryBorderColor: '#27272A',
            primaryTextColor: '#F4F4F5',
            lineColor: '#10B981',
            secondaryColor: '#141417',
            tertiaryColor: '#141417',
          }
        : {
            background: '#FAFAF9',
            primaryColor: '#FFFFFF',
            primaryBorderColor: '#E5E7EB',
            primaryTextColor: '#111827',
            lineColor: '#0F5132',
            secondaryColor: '#F3F3F1',
            tertiaryColor: '#ECF5F0',
          },
    });
    const { svg } = await mermaid.render(`${containerId}-${Date.now()}`, props.code);
    svgHtml.value = svg;
  } catch {
    renderError.value = true;
  }
}

onMounted(() => {
  void renderDiagram();
});

watch(
  () => [props.code, isDark.value],
  () => {
    void renderDiagram();
  }
);
</script>

<template>
  <div
    class="my-gutter-md p-gutter-md rounded border border-outline-variant dark:border-dark-outline-variant bg-surface dark:bg-dark-surface overflow-x-auto"
  >
    <div
      v-if="!renderError && svgHtml"
      class="flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
      v-html="svgHtml"
    />
    <pre
      v-else
      class="font-mono text-mono-md text-on-surface dark:text-dark-on-surface overflow-x-auto leading-relaxed"
    >{{ code }}</pre>
  </div>
</template>
