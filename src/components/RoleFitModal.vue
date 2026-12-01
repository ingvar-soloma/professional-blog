<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { X, Check, Minus } from 'lucide-vue-next';
import { getPreviewToken } from '@/composables/useRoleFitStatus';
import { useCvData } from '@/composables/useCvData';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

interface EvidenceMatch {
  requirement: string;
  evidence: string;
  sourceRef: string;
}

interface HonestGap {
  gap: string;
  severity: 'minor' | 'moderate' | 'blocker';
  mitigation: string;
}

interface MatchResult {
  matchScore: number;
  verdict: 'STRONG_FIT' | 'CONDITIONAL_FIT' | 'LOW_FIT';
  verdictLabel: string;
  executiveSummary: string;
  recommendedLens: 'architect_presales' | 'ai_platform_fde';
  recommendedFormat: string;
  evidenceMatches: EvidenceMatch[];
  honestGaps: HonestGap[];
}

const { cvData } = useCvData();
const jobDescription = ref('');
const inputCollapsed = ref(false);
const loading = ref(false);
const errorMsg = ref<string | null>(null);
const result = ref<MatchResult | null>(null);

const analyzeMatch = async () => {
  const jd = jobDescription.value.trim();
  if (jd.length < 50) {
    errorMsg.value = 'Please provide at least 50 characters describing the role.';
    return;
  }
  if (jd.length > 6000) {
    errorMsg.value = 'Job description must be 6,000 characters or fewer.';
    return;
  }

  loading.value = true;
  errorMsg.value = null;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = getPreviewToken();
    if (token) {
      headers['X-Preview-Token'] = token;
    }

    const res = await fetch('/api/public/match-jd', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jobDescription: jd,
        roleLens: 'auto',
        turnstileToken: 'preview-bypass',
      }),
    });

    if (!res.ok) {
      errorMsg.value =
        res.status === 429
          ? 'Daily evaluation quota reached. Please try again tomorrow.'
          : 'Unable to evaluate role fit right now.';
      return;
    }

    result.value = (await res.json()) as MatchResult;
    inputCollapsed.value = true;
  } catch {
    errorMsg.value = 'Network error while connecting to Role Fit evaluator.';
  } finally {
    loading.value = false;
  }
};

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open) {
    emit('close');
  }
};

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 bg-ink/40 dark:bg-dark-surface/85 flex items-center justify-center p-gutter-md print:hidden"
    role="dialog"
    aria-modal="true"
    aria-labelledby="analyzer-heading"
    @click.self="$emit('close')"
  >
    <div
      class="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded bg-surface-elevated dark:bg-dark-surface-elevated border border-outline-variant dark:border-dark-outline-variant"
    >
      <header
        class="px-gutter-lg md:px-gutter-xl py-gutter-md border-b border-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md"
      >
        <div class="flex items-center gap-gutter-sm">
          <span class="w-2 h-2 rounded-full bg-primary dark:bg-dark-primary inline-block shrink-0" aria-hidden="true" />
          <h2 id="analyzer-heading" class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant">
            AI ROLE FIT ANALYZER · POWERED BY RECRUTER AGENT
          </h2>
        </div>

        <button
          type="button"
          aria-label="Close analyzer"
          class="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          @click="$emit('close')"
        >
          <X class="w-4 h-4" />
        </button>
      </header>

      <section class="px-gutter-lg md:px-gutter-xl py-gutter-md border-b border-outline-variant dark:border-dark-outline-variant bg-surface dark:bg-dark-surface">
        <div class="flex items-center justify-between gap-gutter-md mb-gutter-sm">
          <span class="font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
            TARGET JOB DESCRIPTION ({{ jobDescription.length }}/6000)
          </span>
          <button
            v-if="result"
            type="button"
            class="font-mono text-mono-md text-primary dark:text-dark-primary hover:underline cursor-pointer"
            @click="inputCollapsed = !inputCollapsed"
          >
            {{ inputCollapsed ? 'Edit JD' : 'Collapse' }}
          </button>
        </div>

        <div v-show="!inputCollapsed" class="flex flex-col sm:flex-row items-stretch sm:items-end gap-gutter-sm">
          <label for="jd-textarea" class="sr-only">Job Description</label>
          <textarea
            id="jd-textarea"
            v-model="jobDescription"
            rows="3"
            maxlength="6000"
            placeholder="Paste Job Description or role requirements (50–6,000 chars)..."
            class="flex-1 rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated px-gutter-md py-gutter-sm font-body text-body-md text-on-surface dark:text-dark-on-surface placeholder:text-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-primary dark:focus:border-dark-primary resize-none"
          />
          <button
            type="button"
            :disabled="loading"
            class="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-ink dark:bg-dark-on-surface text-on-ink dark:text-dark-surface font-label text-label-lg hover:opacity-90 disabled:opacity-40 shrink-0 cursor-pointer"
            @click="analyzeMatch"
          >
            {{ loading ? 'Evaluating...' : 'Analyze Match' }}
          </button>
        </div>

        <p v-if="errorMsg" class="mt-gutter-sm font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
          {{ errorMsg }}
        </p>
      </section>

      <section v-if="result" class="px-gutter-lg md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
        <div class="flex flex-col sm:flex-row sm:items-start gap-gutter-lg pb-gutter-lg border-b border-outline-variant dark:border-dark-outline-variant">
          <div class="shrink-0">
            <span class="font-mono text-display-lg-mobile md:text-display-lg text-on-surface dark:text-dark-on-surface tabular-nums block">
              {{ result.matchScore }}%
            </span>
          </div>
          <div class="flex flex-col gap-gutter-sm">
            <div>
              <span
                class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm border border-primary/40 dark:border-dark-primary/40 bg-surface dark:bg-dark-surface font-mono text-mono-sm uppercase text-primary dark:text-dark-primary"
              >
                {{ result.verdictLabel }}
              </span>
            </div>
            <p class="font-body text-body-lg text-on-surface dark:text-dark-on-surface text-pretty">
              {{ result.executiveSummary }}
            </p>
          </div>
        </div>

        <div>
          <div class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md">
            EVIDENCE-BACKED MATCHES
          </div>
          <ul class="border-t border-outline-variant dark:border-dark-outline-variant divide-y divide-outline-variant dark:divide-dark-outline-variant">
            <li v-for="(item, idx) in result.evidenceMatches" :key="idx" class="py-gutter-md flex items-start gap-gutter-md">
              <Check class="w-4 h-4 text-primary dark:text-dark-primary shrink-0 mt-1" />
              <div class="font-body text-body-md text-on-surface dark:text-dark-on-surface text-pretty">
                <span>{{ item.requirement }}</span>
                <span class="font-mono text-mono-md text-primary dark:text-dark-primary mx-gutter-xs">→</span>
                <span class="text-on-surface-variant dark:text-dark-on-surface-variant">{{ item.evidence }}</span>
              </div>
            </li>
          </ul>
        </div>

        <div v-if="result.honestGaps?.length">
          <div class="font-mono text-mono-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md">
            HONEST GAPS &amp; MITIGATION
          </div>
          <ul class="border-t border-outline-variant dark:border-dark-outline-variant divide-y divide-outline-variant dark:divide-dark-outline-variant">
            <li v-for="(gap, idx) in result.honestGaps" :key="idx" class="py-gutter-md flex items-start gap-gutter-md">
              <Minus class="w-4 h-4 text-on-surface-variant dark:text-dark-on-surface-variant shrink-0 mt-1" />
              <div class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                <span class="text-on-surface dark:text-dark-on-surface">{{ gap.gap }}</span>
                <span class="font-mono text-mono-md mx-gutter-xs">→</span>
                <span>{{ gap.mitigation }}</span>
              </div>
            </li>
          </ul>
        </div>
      </section>

      <footer
        v-if="result"
        class="px-gutter-lg md:px-gutter-xl py-gutter-md border-t border-outline-variant dark:border-dark-outline-variant bg-surface dark:bg-dark-surface flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <span class="font-mono text-mono-md text-on-surface-variant dark:text-dark-on-surface-variant">
          Recommended: {{ result.recommendedFormat }}
        </span>
        <div class="flex items-center gap-gutter-sm">
          <a
            :href="`mailto:${cvData.header.email}?subject=15-min%20Intro%20—%20Role%20Fit`"
            class="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded border border-outline-variant dark:border-dark-outline-variant bg-surface-elevated dark:bg-dark-surface-elevated text-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-outline dark:hover:border-dark-outline"
          >
            Book 15-min Intro
          </a>
        </div>
      </footer>
    </div>
  </div>
</template>
