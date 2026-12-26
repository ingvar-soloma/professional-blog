<script setup lang="ts">
import { ref } from 'vue';
import { MapPin, ChevronDown, Copy, Check } from 'lucide-vue-next';
import type { PassSecret } from '@resort/types/pass';

defineProps<{
  secret: PassSecret;
}>();

const copiedKey = ref<string | null>(null);
let resetTimer: number | undefined;

async function copyField(key: string, value: string) {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    copiedKey.value = key;
    if (resetTimer) window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      copiedKey.value = null;
    }, 1800);
  } catch {
    // Clipboard API not available
  }
}
</script>

<template>
  <section aria-label="Live Resort Info and Protocol" class="flex flex-col gap-3">
    <!-- Location Strip -->
    <div
      class="tactile-card grid grid-cols-3 divide-x"
      style="border-color: var(--border-primary)"
    >
      <div
        class="col-span-1 px-3 py-3 flex items-center"
        style="border-color: var(--border-primary)"
      >
        <span
          class="text-[11px] font-medium uppercase tracking-[0.08em]"
          style="color: var(--ink-muted)"
        >
          LOCATION
        </span>
      </div>
      <div
        class="col-span-2 px-3 py-3 flex items-center justify-between gap-2 min-w-0"
        style="border-color: var(--border-primary)"
      >
        <span class="text-[12px] sm:text-[13px] font-semibold uppercase truncate">
          {{ secret.location }}
        </span>
        <MapPin class="w-4 h-4 shrink-0" style="color: var(--accent-navy)" aria-hidden="true" />
      </div>
    </div>

    <!-- Modular Accordion Group -->
    <div
      class="tactile-card divide-y"
      style="border-color: var(--border-primary)"
    >
      <!-- Module 1: ACCESS & WI-FI -->
      <details class="group" open>
        <summary
          class="flex items-center justify-between px-4 py-3 cursor-pointer text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.06em] transition-colors duration-100"
          style="background-color: transparent"
        >
          <span>ACCESS &amp; WI-FI</span>
          <ChevronDown
            class="w-4 h-4 transition-transform duration-150 group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <div class="border-t divide-y" style="border-color: var(--border-stone)">
          <div
            class="px-4 py-3 flex items-center justify-between gap-3"
            style="border-color: var(--border-stone)"
          >
            <div class="flex flex-col gap-0.5 min-w-0">
              <span
                class="text-[10px] font-medium uppercase tracking-[0.08em]"
                style="color: var(--ink-muted)"
              >
                NETWORK SSID
              </span>
              <span class="text-[13px] tabular-nums break-all">
                {{ secret.wifiSsid || '—' }}
              </span>
            </div>
            <button
              v-if="secret.wifiSsid"
              type="button"
              class="tactile-btn-secondary shrink-0"
              @click="copyField('ssid', secret.wifiSsid)"
            >
              <Check v-if="copiedKey === 'ssid'" class="w-3 h-3" aria-hidden="true" />
              <Copy v-else class="w-3 h-3" aria-hidden="true" />
              <span>{{ copiedKey === 'ssid' ? 'COPIED' : 'COPY' }}</span>
            </button>
          </div>

          <div
            class="px-4 py-3 flex items-center justify-between gap-3"
            style="border-color: var(--border-stone)"
          >
            <div class="flex flex-col gap-0.5 min-w-0">
              <span
                class="text-[10px] font-medium uppercase tracking-[0.08em]"
                style="color: var(--ink-muted)"
              >
                PASSPHRASE
              </span>
              <span class="text-[13px] tabular-nums break-all">
                {{ secret.wifiPass || '—' }}
              </span>
            </div>
            <button
              v-if="secret.wifiPass"
              type="button"
              class="tactile-btn-secondary shrink-0"
              @click="copyField('pass', secret.wifiPass)"
            >
              <Check v-if="copiedKey === 'pass'" class="w-3 h-3" aria-hidden="true" />
              <Copy v-else class="w-3 h-3" aria-hidden="true" />
              <span>{{ copiedKey === 'pass' ? 'COPIED' : 'COPY' }}</span>
            </button>
          </div>

          <div
            class="px-4 py-3 flex items-center justify-between gap-3"
            style="border-color: var(--border-stone)"
          >
            <div class="flex flex-col gap-0.5 min-w-0">
              <span
                class="text-[10px] font-medium uppercase tracking-[0.08em]"
                style="color: var(--ink-muted)"
              >
                MAIN DOOR KEYPAD
              </span>
              <span class="text-[13px] font-semibold tabular-nums break-all">
                {{ secret.doorKeypad || '—' }}
              </span>
            </div>
            <button
              v-if="secret.doorKeypad"
              type="button"
              class="tactile-btn-secondary shrink-0"
              @click="copyField('door', secret.doorKeypad)"
            >
              <Check v-if="copiedKey === 'door'" class="w-3 h-3" aria-hidden="true" />
              <Copy v-else class="w-3 h-3" aria-hidden="true" />
              <span>{{ copiedKey === 'door' ? 'COPIED' : 'COPY' }}</span>
            </button>
          </div>
        </div>
      </details>

      <!-- Module 2: HOUSE RULES / PROTOCOL -->
      <details class="group" style="border-color: var(--border-primary)">
        <summary
          class="flex items-center justify-between px-4 py-3 cursor-pointer text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.06em]"
        >
          <span>HOUSE RULES / PROTOCOL</span>
          <ChevronDown
            class="w-4 h-4 transition-transform duration-150 group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <div class="px-4 py-3 border-t" style="border-color: var(--border-stone)">
          <ol v-if="secret.houseRules.length" class="flex flex-col gap-2 text-[12px] leading-[1.5]">
            <li
              v-for="(rule, idx) in secret.houseRules"
              :key="idx"
              class="flex items-start gap-2.5"
            >
              <span
                class="text-[11px] font-semibold tabular-nums shrink-0"
                style="color: var(--ink-muted)"
              >
                0{{ idx + 1 }}.
              </span>
              <span>{{ rule }}</span>
            </li>
          </ol>
          <p v-else class="text-[12px]" style="color: var(--ink-muted)">
            No active protocol directives logged.
          </p>
        </div>
      </details>

      <!-- Module 3: TONIGHT'S GAME LOG -->
      <details class="group" style="border-color: var(--border-primary)">
        <summary
          class="flex items-center justify-between px-4 py-3 cursor-pointer text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.06em]"
        >
          <span>TONIGHT'S GAME LOG</span>
          <ChevronDown
            class="w-4 h-4 transition-transform duration-150 group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <div class="px-4 py-3 border-t" style="border-color: var(--border-stone)">
          <ul v-if="secret.activeGames.length" class="flex flex-wrap gap-2">
            <li
              v-for="game in secret.activeGames"
              :key="game"
              class="px-2.5 py-1 border rounded-[2px] text-[11px] uppercase tracking-[0.05em]"
              style="border-color: var(--border-primary); background-color: var(--bg-ground)"
            >
              {{ game }}
            </li>
          </ul>
          <p v-else class="text-[12px]" style="color: var(--ink-muted)">
            No games queued for tonight.
          </p>
        </div>
      </details>
    </div>

    <!-- Optional Private Note -->
    <div
      v-if="secret.privateNote"
      class="tactile-card p-4 flex flex-col gap-1.5"
    >
      <span
        class="text-[10px] font-semibold uppercase tracking-[0.08em]"
        style="color: var(--ink-muted)"
      >
        ARCHITECT DISPATCH // PRIVATE NOTE
      </span>
      <p class="text-[12px] leading-[1.6]">
        {{ secret.privateNote }}
      </p>
    </div>
  </section>
</template>
