<script setup lang="ts">
import { ref } from 'vue';
import { ShieldAlert, LogOut, Copy, Check, RefreshCw } from 'lucide-vue-next';
import type { AccessRequestStatus } from '@resort/types/pass';

const props = defineProps<{
  passNo: string;
  email?: string | null;
  requestState?: AccessRequestStatus | null;
  busy?: boolean;
}>();

defineEmits<{
  signOut: [];
  recheck: [];
}>();

const copied = ref(false);

async function copyEmail() {
  if (!props.email) return;
  try {
    await navigator.clipboard.writeText(props.email);
    copied.value = true;
    window.setTimeout(() => {
      copied.value = false;
    }, 1800);
  } catch {
    // Clipboard unavailable
  }
}
</script>

<template>
  <section
    role="alert"
    aria-label="Access Denied"
    class="rounded-[2px] border p-5 flex flex-col gap-4"
    style="
      background-color: #9E3B33;
      border-color: #23211E;
      color: #F8F7F4;
    "
  >
    <div class="flex items-start gap-2.5">
      <ShieldAlert class="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div class="flex flex-col gap-1 min-w-0">
        <span class="text-[12px] font-semibold uppercase tracking-[0.08em] leading-snug">
          {{
            requestState === 'blocked'
              ? `ACCESS BLOCKED FOR PASS ${passNo}`
              : `ACCESS DENIED: EMAIL NOT AUTHORIZED FOR PASS ${passNo}`
          }}
        </span>
        <span class="text-[11px] opacity-90">
          {{
            requestState === 'blocked'
              ? 'This account has been blocked by the Architect.'
              : requestState === 'pending'
                ? 'Request logged for Architect review. Once approved on /root, tap RE-CHECK ACCESS.'
                : 'This credential is bound to a specific holder email in Firestore rules.'
          }}
        </span>
      </div>
    </div>

    <div
      v-if="email"
      class="px-3 py-2 border rounded-[2px] flex items-center justify-between gap-2 text-[11px]"
      style="border-color: rgba(248, 247, 244, 0.35); background-color: rgba(35, 33, 30, 0.25)"
    >
      <span class="font-semibold truncate">
        {{ email }}
      </span>
      <button
        type="button"
        class="px-2 py-1 border rounded-[2px] text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 cursor-pointer"
        style="border-color: #F8F7F4; color: #F8F7F4; background-color: transparent"
        @click="copyEmail"
      >
        <Check v-if="copied" class="w-3 h-3" aria-hidden="true" />
        <Copy v-else class="w-3 h-3" aria-hidden="true" />
        <span>{{ copied ? 'COPIED' : 'COPY' }}</span>
      </button>
    </div>

    <div class="flex flex-col sm:flex-row gap-2">
      <button
        v-if="requestState !== 'blocked'"
        type="button"
        class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 border rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.08em] cursor-pointer transition-opacity duration-100 hover:opacity-90"
        style="background-color: #23211E; color: #F8F7F4; border-color: #F8F7F4"
        :disabled="busy"
        @click="$emit('recheck')"
      >
        <RefreshCw class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>RE-CHECK ACCESS</span>
      </button>

      <button
        type="button"
        class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 border rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.08em] cursor-pointer transition-opacity duration-100 hover:opacity-90"
        style="background-color: #F8F7F4; color: #23211E; border-color: #23211E"
        :disabled="busy"
        @click="$emit('signOut')"
      >
        <LogOut class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>SIGN OUT</span>
      </button>
    </div>
  </section>
</template>
