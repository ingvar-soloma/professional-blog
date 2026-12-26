<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  ArrowUpRight,
  Check,
  Copy,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Trash2,
  SlidersHorizontal,
} from 'lucide-vue-next';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '@resort/lib/firebase';
import { PUBLIC_PASSES } from '@resort/data/passLookup';
import type { AccessRequest, AccessRequestStatus, PassSecret } from '@resort/types/pass';

const requests = ref<AccessRequest[]>([]);
const secretsMap = ref<Record<string, Partial<PassSecret>>>({});
const loading = ref(false);
const actionBusy = ref<string | null>(null);
const feedback = ref<string | null>(null);
const copiedSlug = ref<string | null>(null);
const editingSlug = ref<string | null>(null);

interface EditFormState {
  allowedEmail: string;
  location: string;
  wifiSsid: string;
  wifiPass: string;
  doorKeypad: string;
  houseRulesText: string;
  activeGamesText: string;
  privateNote: string;
}

const form = ref<EditFormState>({
  allowedEmail: '',
  location: '',
  wifiSsid: '',
  wifiPass: '',
  doorKeypad: '',
  houseRulesText: '',
  activeGamesText: '',
  privateNote: '',
});

function showFeedback(msg: string) {
  feedback.value = msg;
  window.setTimeout(() => {
    if (feedback.value === msg) feedback.value = null;
  }, 3000);
}

async function loadAdminData() {
  if (!db) return;
  loading.value = true;
  try {
    const [reqSnap, secSnap] = await Promise.all([
      getDocs(collection(db, 'access_requests')),
      getDocs(collection(db, 'secrets')),
    ]);

    const nextRequests: AccessRequest[] = [];
    reqSnap.forEach((d) => {
      const data = d.data();
      const ts = data.requestedAt as Timestamp | undefined;
      nextRequests.push({
        id: d.id,
        slug: String(data.slug || ''),
        uid: String(data.uid || ''),
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        status: (data.status as AccessRequestStatus) || 'pending',
        requestedAtMs: ts?.toMillis?.() ?? 0,
      });
    });
    nextRequests.sort((a, b) => b.requestedAtMs - a.requestedAtMs);
    requests.value = nextRequests;

    const nextSecrets: Record<string, Partial<PassSecret>> = {};
    secSnap.forEach((d) => {
      nextSecrets[d.id] = d.data() as Partial<PassSecret>;
    });
    secretsMap.value = nextSecrets;
  } catch (err: unknown) {
    showFeedback(`SYNC ERROR: ${(err as Error)?.message || 'Check Firestore rules'}`);
  } finally {
    loading.value = false;
  }
}

async function approveRequest(req: AccessRequest) {
  if (!db) return;
  actionBusy.value = req.id;
  try {
    await setDoc(
      doc(db, 'secrets', req.slug),
      {
        allowedEmail: req.email,
        blocked: false,
      },
      { merge: true },
    );
    await setDoc(doc(db, 'access_requests', req.id), { status: 'approved' }, { merge: true });
    showFeedback(`APPROVED ${req.email} FOR /${req.slug}`);
    await loadAdminData();
  } catch (err: unknown) {
    showFeedback(`ERROR: ${(err as Error)?.message || 'Failed to approve'}`);
  } finally {
    actionBusy.value = null;
  }
}

async function blockRequest(req: AccessRequest) {
  if (!db) return;
  actionBusy.value = req.id;
  try {
    await setDoc(doc(db, 'access_requests', req.id), { status: 'blocked' }, { merge: true });
    const current = secretsMap.value[req.slug];
    if (current?.allowedEmail === req.email) {
      await setDoc(
        doc(db, 'secrets', req.slug),
        { allowedEmail: '', blocked: true },
        { merge: true },
      );
    }
    showFeedback(`BLOCKED ${req.email} ON /${req.slug}`);
    await loadAdminData();
  } catch (err: unknown) {
    showFeedback(`ERROR: ${(err as Error)?.message || 'Failed to block'}`);
  } finally {
    actionBusy.value = null;
  }
}

