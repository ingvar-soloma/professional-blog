import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const writingDir = path.join(rootDir, 'src', 'content', 'writing');
const ogDir = path.join(distDir, 'og');

const SITE_URL = 'https://ingvarsoloma.dev';
const SITE_NAME = 'Ihor Solomianyi';
const DEFAULT_TITLE = 'Ihor Solomianyi — Solutions Architect & Practical AI Consultant';
const DEFAULT_DESCRIPTION =
  'Solutions Architect specializing in technical consulting, presales, practical AI pipelines (RAG, MCP, evaluation), and scalable backend architectures.';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data = {};
  let currentListKey = null;
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('- ') && currentListKey) {
      data[currentListKey] = data[currentListKey] || [];
      data[currentListKey].push(trimmed.slice(2).trim().replace(/^["']|["']$/g, ''));
      continue;
    }
    const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kv) {
      const val = kv[2].trim();
      if (!val) {
        currentListKey = kv[1];
        data[kv[1]] = [];
      } else {
        currentListKey = null;
        data[kv[1]] = val.replace(/^["']|["']$/g, '');
      }
    }
  }
  return data;
}

function wrapText(text, maxCharsPerLine, maxLines) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxCharsPerLine) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  // If there are leftover words, append ellipsis to the last line
  const consumedWords = lines.join(' ').split(/\s+/).length;
  if (consumedWords < words.length && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] =
      last.length > maxCharsPerLine - 1 ? `${last.slice(0, maxCharsPerLine - 1).trimEnd()}…` : `${last}…`;
  }

  return lines;
}

