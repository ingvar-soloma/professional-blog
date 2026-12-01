import { ref, onMounted } from 'vue';

export interface RoleFitStatus {
  enabled: boolean;
  available: boolean;
}

const PREVIEW_TOKEN_KEY = 'ingvarsoloma-preview-fit-token';

const status = ref<RoleFitStatus>({ enabled: false, available: false });
const checked = ref(false);

export function getPreviewToken(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const tokenFromUrl = params.get('preview_fit');
  if (tokenFromUrl) {
    sessionStorage.setItem(PREVIEW_TOKEN_KEY, tokenFromUrl);
    return tokenFromUrl;
  }
  return sessionStorage.getItem(PREVIEW_TOKEN_KEY);
}

export function useRoleFitStatus() {
  const fetchStatus = async () => {
    if (checked.value) return;
    checked.value = true;
    try {
      const token = getPreviewToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['X-Preview-Token'] = token;
      }
      const res = await fetch('/api/public/match-jd/status', { headers });
      if (!res.ok) {
        status.value = { enabled: false, available: false };
        return;
      }
      const data = (await res.json()) as Partial<RoleFitStatus>;
      status.value = {
        enabled: Boolean(data.enabled),
        available: Boolean(data.available),
      };
    } catch {
      // Fail-closed: omit Check Role Fit (AI) UI when API is unavailable or disabled
      status.value = { enabled: false, available: false };
    }
  };

  onMounted(() => {
    void fetchStatus();
  });

  const isRoleFitVisible = () => status.value.enabled && status.value.available;

  return {
    status,
    isRoleFitVisible,
    fetchStatus,
  };
}
