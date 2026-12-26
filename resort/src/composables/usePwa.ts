import { onMounted, onUnmounted, ref } from 'vue';

declare const __RESORT_BUILD_ID__: string;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'resort-pwa-install-dismissed';
const UPDATE_POLL_INTERVAL_MS = 15 * 60 * 1000;

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaMatch || iosStandalone;
}

export function usePwa() {
  const updateAvailable = ref(false);
  const updating = ref(false);
  const canInstall = ref(false);
  const installing = ref(false);

  let registration: ServiceWorkerRegistration | null = null;
  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  let pollTimer: number | undefined;
  let reloading = false;
  let lastVersionCheck = 0;

  async function checkVersionManifest() {
    if (!import.meta.env.PROD || typeof window === 'undefined') return;
    const now = Date.now();
    if (now - lastVersionCheck < 15_000) return;
    lastVersionCheck = now;

    try {
      const response = await fetch(`/version.json?t=${now}`, { cache: 'no-store' });
      if (!response.ok) return;
      const data = (await response.json()) as { buildId?: string };
      if (data.buildId && typeof __RESORT_BUILD_ID__ === 'string' && data.buildId !== __RESORT_BUILD_ID__) {
        updateAvailable.value = true;
        await registration?.update();
      }
    } catch {
      // Offline or unreachable — skip silently
    }
  }

  async function checkForUpdates() {
    if (!import.meta.env.PROD) return;
    try {
      await registration?.update();
    } catch {
      // Offline or SW update check failed
    }
    await checkVersionManifest();
  }

  function bindRegistrationListeners(reg: ServiceWorkerRegistration) {
    if (reg.waiting && navigator.serviceWorker.controller) {
      updateAvailable.value = true;
    }

    reg.addEventListener('updatefound', () => {
      const newWorker = reg.installing;
      if (!newWorker) return;

      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          updateAvailable.value = true;
        }
      });
    });
  }

  function handleControllerChange() {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  }

  function handleVisibilityChange() {
    if (document.visibilityState === 'visible') {
      void checkForUpdates();
    }
  }

  function handleOnline() {
    void checkForUpdates();
  }

  function handleBeforeInstallPrompt(event: Event) {
    event.preventDefault();
    if (isStandaloneMode()) return;
    try {
      if (window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1') return;
    } catch {
      // sessionStorage unavailable
    }
    deferredPrompt = event as BeforeInstallPromptEvent;
    canInstall.value = true;
  }

  function handleAppInstalled() {
    deferredPrompt = null;
    canInstall.value = false;
  }

  async function applyUpdate() {
    if (updating.value) return;
    updating.value = true;

    try {
      if (registration?.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        // Fallback reload in case controllerchange does not fire promptly
        window.setTimeout(() => {
          if (!reloading) {
            reloading = true;
            window.location.reload();
          }
        }, 1200);
        return;
      }

      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((key) => key.startsWith('resort-pwa-')).map((key) => caches.delete(key)),
        );
      }
      await registration?.update();
      reloading = true;
      window.location.reload();
    } catch {
      window.location.reload();
    }
  }

  async function promptInstall() {
    if (!deferredPrompt || installing.value) return;
    installing.value = true;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        canInstall.value = false;
      }
      deferredPrompt = null;
    } finally {
      installing.value = false;
    }
  }

  function dismissInstall() {
    canInstall.value = false;
    deferredPrompt = null;
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }

  onMounted(async () => {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    try {
      registration = await navigator.serviceWorker.register('/sw.js', {
        updateViaCache: 'none',
      });
      bindRegistrationListeners(registration);
      void checkForUpdates();
    } catch {
      // Service worker registration failed — app still works normally
    }

    pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates();
      }
    }, UPDATE_POLL_INTERVAL_MS);
  });

  onUnmounted(() => {
    if (typeof window === 'undefined') return;
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', handleAppInstalled);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    }
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('online', handleOnline);
    if (pollTimer) window.clearInterval(pollTimer);
  });

  return {
    updateAvailable,
    updating,
    canInstall,
    installing,
    applyUpdate,
    promptInstall,
    dismissInstall,
  };
}
