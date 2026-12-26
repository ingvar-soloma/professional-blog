<script setup lang="ts">
import { computed, ref } from 'vue';
import { MapPin, ChevronDown, Copy, Check, Wifi } from 'lucide-vue-next';
import type { PassSecret, WifiNetwork } from '@resort/types/pass';
import ResortPoiMap from '@resort/components/ResortPoiMap.vue';

const props = defineProps<{
  secret: PassSecret;
}>();

const poiMapRef = ref<InstanceType<typeof ResortPoiMap> | null>(null);

function handleMapAccordionToggle(event: Event) {
  const details = event.target as HTMLDetailsElement | null;
  if (details?.open) {
    poiMapRef.value?.invalidateMapSize();
  }
}

const DEFAULT_RESORT_WIFI: WifiNetwork[] = [
  {
    id: 'huawei-fast',
    label: 'FAST WI-FI',
    badge: 'GB LIMIT',
    note: 'Швидкий, але лімітований по ГБ',
    ssids: ['HUAWEI_B535_7270', 'HUAWEI_B535_7270_5G'],
    pass: 'YaH7FG8Mt2D',
  },
  {
    id: 'infinity-unlimited',
    label: 'UNLIMITED WI-FI',
    badge: 'MAY BE SLOW',
    note: 'Безлімітний, але може бути повільний',
    ssids: ['Infinity WFi A3'],
    pass: '!bansko007@',
  },
];

interface ProtocolRule {
  code: string;
  tag: string;
  text: string;
}

const DEFAULT_HOUSE_RULES: ProtocolRule[] = [
  {
    code: '01',
    tag: 'HARDWARE LIMIT',
    text: 'Ліве плече хоста тимчасово в режимі read-only (перелом ключиці). Обійми, поплескування та будь-яка фізична взаємодія — строго з правого флангу.',
  },
  {
    code: '02',
    tag: 'BANDWIDTH POLICY',
    text: 'Швидкий Wi-Fi (HUAWEI) має ліміт по ГБ — бережемо його для карт, месенджерів і роботи. Для важких бекапів iCloud і 4K-відео перемикайтесь на безлімітний Infinity.',
  },
  {
    code: '03',
    tag: 'SPA STEALTH MODE',
    text: 'Доступ у місцеве СПА для мешканців безкоштовний. Головне правило — заходити з впевненим виглядом, брати свої рушники й не ставити зайвих запитань на рецепції.',
  },
  {
    code: '04',
    tag: 'DIRECT API ONLY',
    text: 'Натяки й телепатія не підтримуються (deprecated). Хочеться вина, чаю, тиші, відкрити вікно чи змінити план — просто скажіть прямо.',
  },
  {
    code: '05',
    tag: 'AUTONOMY MODE',
    text: 'Нуль зобов\'язань розважати одне одного 24/7. Захотілося годинку посидіти в тиші, позалипати в телефон або вийти прогулятися окремо — це абсолютно нормальний стан системи.',
  },
  {
    code: '06',
    tag: 'WATER & CLIMATE',
    text: 'Вода з-під крана в Банско — гірська й чиста, її можна пити. Якщо в апартаменті занадто жарко або холодно — не терпіть, налаштуємо клімат.',
  },
  {
    code: '07',
    tag: 'WINE EXCEPTION',
    text: 'Лікар офіційно дозволив хосту вино, але система контролю координації досі на мінімалках — рятувати хоста від падінь дозволено.',
  },
];

const wifiNetworks = computed<WifiNetwork[]>(() => {
  if (props.secret.wifiNetworks?.length) {
    return props.secret.wifiNetworks;
  }
  return DEFAULT_RESORT_WIFI;
});

const hasCustomWifi = computed(() => {
  const ssid = props.secret.wifiSsid.trim();
  const pass = props.secret.wifiPass.trim();
  if (!ssid && !pass) return false;
  const knownSsids = new Set(wifiNetworks.value.flatMap((net) => net.ssids));
  return !ssid || !knownSsids.has(ssid);
});

const copiedKey = ref<string | null>(null);
let resetTimer: number | undefined;

function markCopied(key: string) {
  copiedKey.value = key;
  if (resetTimer) window.clearTimeout(resetTimer);
  resetTimer = window.setTimeout(() => {
    copiedKey.value = null;
  }, 1800);
}

