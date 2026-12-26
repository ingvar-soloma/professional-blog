<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
</script>

<template>
  <div class="tactile-frame">
    <header
      class="flex items-center justify-between gap-2 border-b pb-3"
      style="border-color: var(--border-primary)"
    >
      <span class="text-[11px] font-medium uppercase tracking-[0.08em]">
        SYS.ROUTE: ERROR // 404
      </span>
      <span
        class="px-2 py-1 border rounded-[2px] text-[10px] font-semibold uppercase"
        style="border-color: var(--accent-crimson); color: var(--accent-crimson)"
      >
        UNREGISTERED
      </span>
    </header>

    <main class="flex-1 flex flex-col justify-center py-6">
      <article class="tactile-card p-6 flex flex-col gap-5">
        <header
          class="border-b pb-4 flex flex-col gap-1"
          style="border-color: var(--border-primary)"
        >
          <span
            class="text-[11px] font-semibold uppercase tracking-[0.08em]"
            style="color: var(--accent-crimson)"
          >
            STATUS CODE // 404
          </span>
          <h1
            class="font-display-oswald text-[28px] sm:text-[34px] leading-[1.1] font-bold uppercase tracking-[0.04em]"
          >
            PASS NOT FOUND // 404
          </h1>
        </header>

        <p class="text-[12px] leading-[1.6]" style="color: var(--ink-muted)">
          The requested pass serial is not registered in the Official Transit Division archive.
          Verify the 4-digit ID printed on your physical CR80 card and try again.
        </p>

        <RouterLink to="/" class="tactile-btn-primary w-full">
          <ArrowLeft class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>RETURN TO HUB</span>
        </RouterLink>
      </article>
    </main>

    <footer
      class="border-t pt-3 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.08em]"
      style="border-color: var(--border-stone); color: var(--ink-muted)"
    >
      <span>RESORT.INGVARSOLOMA.DEV</span>
      <span>ARCHIVE LOOKUP</span>
    </footer>
  </div>
</template>
