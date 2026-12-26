<script setup lang="ts">
import { computed, useId } from 'vue';

defineProps<{
  topArcText: string;
  bottomArcText: string;
  centerTop: string;
  centerBottom: string;
  ariaLabel?: string;
}>();

const uid = useId();
const topId = computed(() => `stamp-top-${uid}`);
const botId = computed(() => `stamp-bot-${uid}`);
</script>

<template>
  <svg
    width="86"
    height="86"
    viewBox="0 0 100 100"
    class="-rotate-12 shrink-0 select-none"
    style="color: var(--accent-crimson)"
    role="img"
    :aria-label="ariaLabel || 'Official Pass Verified Stamp'"
  >
    <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="2.5" />
    <circle
      cx="50"
      cy="50"
      r="37"
      fill="none"
      stroke="currentColor"
      stroke-width="1"
      stroke-dasharray="3 2"
    />
    <path :id="topId" d="M 16,50 A 34,34 0 1,1 84,50" fill="none" />
    <path :id="botId" d="M 84,50 A 34,34 0 1,1 16,50" fill="none" />
    <text
      font-family="IBM Plex Mono, monospace"
      font-size="7.6"
      font-weight="600"
      fill="currentColor"
      letter-spacing="1.1"
    >
      <textPath :href="`#${topId}`" startOffset="50%" text-anchor="middle">
        {{ topArcText }}
      </textPath>
    </text>
    <text
      font-family="IBM Plex Mono, monospace"
      font-size="7.6"
      font-weight="600"
      fill="currentColor"
      letter-spacing="1.2"
    >
      <textPath :href="`#${botId}`" startOffset="50%" text-anchor="middle">
        {{ bottomArcText }}
      </textPath>
    </text>
    <line x1="25" y1="50" x2="75" y2="50" stroke="currentColor" stroke-width="1" />
    <text
      x="50"
      y="45"
      text-anchor="middle"
      font-family="Oswald, sans-serif"
      font-size="11"
      font-weight="700"
      fill="currentColor"
      letter-spacing="0.9"
    >
      {{ centerTop }}
    </text>
    <text
      x="50"
      y="61"
      text-anchor="middle"
      font-family="IBM Plex Mono, monospace"
      font-size="7.2"
      font-weight="600"
      fill="currentColor"
    >
      {{ centerBottom }}
    </text>
  </svg>
</template>
