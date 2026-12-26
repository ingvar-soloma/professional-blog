<script setup lang="ts">
import CircularStamp from '@resort/components/CircularStamp.vue';
import type { PublicPass } from '@resort/types/pass';

defineProps<{
  pass: PublicPass;
}>();
</script>

<template>
  <section aria-label="Digital Resort Pass">
    <article class="tactile-card tactile-card-hero overflow-hidden">
      <!-- Ticket Top Strip -->
      <div
        class="flex items-center justify-between gap-2 px-4 py-2 border-b"
        style="
          background-color: var(--strip-bg);
          color: var(--strip-ink);
          border-color: var(--border-primary);
        "
      >
        <span class="text-[11px] font-semibold uppercase tracking-[0.14em] truncate">
          {{ pass.frontTitle }}
        </span>
        <span class="text-[11px] font-medium uppercase tabular-nums opacity-85 shrink-0">
          CR80 // {{ pass.cardIndex }}
        </span>
      </div>

      <!-- Holder Identity & Circular Ink Stamp -->
      <div
        class="p-4 border-b flex items-start justify-between gap-3"
        style="border-color: var(--border-primary)"
      >
        <div class="flex flex-col gap-1 min-w-0">
          <span
            class="text-[11px] font-medium uppercase tracking-[0.08em]"
            style="color: var(--ink-muted)"
          >
            PASS HOLDER
          </span>
          <h1
            class="font-display-oswald text-[30px] sm:text-[36px] leading-[1.08] font-bold uppercase tracking-[0.04em] break-words"
          >
            {{ pass.fullName }}
          </h1>
          <div class="pt-1 flex flex-wrap items-center gap-2">
            <span
              class="inline-block px-2 py-0.5 border rounded-[2px] text-[11px] font-medium uppercase tracking-[0.06em]"
              style="border-color: var(--border-stone)"
            >
              TIER: {{ pass.theme === 'architect' ? 'ARCHITECT' : 'GUEST' }}
            </span>
            <span
              class="text-[10px] uppercase tracking-[0.06em]"
              style="color: var(--ink-muted)"
            >
              {{ pass.backProtocol }}
            </span>
          </div>
        </div>

        <CircularStamp
          top-arc-text="OFFICIAL PASS •"
          bottom-arc-text="• VERIFIED •"
          :center-top="pass.slug.toUpperCase()"
          center-bottom="2026"
          :aria-label="`Official Verified Stamp for ${pass.passNo}`"
        />
      </div>

      <!-- Schematic Metadata Grid Row 1 -->
      <div
        class="grid grid-cols-2 divide-x border-b"
        style="border-color: var(--border-primary)"
      >
        <div class="p-3 flex flex-col gap-1 min-w-0" style="border-color: var(--border-primary)">
          <span
            class="text-[10px] font-medium uppercase tracking-[0.08em]"
            style="color: var(--ink-muted)"
          >
            PASS NO.
          </span>
          <span class="text-[12px] sm:text-[13px] font-semibold uppercase tabular-nums break-all">
            {{ pass.passNo }}
          </span>
        </div>
        <div class="p-3 flex flex-col gap-1 min-w-0" style="border-color: var(--border-primary)">
          <span
            class="text-[10px] font-medium uppercase tracking-[0.08em]"
            style="color: var(--ink-muted)"
          >
            SERIAL
          </span>
          <span class="text-[12px] sm:text-[13px] font-semibold uppercase tabular-nums">
            {{ pass.serialNo }}
          </span>
        </div>
      </div>

      <!-- Schematic Metadata Grid Row 2 -->
      <div
        class="grid grid-cols-2 divide-x border-b"
        style="border-color: var(--border-primary)"
      >
        <div class="p-3 flex flex-col gap-1 min-w-0" style="border-color: var(--border-primary)">
          <span
            class="text-[10px] font-medium uppercase tracking-[0.08em]"
            style="color: var(--ink-muted)"
          >
            ISSUED / STATUS
          </span>
          <span class="text-[12px] font-semibold uppercase tabular-nums">
            {{ pass.dates }}
          </span>
        </div>
        <div
          class="p-3 flex items-center justify-start min-w-0"
          style="border-color: var(--border-primary)"
        >
          <div
            class="border-2 rounded-[2px] px-2 py-1 -rotate-2 max-w-full"
            style="border-color: var(--accent-navy); color: var(--accent-navy)"
          >
            <span class="block text-[10px] font-semibold uppercase tracking-[0.06em] leading-tight">
              {{ pass.stamps.authorizedRect }}
            </span>
          </div>
        </div>
      </div>

      <!-- Access Level Bar -->
      <div class="px-4 py-3 flex flex-col gap-1">
        <span
          class="text-[10px] font-medium uppercase tracking-[0.08em]"
          style="color: var(--ink-muted)"
        >
          ACCESS LEVEL
        </span>
        <span class="text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.06em]">
          {{ pass.access }}
        </span>
      </div>

      <!-- Legal Footer Strip -->
      <div
        class="px-4 py-2 border-t text-[10px] uppercase tracking-[0.05em] flex items-center justify-between gap-2"
        style="border-color: var(--border-stone); color: var(--ink-muted); background-color: var(--bg-muted)"
      >
        <span class="truncate">{{ pass.backTerms }}</span>
        <span class="shrink-0">{{ pass.backIssuedBy }}</span>
      </div>
    </article>
  </section>
</template>
