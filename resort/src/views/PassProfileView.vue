<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { LogOut, ArrowLeft } from 'lucide-vue-next';
import { findPassBySlug } from '@resort/data/passLookup';
import { usePassAuth } from '@resort/composables/usePassAuth';
import PassCardReplica from '@resort/components/PassCardReplica.vue';
import RestrictedGate from '@resort/components/RestrictedGate.vue';
import AccessDeniedBanner from '@resort/components/AccessDeniedBanner.vue';
import SecretProtocolPanel from '@resort/components/SecretProtocolPanel.vue';
import AdminPassDirectory from '@resort/components/AdminPassDirectory.vue';
import PassNotFoundView from '@resort/views/PassNotFoundView.vue';

import type { PassSecret } from '@resort/types/pass';

const FALLBACK_SECRET: PassSecret = {
  allowedEmail: '',
  location: 'BANSKO, BULGARIA',
  wifiSsid: '',
  wifiPass: '',
  doorKeypad: '',
  houseRules: [],
  activeGames: [],
};

const route = useRoute();

const pass = computed(() => findPassBySlug(String(route.params.slug || '')));
const canonicalSlug = computed(() => pass.value?.slug ?? null);

const {
  user,
  status,
  requestState,
  secret,
  errorMessage,
  busy,
  isFirebaseConfigured,
  signInWithGoogle,
  refreshClearance,
  signOutUser,
} = usePassAuth(canonicalSlug);
</script>

<template>
  <PassNotFoundView v-if="!pass" />

  <div v-else class="tactile-frame">
    <!-- Top Header Bar -->
    <header
      class="flex items-center justify-between gap-2 border-b pb-3"
      style="border-color: var(--border-primary)"
    >
      <RouterLink
        to="/"
        class="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] truncate hover:opacity-80"
      >
        <ArrowLeft class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span class="truncate">SYS.ROUTE: RESORT.INGVARSOLOMA.DEV</span>
      </RouterLink>

      <div class="flex items-center gap-2 shrink-0">
        <span
          class="inline-flex items-center gap-1.5 px-2 py-1 border rounded-[2px] text-[10px] font-semibold uppercase"
          style="background-color: var(--bg-surface); border-color: var(--border-primary)"
        >
          <span style="color: var(--accent-crimson)" aria-hidden="true">●</span>
          <span>{{ pass.theme === 'architect' ? 'ROOT' : 'ACTIVE' }}</span>
        </span>

        <button
          v-if="user"
          type="button"
          class="tactile-btn-secondary"
          :disabled="busy"
          @click="signOutUser"
        >
          <LogOut class="w-3 h-3" aria-hidden="true" />
          <span>SIGN OUT</span>
        </button>
      </div>
    </header>

    <!-- Main Vertical Stack -->
    <main class="flex flex-col gap-6 flex-1">
      <!-- Public CR80 Replica (renders immediately) -->
      <PassCardReplica :pass="pass" />

      <!-- Protected Firestore Block -->
      <div
        v-if="status === 'loading'"
        class="tactile-card p-5 text-[12px] uppercase tracking-[0.08em]"
        style="color: var(--ink-muted)"
      >
        VERIFYING CLEARANCE...
      </div>

      <RestrictedGate
        v-else-if="status === 'unauthenticated' || status === 'unconfigured'"
        :busy="busy"
        :is-firebase-configured="isFirebaseConfigured"
        :error-message="errorMessage"
        @sign-in="signInWithGoogle"
      />

      <AccessDeniedBanner
        v-else-if="status === 'denied'"
        :pass-no="pass.passNo"
        :email="user?.email"
        :request-state="requestState"
        :busy="busy"
        @recheck="refreshClearance"
        @sign-out="signOutUser"
      />

      <SecretProtocolPanel
        v-else-if="status === 'granted' && secret"
        :secret="secret"
      />

      <template v-else-if="status === 'missing'">
        <section
          class="tactile-card px-4 py-3 flex items-center justify-between gap-2 text-[11px]"
          style="border-color: var(--border-stone); color: var(--ink-muted)"
        >
          <span>
            <strong class="uppercase tracking-[0.06em]" style="color: var(--ink)">
              CLEARANCE VERIFIED
            </strong>
            — Firestore <code>secrets/{{ pass.slug }}</code> not customized yet (showing resort defaults).
          </span>
        </section>

        <SecretProtocolPanel :secret="FALLBACK_SECRET" />
      </template>

      <section
        v-else-if="status === 'error'"
        role="alert"
        class="tactile-card p-5 flex flex-col gap-2 text-[12px]"
        style="border-color: var(--accent-crimson); color: var(--accent-crimson)"
      >
        <span class="font-semibold uppercase tracking-[0.08em]">
          TRANSMISSION ERROR
        </span>
        <p>{{ errorMessage || 'Unable to fetch pass protocol.' }}</p>
      </section>

      <!-- Admin Directory (only on /root when Firestore access is verified) -->
      <AdminPassDirectory
        v-if="pass.slug === 'root' && (status === 'granted' || status === 'missing')"
      />
    </main>

    <!-- Archival Footer -->
    <footer
      class="border-t pt-3 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.08em]"
      style="border-color: var(--border-stone); color: var(--ink-muted)"
    >
      <span class="truncate">{{ pass.frontFooter }}</span>
      <span class="shrink-0 tabular-nums">/{{ pass.slug }}</span>
    </footer>
  </div>
</template>
