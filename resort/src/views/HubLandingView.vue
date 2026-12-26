<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { resolvePassSlug } from '@resort/data/passLookup';

const router = useRouter();
const passIdInput = ref('');
const errorText = ref<string | null>(null);

function handleAuthenticate() {
  const raw = passIdInput.value.trim();
  if (!raw) {
    errorText.value = 'ENTER A 4-DIGIT PASS SERIAL OR ROOT ID.';
    return;
  }

  const slug = resolvePassSlug(raw);
  if (!slug) {
    errorText.value = `CREDENTIAL "${raw.toUpperCase()}" NOT FOUND IN PUBLIC REGISTRY.`;
    return;
  }

  errorText.value = null;
  void router.push(`/${slug}`);
}
</script>

<template>
  <div class="tactile-frame">
    <!-- Top Route Bar -->
    <header
      class="flex items-center justify-between gap-2 border-b pb-3"
      style="border-color: var(--border-primary)"
    >
      <span class="text-[11px] font-medium uppercase tracking-[0.08em]">
        SYS.ROUTE: /
      </span>
      <span
        class="inline-flex items-center gap-1.5 px-2 py-1 border rounded-[2px] text-[11px] font-medium uppercase"
        style="background-color: var(--bg-surface); border-color: var(--border-primary)"
      >
        <span style="color: var(--accent-crimson)" aria-hidden="true">●</span>
        <span>TRANSIT HUB</span>
      </span>
    </header>

    <!-- Centered Lookup Card -->
    <main class="flex-1 flex flex-col justify-center py-6">
      <article class="tactile-card p-6 flex flex-col gap-6">
        <header
          class="border-b pb-4 flex flex-col gap-1.5"
          style="border-color: var(--border-primary)"
        >
          <div class="flex items-center justify-between gap-2">
            <span
              class="text-[11px] font-medium uppercase tracking-[0.08em]"
              style="color: var(--ink-muted)"
            >
              TRANSIT TERMINAL // 00
            </span>
            <span
              class="px-2 py-0.5 border rounded-[2px] text-[10px] font-semibold uppercase tracking-[0.08em]"
              style="border-color: var(--accent-navy); color: var(--accent-navy)"
            >
              VERIFIED HUB
            </span>
          </div>
          <h1
            class="font-display-oswald text-[26px] sm:text-[32px] leading-[1.1] font-bold uppercase tracking-[0.04em]"
          >
            RESORT.INGVARSOLOMA.DEV
          </h1>
          <p
            class="text-[11px] uppercase tracking-[0.08em]"
            style="color: var(--ink-muted)"
          >
            OFFICIAL TRANSIT DIVISION • ACCESS HUB
          </p>
        </header>

        <form class="flex flex-col gap-4" novalidate @submit.prevent="handleAuthenticate">
          <label class="flex flex-col gap-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
              ENTER PASS ID
            </span>
            <input
              v-model="passIdInput"
              type="text"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="e.g., 2536 or 0808"
              :aria-invalid="Boolean(errorText)"
              aria-describedby="pass-id-hint pass-id-error"
              class="tactile-input"
              @input="errorText = null"
            />
            <span
              id="pass-id-hint"
              class="text-[11px] leading-[1.4]"
              style="color: var(--ink-muted)"
            >
              4-digit serial printed on physical CR80 resort pass.
            </span>
            <span
              v-if="errorText"
              id="pass-id-error"
              role="alert"
              class="text-[11px] font-semibold uppercase leading-[1.4]"
              style="color: var(--accent-crimson)"
            >
              {{ errorText }}
            </span>
          </label>

          <button type="submit" class="tactile-btn-primary w-full">
            <span>AUTHENTICATE →</span>
          </button>
        </form>
      </article>
    </main>

    <!-- Archival Footer -->
    <footer
      class="border-t pt-3 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.08em]"
      style="border-color: var(--border-stone); color: var(--ink-muted)"
    >
      <span>CR80 DIGITAL COMPANION</span>
      <span class="tabular-nums">REV. 2026</span>
    </footer>
  </div>
</template>
