import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cvPath = path.join(rootDir, 'public', 'cv.json');

const REQUIRED_LENSES = ['architect_presales', 'ai_platform_fde'];
const FORBIDDEN_KEYS = ['salaryUplift', 'cognitiveProfilePrivate', 'dreamVacancies', 'hourlyRate'];

function assert(condition, message, errors) {
  if (!condition) {
    errors.push(message);
  }
}

function scanForbiddenKeys(value, currentPath, errors) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanForbiddenKeys(item, `${currentPath}[${idx}]`, errors));
    return;
  }
  for (const [key, val] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.includes(key)) {
      errors.push(`Forbidden private key "${key}" found at ${currentPath}.${key}`);
    }
    scanForbiddenKeys(val, `${currentPath}.${key}`, errors);
  }
}

function main() {
  if (!fs.existsSync(cvPath)) {
    console.error(`❌ Missing ${cvPath}`);
    process.exit(1);
  }

  let cv;
  try {
    cv = JSON.parse(fs.readFileSync(cvPath, 'utf8'));
  } catch (err) {
    console.error(`❌ Invalid JSON in public/cv.json: ${err.message}`);
    process.exit(1);
  }

  const errors = [];

  assert(cv.schemaVersion === '2.0', `schemaVersion must be "2.0" (got ${JSON.stringify(cv.schemaVersion)})`, errors);
  assert(typeof cv.updatedAt === 'string' && cv.updatedAt.trim().length > 0, 'updatedAt must be a non-empty string', errors);

  // Header
  assert(cv.header && typeof cv.header === 'object', 'header object is required', errors);
  for (const field of ['name', 'title', 'location', 'email', 'linkedin', 'github', 'blog']) {
    assert(typeof cv.header?.[field] === 'string' && cv.header[field].trim().length > 0, `header.${field} must be a non-empty string`, errors);
  }

  // Summary
  assert(Array.isArray(cv.summary) && cv.summary.length > 0, 'summary must be a non-empty array of strings', errors);

  // Role Lenses
  assert(cv.roleLenses && typeof cv.roleLenses === 'object', 'roleLenses object is required', errors);
  const blueprintIds = new Set(Array.isArray(cv.blueprints) ? cv.blueprints.map((b) => b?.id).filter(Boolean) : []);
  const skillCategories = new Set(cv.skills && typeof cv.skills === 'object' ? Object.keys(cv.skills) : []);

  for (const lensId of REQUIRED_LENSES) {
    const lens = cv.roleLenses?.[lensId];
    assert(lens && typeof lens === 'object', `roleLenses.${lensId} is required`, errors);
    if (lens) {
      assert(lens.id === lensId, `roleLenses.${lensId}.id must match "${lensId}"`, errors);
      assert(typeof lens.headline === 'string' && lens.headline.trim().length > 0, `roleLenses.${lensId}.headline is required`, errors);
      assert(Array.isArray(lens.summary) && lens.summary.length > 0, `roleLenses.${lensId}.summary must be non-empty`, errors);
      for (const cat of lens.featuredSkillCategories ?? []) {
        assert(skillCategories.has(cat), `roleLenses.${lensId}.featuredSkillCategories references unknown skill category "${cat}"`, errors);
      }
      for (const bpId of lens.highlightedBlueprintIds ?? []) {
        assert(blueprintIds.has(bpId), `roleLenses.${lensId}.highlightedBlueprintIds references unknown blueprint "${bpId}"`, errors);
      }
    }
  }

  // Skills
  assert(skillCategories.size > 0, 'skills must have at least one category', errors);
  for (const [cat, items] of Object.entries(cv.skills ?? {})) {
    assert(Array.isArray(items) && items.length > 0, `skills["${cat}"] must be a non-empty array`, errors);
  }

  // Experience
  assert(Array.isArray(cv.experience) && cv.experience.length > 0, 'experience must be a non-empty array', errors);
  for (const [i, exp] of (cv.experience ?? []).entries()) {
    for (const f of ['role', 'company', 'location', 'date']) {
      assert(typeof exp?.[f] === 'string' && exp[f].trim().length > 0, `experience[${i}].${f} is required`, errors);
    }
    assert(Array.isArray(exp?.achievements) && exp.achievements.length > 0, `experience[${i}].achievements must be non-empty`, errors);
  }

  // Projects & Blueprints
  assert(Array.isArray(cv.projects) && cv.projects.length > 0, 'projects must be a non-empty array', errors);
  for (const [i, proj] of (cv.projects ?? []).entries()) {
    assert(typeof proj?.title === 'string' && proj.title.trim().length > 0, `projects[${i}].title is required`, errors);
    if (proj?.blueprintId) {
      assert(blueprintIds.has(proj.blueprintId), `projects[${i}].blueprintId "${proj.blueprintId}" not found in blueprints`, errors);
    }
  }

  assert(Array.isArray(cv.blueprints) && cv.blueprints.length > 0, 'blueprints must be a non-empty array', errors);
  for (const [i, bp] of (cv.blueprints ?? []).entries()) {
    for (const f of ['id', 'title', 'domainLabel', 'summary', 'mermaidDiagram']) {
      assert(typeof bp?.[f] === 'string' && bp[f].trim().length > 0, `blueprints[${i}].${f} is required`, errors);
    }
    assert(Array.isArray(bp?.tradeOffs) && bp.tradeOffs.length > 0, `blueprints[${i}].tradeOffs must be non-empty`, errors);
    assert(Array.isArray(bp?.stack) && bp.stack.length > 0, `blueprints[${i}].stack must be non-empty`, errors);
  }

  // Education & Languages
  assert(cv.education && typeof cv.education.degree === 'string' && cv.education.degree.trim().length > 0, 'education.degree is required', errors);
  assert(Array.isArray(cv.languages) && cv.languages.length > 0, 'languages must be a non-empty array', errors);

  // Privacy guard
  scanForbiddenKeys(cv, 'cv', errors);

  if (errors.length > 0) {
    console.error(`❌ public/cv.json validation failed (${errors.length} error${errors.length === 1 ? '' : 's'}):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Validated public/cv.json (v${cv.schemaVersion}: ${cv.experience.length} roles, ${cv.projects.length} projects, ${cv.blueprints.length} blueprints, ${skillCategories.size} skill groups).`
  );
}

main();
