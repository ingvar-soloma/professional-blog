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

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildJsonLd({ title, description, url, type, imageUrl, publishedTime, tags = [], sameAs = [] }) {
  const person = {
    '@type': 'Person',
    name: SITE_NAME,
    url: SITE_URL,
    jobTitle: 'Solutions Architect & Practical AI Consultant',
    ...(sameAs.length ? { sameAs } : {}),
  };

  if (type === 'article') {
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: title,
      description,
      url,
      image: imageUrl,
      ...(publishedTime ? { datePublished: publishedTime } : {}),
      ...(tags.length ? { keywords: tags.join(', ') } : {}),
      author: person,
      publisher: person,
    };
  }

  return {
    '@context': 'https://schema.org',
    ...person,
    description,
  };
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
  sameAs = [],
}) {
  const lines = [
    `<title>${escapeHtml(title)}</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <meta name="author" content="${escapeHtml(SITE_NAME)}" />`,
    `    <link rel="canonical" href="${escapeHtml(url)}" />`,
    `    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(SITE_NAME)} — Writing" href="${SITE_URL}/rss.xml" />`,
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
  } else {
    const jsonLd = buildJsonLd({
      title,
      description,
      url,
      type,
      imageUrl,
      publishedTime,
      tags,
      sameAs,
    });
    const safeJson = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    lines.push(`    <script type="application/ld+json">${safeJson}</script>`);
  }

  return lines.join('\n');
}

function injectMetaIntoHtml(templateHtml, metaOptions) {
  let html = templateHtml;

  // Strip existing SEO/OG/Twitter/canonical/RSS/JSON-LD tags so we replace cleanly
  html = html.replace(/<title>[\s\S]*?<\/title>\s*/gi, '');
  html = html.replace(/<meta\s+name="(?:description|author|twitter:[^"]+)"[^>]*>\s*/gi, '');
  html = html.replace(/<meta\s+property="(?:og:[^"]+|article:[^"]+)"[^>]*>\s*/gi, '');
  html = html.replace(/<link\s+rel="(?:canonical|alternate)"[^>]*>\s*/gi, '');
  html = html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');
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
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    : [];

  let sameAs = [];
  let cvUpdatedAt = new Date().toISOString().slice(0, 10);
  let blueprints = [];
  const cvPath = path.join(rootDir, 'public', 'cv.json');
  if (fs.existsSync(cvPath)) {
    try {
      const cv = JSON.parse(fs.readFileSync(cvPath, 'utf8'));
      sameAs = [cv?.header?.linkedin, cv?.header?.github].filter(Boolean);
      if (cv?.updatedAt) {
        cvUpdatedAt = String(cv.updatedAt).slice(0, 10);
      }
      if (Array.isArray(cv?.blueprints)) {
        blueprints = cv.blueprints;
      }
    } catch {
      // ignore malformed cv.json here; prebuild validator handles it
    }
  }

  // Inject JSON-LD + RSS link into root index.html
  fs.writeFileSync(
    indexHtmlPath,
    injectMetaIntoHtml(templateHtml, {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      url: `${SITE_URL}/`,
      type: 'website',
      imageUrl: `${SITE_URL}/og/default.png`,
      sameAs,
    }),
    'utf8'
  );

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
    fs.writeFileSync(
      route.outPath,
      injectMetaIntoHtml(templateHtml, { ...route.meta, sameAs }),
      'utf8'
    );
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
    fs.writeFileSync(
      postHtmlPath,
      injectMetaIntoHtml(templateHtml, { ...postMeta, sameAs }),
      'utf8'
    );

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

  // 4b. Architecture Blueprints (/work/<id>/index.html + /og/work-<id>.png)
  for (const bp of blueprints) {
    if (!bp?.id) continue;
    const ogFilename = `work-${bp.id}.png`;
    const bpSvg = renderOgSvg({
      eyebrow: bp.domainLabel || 'ARCHITECTURE BLUEPRINT',
      title: bp.title,
      subtitle: bp.summary,
      tags: Array.isArray(bp.stack) ? bp.stack : [],
      footerRight: `ingvarsoloma.dev/work/${bp.id}`,
    });
    writeOgPng(path.join(ogDir, ogFilename), bpSvg);

    const bpHtmlPath = path.join(distDir, 'work', bp.id, 'index.html');
    fs.mkdirSync(path.dirname(bpHtmlPath), { recursive: true });
    fs.writeFileSync(
      bpHtmlPath,
      injectMetaIntoHtml(templateHtml, {
        title: `${bp.title} — Architecture Blueprint`,
        description: bp.summary || DEFAULT_DESCRIPTION,
        url: `${SITE_URL}/work/${bp.id}`,
        type: 'article',
        imageUrl: `${SITE_URL}/og/${ogFilename}`,
        publishedTime: cvUpdatedAt,
        tags: Array.isArray(bp.stack) ? bp.stack : [],
        sameAs,
      }),
      'utf8'
    );
  }

  console.log(
    `Prerendered meta & OG images for ${staticRoutes.length} static routes, ${blueprints.length} blueprints, and ${posts.length} writing posts.`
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
  // 6. Generate sitemap.xml, robots.txt, and rss.xml
  const sitemapEntries = [
    { loc: `${SITE_URL}/`, lastmod: cvUpdatedAt, priority: '1.0' },
    { loc: `${SITE_URL}/cv`, lastmod: cvUpdatedAt, priority: '0.9' },
    { loc: `${SITE_URL}/cv.md`, lastmod: cvUpdatedAt, priority: '0.6' },
    { loc: `${SITE_URL}/writing`, lastmod: posts[0]?.date || cvUpdatedAt, priority: '0.9' },
    { loc: `${SITE_URL}/llms.txt`, lastmod: cvUpdatedAt, priority: '0.5' },
    ...blueprints
      .filter((bp) => bp?.id)
      .map((bp) => ({
        loc: `${SITE_URL}/work/${bp.id}`,
        lastmod: cvUpdatedAt,
        priority: '0.8',
      })),
    ...posts.map((post) => ({
      loc: `${SITE_URL}/writing/${post.slug}`,
      lastmod: post.date || cvUpdatedAt,
      priority: '0.8',
    })),
  ];

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapEntries.map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n    <priority>${e.priority}</priority>\n  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

  const rssItems = posts
    .map((post) => {
      const link = `${SITE_URL}/writing/${post.slug}`;
      const pubDate = post.date ? new Date(`${post.date}T00:00:00Z`).toUTCString() : new Date().toUTCString();
      const categories = post.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escapeXml(post.summary)}</description>`,
        ...(categories ? [categories] : []),
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const rssXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(SITE_NAME)} — Writing</title>`,
    `    <link>${SITE_URL}/writing</link>`,
    `    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(DEFAULT_DESCRIPTION)}</description>`,
    '    <language>en-us</language>',
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    rssItems,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'rss.xml'), rssXml, 'utf8');

  console.log(
    `Generated sitemap.xml (${sitemapEntries.length} URLs), robots.txt, and rss.xml (${posts.length} items).`
  );
}

main();