async function copyField(key: string, value: string) {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    markCopied(key);
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      markCopied(key);
    } catch {
      // Clipboard API not available
    }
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
          <!-- Resort Wi-Fi Networks -->
          <div
            v-for="net in wifiNetworks"
            :key="net.id"
            class="px-4 py-3 flex flex-col gap-2.5"
            style="border-color: var(--border-stone)"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-col gap-0.5 min-w-0">
                <div class="flex items-center gap-1.5">
                  <Wifi class="w-3.5 h-3.5 shrink-0" style="color: var(--accent-navy)" aria-hidden="true" />
                  <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
                    {{ net.label }}
                  </span>
                </div>
                <span class="text-[11px] leading-[1.4]" style="color: var(--ink-muted)">
                  {{ net.note }}
                </span>
              </div>
              <span
                class="px-1.5 py-0.5 border rounded-[2px] text-[9px] font-semibold uppercase tracking-[0.08em] shrink-0"
                style="border-color: var(--border-primary); background-color: var(--bg-ground)"
              >
                {{ net.badge }}
              </span>
            </div>

            <div class="flex flex-col gap-2">
              <div
                v-for="(ssid, ssidIdx) in net.ssids"
                :key="`${net.id}-ssid-${ssidIdx}`"
                class="flex items-center justify-between gap-3"
              >
                <div class="flex flex-col gap-0.5 min-w-0">
                  <span
                    class="text-[10px] font-medium uppercase tracking-[0.08em]"
                    style="color: var(--ink-muted)"
                  >
                    {{ net.ssids.length > 1 ? `NETWORK SSID (${ssidIdx + 1})` : 'NETWORK SSID' }}
                  </span>
                  <span class="text-[13px] font-medium tabular-nums break-all">
                    {{ ssid }}
                  </span>
                </div>
                <button
                  type="button"
                  class="tactile-btn-secondary shrink-0"
                  :aria-label="`Copy Wi-Fi network ${ssid}`"
                  @click="copyField(`${net.id}-ssid-${ssidIdx}`, ssid)"
                >
                  <Check v-if="copiedKey === `${net.id}-ssid-${ssidIdx}`" class="w-3 h-3" aria-hidden="true" />
                  <Copy v-else class="w-3 h-3" aria-hidden="true" />
                  <span>{{ copiedKey === `${net.id}-ssid-${ssidIdx}` ? 'COPIED' : 'COPY' }}</span>
                </button>
              </div>

              <div
                class="pt-2 border-t flex items-center justify-between gap-3"
                style="border-color: var(--border-stone)"
              >
                <div class="flex flex-col gap-0.5 min-w-0">
                  <span
                    class="text-[10px] font-medium uppercase tracking-[0.08em]"
                    style="color: var(--ink-muted)"
                  >
                    PASSPHRASE
                  </span>
                  <span class="text-[13px] font-semibold tabular-nums break-all">
                    {{ net.pass }}
                  </span>
                </div>
                <button
                  type="button"
                  class="tactile-btn-secondary shrink-0"
                  :aria-label="`Copy password for ${net.label}`"
                  @click="copyField(`${net.id}-pass`, net.pass)"
                >
                  <Check v-if="copiedKey === `${net.id}-pass`" class="w-3 h-3" aria-hidden="true" />
                  <Copy v-else class="w-3 h-3" aria-hidden="true" />
                  <span>{{ copiedKey === `${net.id}-pass` ? 'COPIED' : 'COPY' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Optional Pass-Specific Custom Wi-Fi -->
          <template v-if="hasCustomWifi">
            <div
              class="px-4 py-3 flex items-center justify-between gap-3"
              style="border-color: var(--border-stone)"
            >
              <div class="flex flex-col gap-0.5 min-w-0">
                <span
                  class="text-[10px] font-medium uppercase tracking-[0.08em]"
                  style="color: var(--ink-muted)"
                >
                  ASSIGNED NETWORK SSID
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
                  ASSIGNED PASSPHRASE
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
          </template>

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

      <!-- Module 2: AREA MAP, POIS & TAXI -->
      <details
        class="group"
        open
        style="border-color: var(--border-primary)"
        @toggle="handleMapAccordionToggle"
      >
        <summary
          class="flex items-center justify-between px-4 py-3 cursor-pointer text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.06em]"
        >
          <span>AREA MAP, POIS &amp; TAXI</span>
          <ChevronDown
            class="w-4 h-4 transition-transform duration-150 group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <ResortPoiMap ref="poiMapRef" />
      </details>

      <!-- Module 3: HOUSE RULES / PROTOCOL -->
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
          <ol v-if="secret.houseRules.length" class="flex flex-col gap-2.5 text-[12px] leading-[1.5]">
            <li
              v-for="(rule, idx) in secret.houseRules"
              :key="idx"
              class="flex items-start gap-2.5"
            >
              <span
                class="text-[11px] font-semibold tabular-nums shrink-0"
                style="color: var(--ink-muted)"
              >
                {{ String(idx + 1).padStart(2, '0') }}.
              </span>
              <span>{{ rule }}</span>
            </li>
          </ol>
          <ol v-else class="flex flex-col divide-y" style="border-color: var(--border-stone)">
            <li
              v-for="rule in DEFAULT_HOUSE_RULES"
              :key="rule.code"
              class="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1"
              style="border-color: var(--border-stone)"
            >
              <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
                <span style="color: var(--accent-crimson)" class="tabular-nums">{{ rule.code }}</span>
                <span style="color: var(--ink-muted)"> // </span>
                <span>{{ rule.tag }}</span>
              </span>
              <p class="text-[12px] leading-[1.55]" style="color: var(--ink)">
                {{ rule.text }}
              </p>
            </li>
          </ol>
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
