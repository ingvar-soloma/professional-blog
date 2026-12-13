export interface LinkedInPostMeta {
  title: string;
  url: string;
  metrics?: string;
}

export interface WritingPostMeta {
  slug: string;
  title: string;
  date: string;
  readTime: string;
  summary: string;
  tags: string[];
  ogImage?: string;
  aliases?: string[];
  linkedinPosts?: LinkedInPostMeta[];
  visibility: 'public' | 'private';
}

export type ContentBlock =
  | { type: 'html'; html: string }
  | { type: 'mermaid'; code: string };

export interface WritingPost extends WritingPostMeta {
  rawMarkdown: string;
}

function parseFrontmatter(raw: string): { data: Record<string, unknown>; content: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { data: {}, content: raw };
  }
  const yamlBlock = match[1];
  const content = match[2];
  const data: Record<string, unknown> = {};
  let currentListKey: string | null = null;

  for (const line of yamlBlock.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (trimmed.startsWith('- ') && currentListKey) {
      const arr = (data[currentListKey] as string[]) ?? [];
      arr.push(trimmed.slice(2).trim().replace(/^["']|["']$/g, ''));
      data[currentListKey] = arr;
      continue;
    }

    const kvMatch = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1];
      const val = kvMatch[2].trim();
      if (!val) {
        currentListKey = key;
        data[key] = [];
      } else {
        currentListKey = null;
        data[key] = val.replace(/^["']|["']$/g, '');
      }
    }
  }

  return { data, content };
}

const rawModules = import.meta.glob('../content/writing/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const parsedPosts: WritingPost[] = Object.entries(rawModules)
  .map(([filePath, raw]) => {
    const slug = filePath.split('/').pop()?.replace(/\.md$/, '') ?? '';
    const { data, content } = parseFrontmatter(raw);
    return {
      slug,
      title: String(data.title ?? slug),
      date: String(data.date ?? ''),
      readTime: String(data.readTime ?? '3 min read'),
      summary: String(data.summary ?? ''),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      ogImage: data.ogImage ? String(data.ogImage) : undefined,
      aliases: Array.isArray(data.aliases) ? data.aliases.map(String) : [],
      linkedinPosts: Array.isArray(data.linkedinPosts)
        ? data.linkedinPosts
            .map((entry): LinkedInPostMeta | null => {
              const [title = '', url = '', metrics = ''] = String(entry)
                .split('|')
                .map((part) => part.trim());
              return title && url ? { title, url, metrics: metrics || undefined } : null;
            })
            .filter((item): item is LinkedInPostMeta => item !== null)
        : [],
      visibility: (data.visibility === 'private' ? 'private' : 'public') as 'public' | 'private',
      rawMarkdown: content,
    };
  })
  .filter((post) => post.visibility === 'public')
  .sort((a, b) => b.date.localeCompare(a.date));

export function getAllWritingPosts(): WritingPost[] {
  return parsedPosts;
}

export function getWritingPostBySlug(slug: string): WritingPost | undefined {
  return parsedPosts.find((p) => p.slug === slug);
}
