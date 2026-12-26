import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cvPath = path.join(rootDir, 'public', 'cv.json');
const outPath = path.join(rootDir, 'public', 'cv.md');

const cv = JSON.parse(fs.readFileSync(cvPath, 'utf8'));

const lines = [
  `# ${cv.header.name}`,
  '',
  `**${cv.header.title}**`,
  `${cv.header.location}${cv.header.availability ? ` · ${cv.header.availability}` : ''}`,
  '',
  `- Email: ${cv.header.email}`,
  `- Web: https://${cv.header.blog}/cv`,
  `- LinkedIn: https://${cv.header.linkedin}`,
  `- GitHub: https://${cv.header.github}`,
  `- Canonical JSON: https://${cv.header.blog}/cv.json`,
  '',
  '---',
  '',
  '## Summary',
  '',
  ...cv.summary.map((s) => `${s}\n`),
  '## Skills',
  '',
  ...Object.entries(cv.skills).map(
    ([category, items]) => `- **${category}:** ${items.join(', ')}`
  ),
  '',
  '## Experience',
  '',
];

for (const exp of cv.experience) {
  lines.push(`### ${exp.role} — ${exp.company}`);
  lines.push(`*${exp.date} · ${exp.location}*`);
  lines.push('');
  for (const ach of exp.achievements) {
    const highlight = ach.highlight ? ` (${ach.highlight})` : '';
    lines.push(`- **${ach.bold}:** ${ach.text}${highlight}`);
  }
  lines.push('');
}

lines.push('## Selected Projects & Architecture Blueprints', '');
for (const proj of cv.projects) {
  const link = proj.blueprintId
    ? `https://${cv.header.blog}/work/${proj.blueprintId}`
    : proj.url || '';
  lines.push(`### ${proj.title}`);
  if (proj.domainLabel) lines.push(`*${proj.domainLabel}*`);
  lines.push('');
  lines.push(proj.desc);
  if (proj.tags?.length) lines.push(`\n**Stack:** ${proj.tags.join(', ')}`);
  if (link) lines.push(`**Case Study / Link:** ${link}`);
  lines.push('');
}

if (cv.methodologies?.length) {
  lines.push('## Methodologies & Practices', '');
  lines.push(cv.methodologies.join(' · '));
  lines.push('');
}

lines.push('## Education', '');
lines.push(`**${cv.education.degree}** — ${cv.education.university} (${cv.education.date})`);
if (cv.education.desc) lines.push(cv.education.desc);
lines.push('');

lines.push('## Languages', '');
for (const lang of cv.languages) {
  lines.push(`- **${lang.name}:** ${lang.level}`);
}
lines.push('');

fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath}`);
