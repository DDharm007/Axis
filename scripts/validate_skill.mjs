#!/usr/bin/env node
// Validate the AXIS skill structure and UI Design Intelligence reference library.
// Usage: node scripts/validate_skill.mjs
// Exit code 0 = valid, 1 = errors found.

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = join(repoRoot, "skills", "axis");
const refsDir = join(skillDir, "references");
const skillMdPath = join(skillDir, "SKILL.md");
const refsIndexPath = join(refsDir, "README.md");

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

function readText(p) {
  return readFileSync(p, "utf8").replace(/\r\n/g, "\n");
}

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    data[key] = val;
  }
  return data;
}

// --- 1. SKILL.md presence + frontmatter -----------------------------------
if (!existsSync(skillMdPath)) {
  fail("skills/axis/SKILL.md is missing");
} else {
  const skill = readText(skillMdPath);
  const fm = parseFrontmatter(skill);
  if (!fm) {
    fail("SKILL.md is missing YAML frontmatter");
  } else {
    if (!fm.name) fail("SKILL.md frontmatter is missing `name`");
    else if (fm.name !== "axis") fail(`SKILL.md name should be 'axis', got '${fm.name}'`);
    if (!fm.description) {
      fail("SKILL.md frontmatter is missing `description`");
    } else {
      const d = fm.description.length;
      if (d < 40) warn(`SKILL.md description is short (${d} chars)`);
      if (d > 1024) fail(`SKILL.md description is too long (${d} chars, max ~1024)`);
    }
  }

  const lineCount = skill.split("\n").length;
  if (lineCount > 160) {
    warn(`SKILL.md has ${lineCount} lines; keep it concise and use progressive disclosure`);
  }

  for (const required of [
    "UI Design Intelligence",
    "references/anti-generic-ui.md",
    "references/visual-quality-checklist.md",
    "references/design-quality-checklist.md",
    "references/visual-verification.md",
    "references/interaction-and-accessibility.md",
    "references/responsive-design.md",
    "references/implementation-workflow.md",
    "references/design-language-selection.md",
    "references/design-brief-template.md",
    "references/quality-budgets.md",
    "references/page-composition-recipes.md",
    "references/content-and-microcopy.md",
  ]) {
    if (!skill.includes(required)) fail(`SKILL.md must reference "${required}"`);
  }
}

// --- 2. references index presence ----------------------------------------
if (!existsSync(refsIndexPath)) {
  fail("skills/axis/references/README.md (index) is missing");
}

// --- 3. every reference file exists and is cited --------------------------
const DESIGN_LANGUAGES = [
  "skeuomorphism.md",
  "glassmorphism.md",
  "liquid-glass.md",
  "brutalism.md",
  "minimalism.md",
  "neo-industrial.md",
  "swiss-editorial.md",
  "retro-futurism.md",
];

const REQUIRED_LANGUAGE_HEADINGS = [
  "## When to use",
  "## Design philosophy",
  "## Typography",
  "## Color strategy",
  "## Layout principles",
  "## Component design",
  "## Motion principles",
  "## Responsive considerations",
  "## Accessibility considerations",
  "## Common mistakes",
];

const files = existsSync(refsDir) ? readdirSync(refsDir).filter((f) => f.endsWith(".md")) : [];
const refFiles = files.filter((f) => f !== "README.md");

// Cited from SKILL.md as references/<file>.md
const skillText = existsSync(skillMdPath) ? readText(skillMdPath) : "";
const citedFromSkill = new Set(
  [...skillText.matchAll(/references\/([A-Za-z0-9._-]+\.md)/g)].map((m) => m[1])
);

// Cited from the references index as markdown links
const indexText = existsSync(refsIndexPath) ? readText(refsIndexPath) : "";
const citedFromIndex = new Set(
  [...indexText.matchAll(/\]\(([A-Za-z0-9._-]+\.md)\)/g)].map((m) => m[1])
);

for (const file of refFiles) {
  if (!citedFromSkill.has(file) && !citedFromIndex.has(file)) {
    fail(`reference "${file}" is not linked from SKILL.md or references/README.md (orphan)`);
  }
}

// Every cited reference must exist (relative to skill dir or refs dir)
for (const cited of new Set([...citedFromSkill, ...citedFromIndex])) {
  const inRefs = existsSync(join(refsDir, cited));
  const inSkill = existsSync(join(skillDir, cited));
  if (!inRefs && !inSkill) fail(`SKILL.md/index cites missing reference "${cited}"`);
}

// --- 4. design-language contract -----------------------------------------
for (const lang of DESIGN_LANGUAGES) {
  const p = join(refsDir, lang);
  if (!existsSync(p)) {
    fail(`missing design-language reference "${lang}"`);
    continue;
  }
  const text = readText(p);
  if (!/^#\s+\S/m.test(text)) fail(`${lang} is missing an H1 title`);
  for (const heading of REQUIRED_LANGUAGE_HEADINGS) {
    if (!text.includes(heading)) fail(`${lang} is missing required heading "${heading}"`);
  }
  if (!/^##\s+Surfaces/m.test(text)) fail(`${lang} is missing a "## Surfaces..." section`);
  if (!/^##\s+Interaction/m.test(text)) fail(`${lang} is missing a "## Interaction..." section`);
  if (!/^##\s+Checklist/m.test(text)) fail(`${lang} is missing a "## Checklist" section`);
}

// --- 5. non-language references have basic structure ----------------------
for (const file of refFiles) {
  if (DESIGN_LANGUAGES.includes(file)) continue;
  const text = readText(join(refsDir, file));
  if (!/^#\s+\S/m.test(text)) fail(`${file} is missing an H1 title`);
  if (!/^##\s+/m.test(text)) fail(`${file} has no H2 sections`);
  if (text.trim().split("\n").length < 20) warn(`${file} is very short (< 20 lines)`);
}

// --- Report ---------------------------------------------------------------
if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  - ${w}`);
}

if (errors.length) {
  console.log(`\n✖ Skill validation failed with ${errors.length} error(s):`);
  for (const e of errors) console.log(`  - ${e}`);
  process.exit(1);
}

console.log(
  `\n✔ AXIS skill valid — ${refFiles.length} references, ${DESIGN_LANGUAGES.length} design languages, SKILL.md + index consistent.`
);
process.exit(0);