function renderOgSvg({ eyebrow, title, subtitle, tags = [], footerRight = 'ingvarsoloma.dev' }) {
  const titleLines = wrapText(title, 34, 4);
  const titleFontSize = titleLines.length >= 4 ? 46 : 52;
  const lineHeight = titleLines.length >= 4 ? 58 : 64;
  const titleStartY = 210;

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="72" y="${titleStartY + idx * lineHeight}" fill="#F4F4F5" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${titleFontSize}" font-weight="700" letter-spacing="-0.02em">${escapeHtml(line)}</text>`
    )
    .join('\n  ');

  const subtitleLines = subtitle ? wrapText(subtitle, 72, 2) : [];
  const subtitleStartY = titleStartY + titleLines.length * lineHeight + 24;
  const subtitleSvg = subtitleLines
    .map(
      (line, idx) =>
        `<text x="72" y="${subtitleStartY + idx * 34}" fill="#A1A1AA" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="24" font-weight="400">${escapeHtml(line)}</text>`
    )
    .join('\n  ');

  let tagX = 72;
  const tagSvg = tags
    .slice(0, 4)
    .map((tag) => {
      const label = String(tag);
      const width = Math.max(68, label.length * 12 + 28);
      const pill = `
  <rect x="${tagX}" y="520" width="${width}" height="38" rx="6" fill="#141417" stroke="#27272A" stroke-width="1.5" />
  <text x="${tagX + width / 2}" y="545" text-anchor="middle" fill="#10B981" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="17" font-weight="600">${escapeHtml(label)}</text>`;
      tagX += width + 12;
      return pill;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#0A0A0B" />
  <rect x="24" y="24" width="1152" height="582" rx="12" fill="#0A0A0B" stroke="#27272A" stroke-width="1.5" />

  <!-- Top bar -->
  <rect x="72" y="64" width="44" height="44" rx="8" fill="#141417" stroke="#27272A" stroke-width="1.5" />
  <text x="94" y="93" text-anchor="middle" fill="#10B981" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="18" font-weight="700">IS</text>
  <text x="134" y="92" fill="#10B981" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="20" font-weight="600">${escapeHtml(eyebrow)}</text>

  <!-- Title & Summary -->
  ${titleSvg}
  ${subtitleSvg}

  <!-- Bottom divider -->
  <line x1="72" y1="496" x2="1128" y2="496" stroke="#27272A" stroke-width="1.5" />

  <!-- Tags -->
  ${tagSvg}

  <!-- Footer right -->
  <text x="1128" y="546" text-anchor="end" fill="#A1A1AA" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="20" font-weight="500">${escapeHtml(footerRight)}</text>
</svg>`;
}

function writeOgPng(outPath, svgString) {
  const resvg = new Resvg(svgString, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'DejaVu Sans',
    },
  });
  const pngBuffer = resvg.render().asPng();
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, pngBuffer);
}

function buildMetaBlock({
  title,
  description,
  url,
  type = 'website',
  imageUrl,
  publishedTime,
  tags = [],
  redirectUrl,
}) {
  const lines = [
    `<title>${escapeHtml(title)}</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <meta name="author" content="${escapeHtml(SITE_NAME)}" />`,
    `    <link rel="canonical" href="${escapeHtml(url)}" />`,
    `    <meta property="og:type" content="${escapeHtml(type)}" />`,
    `    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `    <meta property="og:title" content="${escapeHtml(title)}" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:url" content="${escapeHtml(url)}" />`,
    `    <meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta property="og:locale" content="en_US" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  ];

  if (type === 'article') {
    lines.push(`    <meta property="article:author" content="${escapeHtml(SITE_NAME)}" />`);
    if (publishedTime) {
      lines.push(`    <meta property="article:published_time" content="${escapeHtml(publishedTime)}" />`);
    }
    for (const tag of tags) {
      lines.push(`    <meta property="article:tag" content="${escapeHtml(tag)}" />`);
    }
  }

  if (redirectUrl) {
    lines.push(`    <meta http-equiv="refresh" content="0; url=${escapeHtml(redirectUrl)}" />`);
    lines.push(`    <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>`);
  }

  return lines.join('\n');
}

function injectMetaIntoHtml(templateHtml, metaOptions) {
  let html = templateHtml;

  // Strip existing SEO/OG/Twitter/canonical tags so we replace cleanly
  html = html.replace(/<title>[\s\S]*?<\/title>\s*/gi, '');
  html = html.replace(/<meta\s+name="(?:description|author|twitter:[^"]+)"[^>]*>\s*/gi, '');
  html = html.replace(/<meta\s+property="(?:og:[^"]+|article:[^"]+)"[^>]*>\s*/gi, '');
  html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '');
  html = html.replace(/<!--\s*(?:Open Graph|Twitter \/ X)\s*-->\s*/gi, '');

  const metaBlock = buildMetaBlock(metaOptions);
  return html.replace(/(<meta\s+name="viewport"[^>]*>)/i, `$1\n    ${metaBlock}`);
}

function main() {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error(`Missing ${indexHtmlPath}. Run vite build first.`);
  }
  const templateHtml = fs.readFileSync(indexHtmlPath, 'utf8');

  // 1. Generate default OG image
  const defaultSvg = renderOgSvg({
    eyebrow: 'IHOR SOLOMIANYI',
    title: 'Solutions Architect & Practical AI Consultant',
    subtitle: 'Technical consulting, practical AI pipelines (RAG, MCP, evaluation), and scalable backend architectures.',
    tags: ['RAG', 'MCP', 'Architecture', 'AI'],
    footerRight: 'ingvarsoloma.dev',
  });
  writeOgPng(path.join(ogDir, 'default.png'), defaultSvg);

  // 2. Load public writing posts
  const posts = fs.existsSync(writingDir)
    ? fs
        .readdirSync(writingDir)
        .filter((f) => f.endsWith('.md'))
        .map((f) => {
          const slug = f.replace(/\.md$/, '');
          const raw = fs.readFileSync(path.join(writingDir, f), 'utf8');
          const meta = parseFrontmatter(raw);
          return {
            slug,
            title: meta.title || slug,
            date: meta.date || '',
            readTime: meta.readTime || '',
            summary: meta.summary || DEFAULT_DESCRIPTION,
            tags: Array.isArray(meta.tags) ? meta.tags : [],
            ogImage: meta.ogImage || '',
            aliases: Array.isArray(meta.aliases) ? meta.aliases : [],
            visibility: meta.visibility === 'private' ? 'private' : 'public',
          };
        })
        .filter((p) => p.visibility === 'public')
    : [];

  // 3. Static pages (/cv, /writing)
  const staticRoutes = [
    {
      outPath: path.join(distDir, 'cv', 'index.html'),
      meta: {
        title: 'CV — Ihor Solomianyi | Solutions Architect & Practical AI',
        description:
          'Interactive engineering CV for Ihor Solomianyi — Solutions Architect specializing in practical AI pipelines (RAG, MCP, evaluation), technical consulting, and scalable backend systems.',
        url: `${SITE_URL}/cv`,
        type: 'website',
        imageUrl: `${SITE_URL}/og/default.png`,
      },
    },
    {
      outPath: path.join(distDir, 'writing', 'index.html'),
      meta: {
        title: 'Writing — Ihor Solomianyi',
        description:
          'Architecture notes, technical deep-dives, and engineering essays on AI agents, AST indexing, RAG, MCP, and system design by Ihor Solomianyi.',
        url: `${SITE_URL}/writing`,
        type: 'website',
        imageUrl: `${SITE_URL}/og/default.png`,
      },
    },
  ];

  for (const route of staticRoutes) {
    fs.mkdirSync(path.dirname(route.outPath), { recursive: true });
    fs.writeFileSync(route.outPath, injectMetaIntoHtml(templateHtml, route.meta), 'utf8');
  }

  // 4. Writing posts (/writing/<slug>/index.html + /og/<slug>.png)
  for (const post of posts) {
    const imagePath = post.ogImage
      ? post.ogImage.startsWith('http')
        ? post.ogImage
        : `${SITE_URL}${post.ogImage.startsWith('/') ? '' : '/'}${post.ogImage}`
      : `${SITE_URL}/og/${post.slug}.png`;

    if (!post.ogImage) {
      const eyebrow = [post.date, post.readTime].filter(Boolean).join(' · ') || 'WRITING';
      const postSvg = renderOgSvg({
        eyebrow,
        title: post.title,
        subtitle: post.summary,
        tags: post.tags,
        footerRight: 'ingvarsoloma.dev/writing',
      });
      writeOgPng(path.join(ogDir, `${post.slug}.png`), postSvg);
    }

    const canonicalUrl = `${SITE_URL}/writing/${post.slug}`;
    const postMeta = {
      title: `${post.title} — Ihor Solomianyi`,
      description: post.summary,
      url: canonicalUrl,
      type: 'article',
      imageUrl: imagePath,
      publishedTime: post.date || undefined,
      tags: post.tags,
    };

    const postHtmlPath = path.join(distDir, 'writing', post.slug, 'index.html');
    fs.mkdirSync(path.dirname(postHtmlPath), { recursive: true });
    fs.writeFileSync(postHtmlPath, injectMetaIntoHtml(templateHtml, postMeta), 'utf8');

    for (const alias of post.aliases) {
      if (!alias || alias === post.slug) continue;
      const aliasHtmlPath = path.join(distDir, 'writing', alias, 'index.html');
      fs.mkdirSync(path.dirname(aliasHtmlPath), { recursive: true });
      fs.writeFileSync(
        aliasHtmlPath,
        injectMetaIntoHtml(templateHtml, { ...postMeta, redirectUrl: canonicalUrl }),
        'utf8'
      );
    }

    const legacyBlogPostPath = path.join(distDir, 'blog', post.slug, 'index.html');
    fs.mkdirSync(path.dirname(legacyBlogPostPath), { recursive: true });
    fs.writeFileSync(
      legacyBlogPostPath,
      injectMetaIntoHtml(templateHtml, { ...postMeta, redirectUrl: canonicalUrl }),
      'utf8'
    );
  }

  console.log(
    `Prerendered meta & OG images for ${staticRoutes.length} static routes and ${posts.length} writing posts.`
  );

  // 5. Legacy /blog index redirect (/blog -> /writing?from=legacy-blog)
  const legacyRedirects = [
    { from: ['blog'], to: `${SITE_URL}/writing?from=legacy-blog` },
  ];

  for (const item of legacyRedirects) {
    const outPath = path.join(distDir, ...item.from, 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(
      outPath,
      injectMetaIntoHtml(templateHtml, {
        title: 'Writing — Ihor Solomianyi',
        description:
          'Architecture notes, technical deep-dives, and engineering essays on AI agents, AST indexing, RAG, MCP, and system design by Ihor Solomianyi.',
        url: `${SITE_URL}/writing`,
        type: 'website',
        imageUrl: `${SITE_URL}/og/default.png`,
        redirectUrl: item.to,
      }),
      'utf8'
    );
  }

  // 5. Legacy /blog index redirect (/blog -> /writing?from=legacy-blog)
  const legacyRedirects = [
    { from: ['blog'], to: `${SITE_URL}/writing?from=legacy-blog` },
  ];

  for (const item of legacyRedirects) {
    const outPath = path.join(distDir, ...item.from, 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(
      outPath,
      injectMetaIntoHtml(templateHtml, {
        title: 'Writing — Ihor Solomianyi',
        description:
          'Architecture notes, technical deep-dives, and engineering essays on AI agents, AST indexing, RAG, MCP, and system design by Ihor Solomianyi.',
        url: `${SITE_URL}/writing`,
        type: 'website',
        imageUrl: `${SITE_URL}/og/default.png`,
        redirectUrl: item.to,
      }),
      'utf8'
    );
  }
}

main();