async function deleteRequest(req: AccessRequest) {
  if (!db) return;
  actionBusy.value = req.id;
  try {
    await deleteDoc(doc(db, 'access_requests', req.id));
    requests.value = requests.value.filter((r) => r.id !== req.id);
  } finally {
    actionBusy.value = null;
  }
}

async function revokePass(slug: string) {
  if (!db) return;
  actionBusy.value = `revoke-${slug}`;
  try {
    await setDoc(doc(db, 'secrets', slug), { allowedEmail: '', blocked: true }, { merge: true });
    showFeedback(`REVOKED ACCESS FOR /${slug}`);
    await loadAdminData();
  } finally {
    actionBusy.value = null;
  }
}

function openEditor(slug: string) {
  if (editingSlug.value === slug) {
    editingSlug.value = null;
    return;
  }
  const existing = secretsMap.value[slug] || {};
  form.value = {
    allowedEmail: existing.allowedEmail || '',
    location: existing.location || 'BANSKO, BULGARIA',
    wifiSsid: existing.wifiSsid || '',
    wifiPass: existing.wifiPass || '',
    doorKeypad: existing.doorKeypad || '',
    houseRulesText: Array.isArray(existing.houseRules) ? existing.houseRules.join('\n') : '',
    activeGamesText: Array.isArray(existing.activeGames) ? existing.activeGames.join(', ') : '',
    privateNote: existing.privateNote || '',
  };
  editingSlug.value = slug;
}

async function savePassSecrets(slug: string) {
  if (!db) return;
  actionBusy.value = `save-${slug}`;
  try {
    const houseRules = form.value.houseRulesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const activeGames = form.value.activeGamesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await setDoc(
      doc(db, 'secrets', slug),
      {
        allowedEmail: form.value.allowedEmail.trim(),
        blocked: false,
        location: form.value.location.trim(),
        wifiSsid: form.value.wifiSsid.trim(),
        wifiPass: form.value.wifiPass.trim(),
        doorKeypad: form.value.doorKeypad.trim(),
        houseRules,
        activeGames,
        privateNote: form.value.privateNote.trim(),
      },
      { merge: true },
    );
    showFeedback(`SAVED SECRETS/${slug}`);
    editingSlug.value = null;
    await loadAdminData();
  } catch (err: unknown) {
    showFeedback(`SAVE ERROR: ${(err as Error)?.message || 'Failed'}`);
  } finally {
    actionBusy.value = null;
  }
}

async function copyPassLink(slug: string) {
  const url = `${window.location.origin}/${slug}`;
  try {
    await navigator.clipboard.writeText(url);
    copiedSlug.value = slug;
    window.setTimeout(() => {
      if (copiedSlug.value === slug) copiedSlug.value = null;
    }, 1800);
  } catch {
    // Clipboard unavailable
  }
}

onMounted(() => {
  void loadAdminData();
});
</script>

