<script setup lang="ts">
import { Lock, LogIn } from 'lucide-vue-next';

defineProps<{
  busy?: boolean;
  isFirebaseConfigured: boolean;
  errorMessage?: string | null;
}>();

defineEmits<{
  signIn: [];
}>();
</script>

<template>
  <section aria-label="Restricted Access Gate" class="tactile-card p-5 flex flex-col gap-4">
    <div
      class="flex items-center justify-between gap-2 border-b pb-3"
      style="border-color: var(--border-stone)"
    >
      <div class="flex items-center gap-2">
        <Lock class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span class="text-[12px] font-semibold uppercase tracking-[0.08em]">
          RESTRICTED ACCESS // AUTH REQUIRED
        </span>
      </div>
      <span
        class="text-[10px] uppercase tracking-[0.08em] px-1.5 py-0.5 border rounded-[2px]"
        style="border-color: var(--border-stone); color: var(--ink-muted)"
      >
        LOCKED
      </span>
    </div>

    <p class="text-[12px] leading-[1.6]" style="color: var(--ink-muted)">
      Wi-Fi credentials, keypad access, house protocol, and game log are protected behind Firestore
      security rules. Verify your assigned Google account to unlock this pass.
    </p>

    <div
      v-if="!isFirebaseConfigured"
      class="p-3 border rounded-[2px] text-[11px] leading-[1.5]"
      style="border-color: var(--accent-crimson); color: var(--accent-crimson)"
    >
      FIREBASE CONFIG MISSING: Populate <code class="font-semibold">VITE_FIREBASE_*</code> in
      <code class="font-semibold">.env</code> (see <code class="font-semibold">.env.example</code>)
      and enable <code class="font-semibold">Google Sign-In</code> in Firebase Console.
    </div>

    <div
      v-if="errorMessage"
      role="alert"
      class="p-3 border rounded-[2px] text-[11px] leading-[1.5]"
      style="border-color: var(--accent-crimson); color: var(--accent-crimson)"
    >
      {{ errorMessage }}
    </div>

    <button
      type="button"
      class="tactile-btn-primary w-full"
      :disabled="busy || !isFirebaseConfigured"
      @click="$emit('signIn')"
    >
      <LogIn class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{{ busy ? 'VERIFYING ACCOUNT...' : 'SIGN IN WITH GOOGLE' }}</span>
    </button>
  </section>
</template>
