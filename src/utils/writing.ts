import { marked } from 'marked';
import hljs from 'highlight.js';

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
  blocks: ContentBlock[];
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

function renderMarkdownWithHighlight(md: string): string {
  const renderer = new marked.Renderer();
  renderer.code = ({ text, lang }) => {
    const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
    const highlighted = hljs.highlight(text, { language }).value;
    return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`;
  };
  return marked.parse(md, { renderer, async: false }) as string;
}

function splitMarkdownBlocks(content: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const mermaidRegex = /```mermaid\r?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = mermaidRegex.exec(content)) !== null) {
    const before = content.slice(lastIndex, match.index).trim();
    if (before) {
      blocks.push({ type: 'html', html: renderMarkdownWithHighlight(before) });
    }
    blocks.push({ type: 'mermaid', code: match[1].trim() });
    lastIndex = match.index + match[0].length;
  }

  const remaining = content.slice(lastIndex).trim();
  if (remaining) {
    blocks.push({ type: 'html', html: renderMarkdownWithHighlight(remaining) });
  }

  return blocks;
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
      blocks: splitMarkdownBlocks(content),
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
