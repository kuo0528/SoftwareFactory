import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const REQUIRED_FILES = [
  "AGENTS.md",
  "README.md",
  "eslint.config.mjs",
  ".agents/rules/factory-boundaries.md",
  ".agents/rules/anti-slop.md",
  ".agents/skills/verify-app/SKILL.md",
  ".agents/skills/verify-app/references/features/README.md",
  ".agents/skills/verify-app/references/features/_template.md",
  ".agents/skills/maintain-verification/SKILL.md",
  ".agents/skills/how/SKILL.md",
  ".agents/skills/brain/SKILL.md",
  ".agents/skills/reflect/SKILL.md",
  ".agents/skills/meditate/SKILL.md",
  "brain/index.md",
  "brain/principles.md",
  "brain/lessons/index.md",
  "brain/plans/index.md",
  "multica/software-factory/SQUAD.md",
  "multica/software-factory/agents/matcha.md",
  "multica/software-factory/agents/intake.md",
  "multica/software-factory/agents/builder.md",
  "multica/software-factory/agents/verifier.md",
  "multica/software-factory/agents/cleaner.md",
  "multica/workflows/software-factory-workflow.md",
  ".multica/environments.toml",
  ".github/CODEOWNERS",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/workflows/factory-gate.yml",
  ".github/workflows/auto-merge.yml",
  "verification/playwright.config.mjs",
  "verification/control-app.mjs",
  "docs/MULTICA_SETUP.md"
];

function extractFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  return match ? match[1] : null;
}

function validateSkillFile(rootDir, relPath, errors) {
  const fullPath = path.join(rootDir, relPath);
  const content = fs.readFileSync(fullPath, "utf8");
  const fm = extractFrontmatter(content);
  if (!fm) {
    errors.push(`${relPath}: missing YAML frontmatter.`);
    return;
  }
  if (!/^name:\s+\S+/m.test(fm)) {
    errors.push(`${relPath}: frontmatter missing 'name'.`);
  }
  if (!/^description:\s+\S+/m.test(fm)) {
    errors.push(`${relPath}: frontmatter missing 'description'.`);
  }
}

function validateSquadPackage(rootDir, errors) {
  const squadDir = path.join(rootDir, "multica/software-factory");
  const squadFile = path.join(squadDir, "SQUAD.md");
  const content = fs.readFileSync(squadFile, "utf8");
  const fm = extractFrontmatter(content);
  if (!fm) {
    errors.push("multica/software-factory/SQUAD.md: missing YAML frontmatter.");
    return;
  }
  for (const field of ["name:", "mode:", "members:"]) {
    if (!fm.includes(field)) {
      errors.push(`multica/software-factory/SQUAD.md: missing required field '${field}'.`);
    }
  }
  if (!/leader:\s*true/.test(fm)) {
    errors.push("multica/software-factory/SQUAD.md: must designate exactly one leader agent.");
  }

  const agentRefs = [...fm.matchAll(/agent:\s*(\.\/agents\/[^\s]+)/g)].map((m) => m[1]);
  if (agentRefs.length < 5) {
    errors.push(`multica/software-factory/SQUAD.md: expected 5 specialist/supervisor agents, found ${agentRefs.length}.`);
  }

  for (const relAgent of agentRefs) {
    const absAgent = path.join(squadDir, relAgent);
    if (!fs.existsSync(absAgent)) {
      errors.push(`SQUAD.md references missing agent file: ${relAgent}`);
      continue;
    }
    const agentContent = fs.readFileSync(absAgent, "utf8");
    const agentFm = extractFrontmatter(agentContent);
    if (!agentFm || !/^name:\s+\S+/m.test(agentFm)) {
      errors.push(`${relAgent}: missing YAML frontmatter or 'name'.`);
      continue;
    }
    const skillRefs = [...agentFm.matchAll(/-\s*(\.\/skills\/[^\s]+)/g)].map((m) => m[1]);
    for (const relSkill of skillRefs) {
      const skillMd = path.join(squadDir, relSkill, "SKILL.md");
      if (!fs.existsSync(skillMd)) {
        errors.push(`${relAgent}: references missing bundled skill ${relSkill}/SKILL.md`);
      } else {
        validateSkillFile(rootDir, path.relative(rootDir, skillMd), errors);
      }
    }
  }
}

function validateFeatureMap(rootDir, errors) {
  const featuresDir = path.join(rootDir, ".agents/skills/verify-app/references/features");
  const entries = fs.readdirSync(featuresDir).filter((name) => name.endsWith(".md") && name !== "README.md");
  const requiredHeadings = [
    "## Sub-features",
    "## How to get to it (user POV)",
    "## Driving it with control-app / Playwright",
    "## Gotchas"
  ];

  for (const entry of entries) {
    const relPath = path.join(".agents/skills/verify-app/references/features", entry);
    const content = fs.readFileSync(path.join(featuresDir, entry), "utf8");
    for (const heading of requiredHeadings) {
      if (!content.includes(heading)) {
        errors.push(`${relPath}: missing required H2 heading '${heading}'.`);
      }
    }
  }
}

function validateJsonFiles(rootDir, errors) {
  const jsonPaths = [
    "package.json",
    ".github/labels.json",
    "multica/autopilots/github-issue-intake-webhook.json"
  ];
  for (const relPath of jsonPaths) {
    const fullPath = path.join(rootDir, relPath);
    try {
      const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
      if (relPath === ".github/labels.json" && Array.isArray(parsed)) {
        for (const label of parsed) {
          if (typeof label.description === "string" && label.description.length > 100) {
            errors.push(`${relPath}: label '${label.name}' description exceeds GitHub's 100-char limit (${label.description.length}).`);
          }
        }
      }
    } catch (error) {
      errors.push(`${relPath}: invalid JSON (${error.message}).`);
    }
  }
}

function main() {
  const rootDir = process.cwd();
  const errors = [];

  for (const relPath of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(rootDir, relPath))) {
      errors.push(`Missing required factory file: ${relPath}`);
    }
  }

  if (errors.length === 0) {
    const workspaceSkills = [
      ".agents/skills/verify-app/SKILL.md",
      ".agents/skills/maintain-verification/SKILL.md",
      ".agents/skills/how/SKILL.md",
      ".agents/skills/brain/SKILL.md",
      ".agents/skills/reflect/SKILL.md",
      ".agents/skills/meditate/SKILL.md"
    ];
    for (const skillPath of workspaceSkills) {
      validateSkillFile(rootDir, skillPath, errors);
    }
    validateSquadPackage(rootDir, errors);
    validateFeatureMap(rootDir, errors);
    validateJsonFiles(rootDir, errors);
  }

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`FACTORY VALIDATION ERROR: ${err}`);
    }
    process.exit(1);
  }

  console.log("Software Factory validation passed: all manifests, skills, squad files, and policies are valid.");
}

main();
