<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Check,
  Compass,
  Copy,
  Expand,
  ExternalLink,
  Maximize2,
  Minimize2,
  Phone,
  Car,
} from 'lucide-vue-next';
import {
  RESORT_HQ,
  RESORT_POIS,
  RESORT_TAXIS,
  type ResortPoi,
} from '@resort/data/resortMap';

const mapContainer = ref<HTMLElement | null>(null);
const selectedId = ref<string>(RESORT_HQ.name ? 'resort-hq' : RESORT_POIS[0].id);
const copiedKey = ref<string | null>(null);
const isFullscreen = ref(false);

let mapInstance: L.Map | null = null;
let resizeObserver: ResizeObserver | null = null;
const markersMap = new Map<string, L.Marker>();
let resetTimer: number | undefined;

function markCopied(key: string) {
  copiedKey.value = key;
  if (resetTimer) window.clearTimeout(resetTimer);
  resetTimer = window.setTimeout(() => {
    copiedKey.value = null;
  }, 1800);
}

async function copyText(key: string, value: string) {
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
      // Clipboard unavailable
    }
  }
}

function buildMarkerIcon(poi: ResortPoi, isActive: boolean) {
  const isHq = poi.category === 'resort';
  const classes = [
    'resort-poi-marker',
    isHq ? 'is-hq' : 'is-poi',
    isActive ? 'is-active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return L.divIcon({
    className: 'resort-poi-marker-wrap',
    html: `<span class="${classes}">${poi.code}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function updateMarkerStyles(activeId: string) {
  for (const poi of RESORT_POIS) {
    const marker = markersMap.get(poi.id);
    if (marker) {
      marker.setIcon(buildMarkerIcon(poi, poi.id === activeId));
      marker.setZIndexOffset(poi.id === activeId ? 1000 : poi.category === 'resort' ? 500 : 0);
    }
  }
}

function focusPoi(poi: ResortPoi) {
  selectedId.value = poi.id;
  updateMarkerStyles(poi.id);
  const marker = markersMap.get(poi.id);
  if (mapInstance && marker) {
    mapInstance.flyTo([poi.lat, poi.lng], 16, { duration: 0.45 });
    marker.openPopup();
  }
}

function fitAllPins() {
  if (!mapInstance) return;
  const bounds = L.latLngBounds(RESORT_POIS.map((p) => [p.lat, p.lng] as [number, number]));
  mapInstance.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
}

function invalidateMapSize() {
  if (!mapInstance) return;
  window.setTimeout(() => {
    mapInstance?.invalidateSize();
  }, 160);
}

async function setFullscreen(next: boolean) {
  if (isFullscreen.value === next) return;
  isFullscreen.value = next;
  if (typeof document !== 'undefined') {
    document.body.style.overflow = next ? 'hidden' : '';
  }
  await nextTick();
  if (mapInstance) {
    if (next) {
      mapInstance.scrollWheelZoom.enable();
    } else {
      mapInstance.scrollWheelZoom.disable();
    }
    const refresh = () => {
      mapInstance?.invalidateSize({ animate: false, pan: false });
    };
    requestAnimationFrame(() => {
      refresh();
      fitAllPins();
    });
    window.setTimeout(refresh, 180);
  }
}

function toggleFullscreen() {
  void setFullscreen(!isFullscreen.value);
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) {
    void setFullscreen(false);
  }
}

defineExpose({ invalidateMapSize });

onMounted(() => {
  if (!mapContainer.value) return;

  mapInstance = L.map(mapContainer.value, {
    center: [RESORT_HQ.lat, RESORT_HQ.lng],
    zoom: 15,
    zoomControl: true,
    attributionControl: true,
    scrollWheelZoom: false,
  });

  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
      maxZoom: 19,
    },
  ).addTo(mapInstance);

  for (const poi of RESORT_POIS) {
    const marker = L.marker([poi.lat, poi.lng], {
      icon: buildMarkerIcon(poi, poi.id === selectedId.value),
      zIndexOffset: poi.category === 'resort' ? 500 : 0,
    }).addTo(mapInstance);

    const popupHtml = `
      <div style="font-family: 'IBM Plex Mono', monospace; font-size: 11px; line-height: 1.45; min-width: 170px;">
        <div style="font-weight: 700; text-transform: uppercase; margin-bottom: 2px;">${escapeHtml(poi.code)} · ${escapeHtml(poi.name)}</div>
        <div style="opacity: 0.8; margin-bottom: 6px;">${escapeHtml(poi.note)}</div>
        <a href="${escapeHtml(poi.mapsUrl)}" target="_blank" rel="noopener noreferrer" style="font-weight: 700; text-transform: uppercase; text-decoration: underline; color: #9E3B33;">
          OPEN IN GOOGLE MAPS ↗
        </a>
      </div>
    `;
    marker.bindPopup(popupHtml);
    marker.on('click', () => {
      selectedId.value = poi.id;
      updateMarkerStyles(poi.id);
    });

    markersMap.set(poi.id, marker);
  }

  fitAllPins();

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      mapInstance?.invalidateSize({ animate: false, pan: false });
    });
    resizeObserver.observe(mapContainer.value);
  }

  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
  }
  if (resetTimer) window.clearTimeout(resetTimer);
  mapInstance?.remove();
  mapInstance = null;
  markersMap.clear();
});
</script>

<template>
  <div class="border-t divide-y" style="border-color: var(--border-stone)">
    <!-- Resort HQ Address & GPS -->
    <div class="px-4 py-3 flex flex-col gap-2.5" style="border-color: var(--border-stone)">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <Compass class="w-3.5 h-3.5 shrink-0" style="color: var(--accent-crimson)" aria-hidden="true" />
          <span class="text-[11px] font-semibold uppercase tracking-[0.08em] truncate">
            RESORT HQ // {{ RESORT_HQ.name }}
          </span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span
            class="px-2 py-0.5 border rounded-[2px] text-[10px] font-bold uppercase tracking-[0.08em]"
            style="border-color: var(--accent-crimson); color: var(--accent-crimson); background-color: var(--bg-ground)"
          >
            APT {{ RESORT_HQ.apartment }}
          </span>
          <a
            :href="RESORT_HQ.mapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px] shrink-0"
          >
            <span>MAPS</span>
            <ExternalLink class="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div class="flex items-center justify-between gap-3">
        <div class="flex flex-col gap-0.5 min-w-0">
          <span class="text-[10px] font-medium uppercase tracking-[0.08em]" style="color: var(--ink-muted)">
            ADDRESS &amp; APARTMENT
          </span>
          <span class="text-[12px] font-medium break-words">
            {{ RESORT_HQ.address }} · <strong>Apt {{ RESORT_HQ.apartment }}</strong>
          </span>
        </div>
        <button
          type="button"
          class="tactile-btn-secondary shrink-0"
          aria-label="Copy resort address"
          @click="copyText('hq-address', `${RESORT_HQ.name}, Apt ${RESORT_HQ.apartment}, ${RESORT_HQ.address}`)"
        >
          <Check v-if="copiedKey === 'hq-address'" class="w-3 h-3" aria-hidden="true" />
          <Copy v-else class="w-3 h-3" aria-hidden="true" />
          <span>{{ copiedKey === 'hq-address' ? 'COPIED' : 'COPY' }}</span>
        </button>
      </div>

      <div
        class="pt-2 border-t flex items-center justify-between gap-3"
        style="border-color: var(--border-stone)"
      >
        <div class="flex flex-col gap-0.5 min-w-0">
          <span class="text-[10px] font-medium uppercase tracking-[0.08em]" style="color: var(--ink-muted)">
            GPS COORDINATES
          </span>
          <span class="text-[12px] font-semibold tabular-nums break-all">
            {{ RESORT_HQ.gps }}
          </span>
        </div>
        <button
          type="button"
          class="tactile-btn-secondary shrink-0"
          aria-label="Copy resort GPS coordinates"
          @click="copyText('hq-gps', RESORT_HQ.gps)"
        >
          <Check v-if="copiedKey === 'hq-gps'" class="w-3 h-3" aria-hidden="true" />
          <Copy v-else class="w-3 h-3" aria-hidden="true" />
          <span>{{ copiedKey === 'hq-gps' ? 'COPIED' : 'COPY' }}</span>
        </button>
      </div>
    </div>

    <!-- Interactive Map -->
    <div
      :class="
        isFullscreen
          ? 'fixed inset-0 z-[1000] flex flex-col overscroll-contain'
          : 'relative'
      "
      :style="{
        borderColor: 'var(--border-stone)',
        backgroundColor: isFullscreen ? 'var(--bg-ground)' : undefined,
      }"
    >
      <div
        v-if="isFullscreen"
        class="px-3 py-2.5 border-b flex items-center justify-between gap-2 shrink-0"
        style="border-color: var(--border-primary); background-color: var(--bg-surface)"
      >
        <span class="text-[11px] font-semibold uppercase tracking-[0.08em] truncate">
          BANSKO AREA MAP // POIS
        </span>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
            @click="fitAllPins"
          >
            <Maximize2 class="w-3 h-3" aria-hidden="true" />
            <span>ALL PINS</span>
          </button>
          <button
            type="button"
            class="tactile-btn-primary !px-2.5 !py-1 !text-[10px]"
            aria-label="Exit fullscreen map"
            @click="toggleFullscreen"
          >
            <Minimize2 class="w-3 h-3" aria-hidden="true" />
            <span>CLOSE</span>
          </button>
        </div>
      </div>

      <div :class="isFullscreen ? 'relative flex-1 min-h-0' : 'relative h-[280px]'">
        <!-- Keep static class only: dynamic :class would overwrite Leaflet's .leaflet-container classes -->
        <div
          ref="mapContainer"
          role="region"
          aria-label="Interactive map of resort and nearby points of interest in Bansko"
          class="absolute inset-0 z-0"
        />

        <div
          v-if="!isFullscreen"
          class="absolute top-2.5 right-2.5 z-[400] flex items-center gap-1.5"
        >
          <button
            type="button"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
            @click="fitAllPins"
          >
            <Maximize2 class="w-3 h-3" aria-hidden="true" />
            <span>ALL PINS</span>
          </button>
          <button
            type="button"
            class="tactile-btn-primary !px-2 !py-1 !text-[10px]"
            aria-label="Open map in fullscreen"
            @click="toggleFullscreen"
          >
            <Expand class="w-3 h-3" aria-hidden="true" />
            <span>FULLSCREEN</span>
          </button>
        </div>
      </div>

      <!-- Vertical POI Switcher Block in Fullscreen -->
      <div
        v-if="isFullscreen"
        class="border-t max-h-[32dvh] overflow-y-auto divide-y shrink-0"
        style="border-color: var(--border-primary); background-color: var(--bg-surface)"
      >
        <div
          v-for="poi in RESORT_POIS"
          :key="`fs-${poi.id}`"
          class="px-3 py-2 flex items-center justify-between gap-2 transition-colors duration-100"
          :style="{
            borderColor: 'var(--border-stone)',
            backgroundColor: selectedId === poi.id ? 'var(--bg-muted)' : 'transparent',
          }"
        >
          <button
            type="button"
            class="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer bg-transparent border-0 p-0 text-inherit"
            @click="focusPoi(poi)"
          >
            <span
              class="inline-flex items-center justify-center w-6 h-6 border rounded-[2px] text-[10px] font-bold tabular-nums shrink-0"
              :style="{
                backgroundColor:
                  poi.category === 'resort' ? 'var(--accent-crimson)' : 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-ink)',
                borderColor: 'var(--border-primary)',
              }"
            >
              {{ poi.code }}
            </span>
            <span class="flex flex-col min-w-0">
              <span class="text-[11px] font-semibold uppercase tracking-[0.04em] truncate">
                {{ poi.name }}
              </span>
              <span class="text-[10px] truncate" style="color: var(--ink-muted)">
                {{ poi.badge }}<template v-if="poi.distance"> · {{ poi.distance }}</template>
              </span>
            </span>
          </button>

          <a
            :href="poi.mapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px] shrink-0"
            :aria-label="`Open ${poi.name} in Google Maps`"
          >
            <span>MAPS</span>
            <ExternalLink class="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>

    <!-- POI Directory List -->
    <div class="divide-y" style="border-color: var(--border-stone)">
      <div
        v-for="poi in RESORT_POIS"
        :key="poi.id"
        class="px-4 py-3 flex flex-col gap-2 transition-colors duration-100"
        :style="{
          borderColor: 'var(--border-stone)',
          backgroundColor: selectedId === poi.id ? 'var(--bg-muted)' : 'transparent',
        }"
      >
        <div class="flex items-start justify-between gap-2">
          <button
            type="button"
            class="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer bg-transparent border-0 p-0 text-inherit"
            @click="focusPoi(poi)"
          >
            <span
              class="inline-flex items-center justify-center w-6 h-6 border rounded-[2px] text-[10px] font-bold tabular-nums shrink-0 mt-0.5"
              :style="{
                backgroundColor: poi.category === 'resort' ? 'var(--accent-crimson)' : 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-ink)',
                borderColor: 'var(--border-primary)',
              }"
            >
              {{ poi.code }}
            </span>
            <span class="flex flex-col gap-0.5 min-w-0">
              <span class="text-[12px] font-semibold uppercase tracking-[0.04em] leading-snug">
                {{ poi.name }}
              </span>
              <span class="text-[11px] leading-[1.4]" style="color: var(--ink-muted)">
                {{ poi.note }}
              </span>
              <span
                v-if="poi.address || poi.distance"
                class="text-[10px] leading-[1.4] tabular-nums"
                style="color: var(--ink-muted)"
              >
                <template v-if="poi.distance">{{ poi.distance }}</template>
                <template v-if="poi.distance && poi.address"> · </template>
                <template v-if="poi.address">{{ poi.address }}</template>
              </span>
            </span>
          </button>

          <span
            class="px-1.5 py-0.5 border rounded-[2px] text-[9px] font-semibold uppercase tracking-[0.06em] shrink-0"
            :style="{
              borderColor: poi.category === 'grocery-24' ? 'var(--accent-crimson)' : 'var(--border-primary)',
              color: poi.category === 'grocery-24' ? 'var(--accent-crimson)' : 'var(--ink)',
              backgroundColor: 'var(--bg-ground)',
            }"
          >
            {{ poi.badge }}
          </span>
        </div>

        <div class="flex items-center gap-2 pl-[34px] flex-wrap">
          <button
            type="button"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
            @click="focusPoi(poi)"
          >
            <span>SHOW ON MAP</span>
          </button>
          <a
            :href="poi.mapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
          >
            <span>GOOGLE MAPS</span>
            <ExternalLink class="w-3 h-3" aria-hidden="true" />
          </a>
          <a
            v-if="poi.phone"
            :href="`tel:${poi.phone.replaceAll(' ', '')}`"
            class="tactile-btn-secondary !px-2 !py-1 !text-[10px]"
          >
            <Phone class="w-3 h-3" aria-hidden="true" />
            <span>CALL</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Taxi Dispatch Section -->
    <div class="px-4 py-3 flex flex-col gap-2.5" style="border-color: var(--border-stone)">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <Car class="w-3.5 h-3.5 shrink-0" style="color: var(--accent-navy)" aria-hidden="true" />
          <span class="text-[11px] font-semibold uppercase tracking-[0.08em]">
            TAXI BANSKO // DISPATCH
          </span>
        </div>
        <span
          class="px-1.5 py-0.5 border rounded-[2px] text-[9px] font-semibold uppercase tracking-[0.08em]"
          style="border-color: var(--border-primary); background-color: var(--bg-ground)"
        >
          24/7
        </span>
      </div>

      <p class="text-[11px] leading-[1.45]" style="color: var(--ink-muted)">
        Для подачі вказуйте: <strong style="color: var(--ink)">Winslow Infinity, 7 Karamanitsa St (Apt {{ RESORT_HQ.apartment }})</strong>.
      </p>

      <div class="flex flex-col gap-2">
        <div
          v-for="taxi in RESORT_TAXIS"
          :key="taxi.id"
          class="pt-2 first:pt-0 first:border-t-0 border-t flex items-center justify-between gap-2"
          style="border-color: var(--border-stone)"
        >
          <div class="flex flex-col gap-0.5 min-w-0">
            <span class="text-[11px] font-semibold uppercase tracking-[0.05em]">
              {{ taxi.name }}
            </span>
            <span class="text-[12px] font-semibold tabular-nums">
              {{ taxi.phone }}
            </span>
            <span class="text-[10px] leading-[1.35]" style="color: var(--ink-muted)">
              {{ taxi.note }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <a
              :href="taxi.telHref"
              class="tactile-btn-primary !px-2.5 !py-1.5 !text-[10px]"
              :aria-label="`Call ${taxi.name}`"
            >
              <Phone class="w-3 h-3" aria-hidden="true" />
              <span>CALL</span>
            </a>
            <button
              type="button"
              class="tactile-btn-secondary !px-2 !py-1.5 !text-[10px]"
              :aria-label="`Copy ${taxi.name} phone`"
              @click="copyText(taxi.id, taxi.phone)"
            >
              <Check v-if="copiedKey === taxi.id" class="w-3 h-3" aria-hidden="true" />
              <Copy v-else class="w-3 h-3" aria-hidden="true" />
              <span>{{ copiedKey === taxi.id ? 'OK' : 'COPY' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
