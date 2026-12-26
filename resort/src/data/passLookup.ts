import rawPasses from '@resort/data/passes.json';
import type { PublicPass } from '@resort/types/pass';

export const PUBLIC_PASSES: PublicPass[] = rawPasses as PublicPass[];

export function normalizePassInput(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  // Allow entering "PASS-2026-2536" or "2536" or "root" or "134269"
  const passPrefixMatch = cleaned.match(/^pass-\d{4}-(.+)$/);
  const candidate = passPrefixMatch ? passPrefixMatch[1].replace(/-/g, '') : cleaned;
  return candidate;
}

export function resolvePassSlug(raw: string): string | null {
  const normalized = normalizePassInput(raw);
  if (!normalized) return null;

  const exact = PUBLIC_PASSES.find((p) => p.slug.toLowerCase() === normalized);
  if (exact) return exact.slug;

  const byAlias = PUBLIC_PASSES.find((p) =>
    p.aliases?.some((alias) => alias.toLowerCase() === normalized),
  );
  if (byAlias) return byAlias.slug;

  return null;
}

export function findPassBySlug(slug: string): PublicPass | null {
  const canonical = resolvePassSlug(slug);
  if (!canonical) return null;
  return PUBLIC_PASSES.find((p) => p.slug === canonical) ?? null;
}
