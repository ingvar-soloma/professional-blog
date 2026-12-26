<script setup lang="ts">
import { Download, RefreshCw, X } from 'lucide-vue-next';
import { usePwa } from '@resort/composables/usePwa';

const {
  updateAvailable,
  updating,
  canInstall,
  installing,
  applyUpdate,
  promptInstall,
  dismissInstall,
} = usePwa();
</script>

<template>
  <!-- Update Prompt takes priority over Install Prompt -->
  <div
    v-if="updateAvailable"
    role="status"
    aria-live="polite"
    class="fixed bottom-4 left-1/2 -translate-x-1/2 z-[900] w-[calc(100%-32px)] max-w-[448px] tactile-card px-3.5 py-2.5 flex items-center justify-between gap-3"
  >
    <div class="flex flex-col gap-0.5 min-w-0">
      <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
        NEW VERSION READY
      </span>
      <span class="text-[10px] truncate" style="color: var(--ink-muted)">
        Доступне оновлення додатку
      </span>
    </div>

    <button
      type="button"
      class="tactile-btn-primary !px-3 !py-1.5 !text-[10px] shrink-0"
      :disabled="updating"
      @click="applyUpdate"
    >
      <RefreshCw
        class="w-3 h-3"
        :class="{ 'animate-spin': updating }"
        aria-hidden="true"
      />
      <span>{{ updating ? 'UPDATING...' : 'UPDATE' }}</span>
    </button>
  </div>

  <!-- Install Prompt (Chrome / Android / Edge / Desktop) -->
  <div
    v-else-if="canInstall"
    role="region"
    aria-label="Install Resort Pass app"
    class="fixed bottom-4 left-1/2 -translate-x-1/2 z-[900] w-[calc(100%-32px)] max-w-[448px] tactile-card px-3.5 py-2.5 flex items-center justify-between gap-2.5"
  >
    <div class="flex flex-col gap-0.5 min-w-0">
      <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
        INSTALL RESORT PASS
      </span>
      <span class="text-[10px] truncate" style="color: var(--ink-muted)">
        Швидкий доступ з головного екрану
      </span>
    </div>

    <div class="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        class="tactile-btn-primary !px-2.5 !py-1.5 !text-[10px]"
        :disabled="installing"
        @click="promptInstall"
      >
        <Download class="w-3 h-3" aria-hidden="true" />
        <span>INSTALL</span>
      </button>
      <button
        type="button"
        class="tactile-btn-secondary !p-1.5"
        aria-label="Dismiss install banner"
        @click="dismissInstall"
      >
        <X class="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
