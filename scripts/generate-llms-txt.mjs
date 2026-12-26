import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cvPath = path.join(rootDir, 'public', 'cv.json');
const writingDir = path.join(rootDir, 'src', 'content', 'writing');
const outPath = path.join(rootDir, 'public', 'llms.txt');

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

const cv = JSON.parse(fs.readFileSync(cvPath, 'utf8'));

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
          summary: meta.summary || '',
          visibility: meta.visibility || 'public',
        };
      })
      .filter((p) => p.visibility === 'public')
      .sort((a, b) => b.date.localeCompare(a.date))
  : [];

const lines = [
  `# ${cv.header.name}`,
  '',
  `> ${cv.header.title} (${cv.header.location})`,
  '',
  '## Canonical Endpoints',
  `- Web Resume: https://${cv.header.blog}/cv`,
  `- Markdown Resume (ATS/LLM): https://${cv.header.blog}/cv.md`,
  `- Canonical JSON Resume: https://${cv.header.blog}/cv.json`,
  `- Writing Index: https://${cv.header.blog}/writing`,
  '',
  '## Summary',
  ...cv.summary.map((s) => `- ${s}`),
  '',
  '## Core Competencies',
  ...Object.entries(cv.skills).map(
    ([category, items]) => `- **${category}:** ${items.join(', ')}`
  ),
  '',
  '## Selected Architecture Blueprints',
  ...cv.blueprints.map(
    (bp) => `- [${bp.title}](https://${cv.header.blog}/work/${bp.id}) (${bp.stack.join(', ')}): ${bp.summary}`
  ),
  '',
  '## Experience',
  ...cv.experience.map(
    (exp) => `- **${exp.company}** — ${exp.role} (${exp.date}, ${exp.location})`
  ),
  '',
  '## Writing & Architecture Notes',
  ...posts.map(
    (p) => `- [${p.title}](https://${cv.header.blog}/writing/${p.slug}) (${p.date}): ${p.summary}`
  ),
  '',
  '## Contact',
  `- Email: ${cv.header.email}`,
  `- LinkedIn: https://${cv.header.linkedin}`,
  `- GitHub: https://${cv.header.github}`,
  '',
];

fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} (${posts.length} public articles)`);