<template>
  <section aria-label="Architect Admin Console" class="flex flex-col gap-4">
    <!-- Status Toast -->
    <div
      v-if="feedback"
      role="status"
      class="px-3 py-2 border rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.06em]"
      style="border-color: var(--accent-crimson); color: var(--accent-crimson); background-color: var(--bg-surface)"
    >
      {{ feedback }}
    </div>

    <!-- Panel 1: Access Requests (Login Attempts) -->
    <div class="tactile-card overflow-hidden">
      <div
        class="px-4 py-2.5 border-b flex items-center justify-between gap-2"
        style="border-color: var(--border-primary); background-color: var(--bg-muted)"
      >
        <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
          ACCESS REQUESTS // LOGIN LOG ({{ requests.length }})
        </span>
        <button
          type="button"
          class="tactile-btn-secondary"
          :disabled="loading"
          @click="loadAdminData"
        >
          <RefreshCw class="w-3 h-3" :class="{ 'animate-spin': loading }" aria-hidden="true" />
          <span>SYNC</span>
        </button>
      </div>

      <div v-if="requests.length === 0" class="px-4 py-4 text-[11px]" style="color: var(--ink-muted)">
        No unauthorized login attempts logged yet. When a guest signs in on their pass before being
        whitelisted, their request will appear here for 1-click approval.
      </div>

      <div v-else class="divide-y" style="border-color: var(--border-stone)">
        <div
          v-for="req in requests"
          :key="req.id"
          class="px-4 py-3 flex flex-col gap-2"
          style="border-color: var(--border-stone)"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-col gap-0.5 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-[12px] font-semibold uppercase tabular-nums">/{{ req.slug }}</span>
                <span
                  class="text-[10px] font-semibold uppercase px-1.5 py-0.5 border rounded-[2px]"
                  :style="{
                    borderColor:
                      req.status === 'blocked'
                        ? '#9E3B33'
                        : req.status === 'approved'
                          ? 'var(--accent-crimson)'
                          : 'var(--border-stone)',
                    color: req.status === 'blocked' ? '#9E3B33' : 'var(--ink-muted)',
                  }"
                >
                  {{ req.status }}
                </span>
              </div>
              <span class="text-[12px] break-all">{{ req.email }}</span>
              <span class="text-[10px] uppercase" style="color: var(--ink-muted)">
                {{ req.displayName }}
              </span>
            </div>

            <button
              type="button"
              class="p-1.5 border rounded-[2px] cursor-pointer hover:opacity-80 shrink-0"
              style="border-color: var(--border-stone); color: var(--ink-muted)"
              aria-label="Delete log entry"
              :disabled="actionBusy === req.id"
              @click="deleteRequest(req)"
            >
              <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="tactile-btn-primary flex-1 !py-1.5 !text-[10px]"
              :disabled="actionBusy === req.id"
              @click="approveRequest(req)"
            >
              <ShieldCheck class="w-3.5 h-3.5" aria-hidden="true" />
              <span>APPROVE</span>
            </button>
            <button
              type="button"
              class="tactile-btn-secondary flex-1 !py-1.5 !text-[10px]"
              style="border-color: #9E3B33; color: #9E3B33"
              :disabled="actionBusy === req.id"
              @click="blockRequest(req)"
            >
              <ShieldOff class="w-3.5 h-3.5" aria-hidden="true" />
              <span>BLOCK</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Panel 2: Issued Pass Registry & Quick Secrets Editor -->
    <div class="tactile-card overflow-hidden">
      <div
        class="px-4 py-2.5 border-b flex items-center justify-between gap-2"
        style="border-color: var(--border-primary); background-color: var(--bg-muted)"
      >
        <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
          ISSUED PASS REGISTRY &amp; SECRETS
        </span>
        <span class="text-[10px] uppercase tabular-nums" style="color: var(--ink-muted)">
          {{ PUBLIC_PASSES.length }} TOTAL
        </span>
      </div>

      <div class="divide-y" style="border-color: var(--border-stone)">
        <div
          v-for="item in PUBLIC_PASSES"
          :key="item.slug"
          class="px-4 py-3 flex flex-col gap-2.5"
          style="border-color: var(--border-stone)"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-col gap-0.5 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <RouterLink
                  :to="`/${item.slug}`"
                  class="text-[12px] font-semibold uppercase tabular-nums inline-flex items-center gap-1 hover:opacity-80"
                >
                  <span>/{{ item.slug }}</span>
                  <ArrowUpRight class="w-3.5 h-3.5" aria-hidden="true" />
                </RouterLink>
                <span class="text-[11px] uppercase truncate" style="color: var(--ink-muted)">
                  {{ item.fullName }}
                </span>
              </div>
              <span class="text-[11px] break-all" style="color: var(--ink-muted)">
                {{
                  secretsMap[item.slug]?.allowedEmail
                    ? `GRANTED: ${secretsMap[item.slug]?.allowedEmail}`
                    : 'UNASSIGNED'
                }}
              </span>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
                @click="copyPassLink(item.slug)"
              >
                <Check v-if="copiedSlug === item.slug" class="w-3 h-3" aria-hidden="true" />
                <Copy v-else class="w-3 h-3" aria-hidden="true" />
                <span>{{ copiedSlug === item.slug ? 'COPIED' : 'LINK' }}</span>
              </button>
              <button
                type="button"
                class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
                @click="openEditor(item.slug)"
              >
                <SlidersHorizontal class="w-3 h-3" aria-hidden="true" />
                <span>{{ editingSlug === item.slug ? 'CLOSE' : 'EDIT' }}</span>
              </button>
            </div>
          </div>

          <!-- Inline Secrets Editor -->
          <form
            v-if="editingSlug === item.slug"
            class="pt-2 border-t flex flex-col gap-2.5 text-[11px]"
            style="border-color: var(--border-stone)"
            @submit.prevent="savePassSecrets(item.slug)"
          >
            <label class="flex flex-col gap-1">
              <span class="uppercase" style="color: var(--ink-muted)">ALLOWED EMAIL</span>
              <input v-model="form.allowedEmail" type="email" placeholder="guest@gmail.com" class="tactile-input !py-2 !text-[12px]" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="uppercase" style="color: var(--ink-muted)">LOCATION</span>
              <input v-model="form.location" type="text" placeholder="BANSKO, BULGARIA" class="tactile-input !py-2 !text-[12px]" />
            </label>
            <div class="grid grid-cols-2 gap-2">
              <label class="flex flex-col gap-1">
                <span class="uppercase" style="color: var(--ink-muted)">WI-FI SSID</span>
                <input v-model="form.wifiSsid" type="text" class="tactile-input !py-2 !text-[12px]" />
              </label>
              <label class="flex flex-col gap-1">
                <span class="uppercase" style="color: var(--ink-muted)">WI-FI PASS</span>
                <input v-model="form.wifiPass" type="text" class="tactile-input !py-2 !text-[12px]" />
              </label>
            </div>
            <label class="flex flex-col gap-1">
              <span class="uppercase" style="color: var(--ink-muted)">DOOR KEYPAD</span>
              <input v-model="form.doorKeypad" type="text" placeholder="2536#" class="tactile-input !py-2 !text-[12px]" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="uppercase" style="color: var(--ink-muted)">HOUSE RULES (1 PER LINE)</span>
              <textarea v-model="form.houseRulesText" rows="3" class="tactile-input !py-2 !text-[12px]" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="uppercase" style="color: var(--ink-muted)">ACTIVE GAMES (COMMA-SEPARATED)</span>
              <input v-model="form.activeGamesText" type="text" placeholder="Coup, That's Not a Hat" class="tactile-input !py-2 !text-[12px]" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="uppercase" style="color: var(--ink-muted)">PRIVATE NOTE</span>
              <input v-model="form.privateNote" type="text" class="tactile-input !py-2 !text-[12px]" />
            </label>

            <div class="flex items-center gap-2 pt-1">
              <button
                type="submit"
                class="tactile-btn-primary flex-1 !py-2 !text-[11px]"
                :disabled="actionBusy === `save-${item.slug}`"
              >
                <span>{{ actionBusy === `save-${item.slug}` ? 'SAVING...' : 'SAVE SECRETS' }}</span>
              </button>
              <button
                v-if="item.slug !== 'root' && secretsMap[item.slug]?.allowedEmail"
                type="button"
                class="tactile-btn-secondary !py-2 !text-[11px]"
                style="border-color: #9E3B33; color: #9E3B33"
                :disabled="actionBusy === `revoke-${item.slug}`"
                @click="revokePass(item.slug)"
              >
                <span>REVOKE</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>
