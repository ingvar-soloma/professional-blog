export const SITE_URL = 'https://ingvarsoloma.dev';
export const SITE_NAME = 'Ihor Solomianyi';
export const DEFAULT_TITLE = 'Ihor Solomianyi — Solutions Architect & Practical AI Consultant';
export const DEFAULT_DESCRIPTION =
  'Solutions Architect specializing in technical consulting, presales, practical AI pipelines (RAG, MCP, evaluation), and scalable backend architectures.';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og/default.png`;

export interface SeoMetaOptions {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  image?: string;
  publishedTime?: string;
  tags?: string[];
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function clearArticleMeta(): void {
  document.head
    .querySelectorAll('meta[property^="article:"]')
    .forEach((node) => node.parentNode?.removeChild(node));
}

export function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}

export function updatePageMeta(options: SeoMetaOptions): void {
  if (typeof document === 'undefined') return;

  const url = resolveAbsoluteUrl(options.path);
  const image = resolveAbsoluteUrl(options.image || DEFAULT_OG_IMAGE);
  const type = options.type ?? 'website';

  document.title = options.title;
  upsertMeta('name', 'description', options.description);
  upsertLink('canonical', url);

  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', options.title);
  upsertMeta('property', 'og:description', options.description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:image', image);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', options.title);
  upsertMeta('name', 'twitter:description', options.description);
  upsertMeta('name', 'twitter:image', image);

  clearArticleMeta();
  if (type === 'article') {
    upsertMeta('property', 'article:author', SITE_NAME);
    if (options.publishedTime) {
      upsertMeta('property', 'article:published_time', options.publishedTime);
    }
    for (const tag of options.tags ?? []) {
      const el = document.createElement('meta');
      el.setAttribute('property', 'article:tag');
      el.setAttribute('content', tag);
      document.head.appendChild(el);
    }
  }
}
