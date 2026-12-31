import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const TARGET_DIRS = ["scripts", "verification", "src"];
const CODE_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx"]);
const IGNORED_DIRS = new Set(["node_modules", "artifacts", "test-results", "playwright-report"]);

const FORBIDDEN_PATTERNS = [
  {
    id: "no-lint-suppression",
    regex: /\b(eslint-disable(?:-next-line|-line)?|@ts-ignore|@ts-expect-error|@ts-nocheck)\b/i,
    message: "Lint and type suppressions are forbidden; fix the root cause or escalate to Needs You."
  },
  {
    id: "no-bandaid-todo",
    regex: /\/\/\s*(TODO|FIXME|HACK|XXX)\b/i,
    message: "Band-aid TODO/FIXME/HACK comments are forbidden; file a tracked issue instead."
  },
  {
    id: "no-debugger",
    regex: /^\s*debugger\s*;?\s*$/,
    message: "Remove debugger statements."
  }
];

function collectCodeFiles(rootDir) {
  const files = [];
  for (const dirName of TARGET_DIRS) {
    const startDir = path.join(rootDir, dirName);
    if (!fs.existsSync(startDir)) {
      continue;
    }
    walk(startDir, files);
  }
  return files;
}

function walk(currentDir, out) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, out);
    } else if (CODE_EXTENSIONS.has(path.extname(entry.name))) {
      out.push(fullPath);
    }
  }
}

export function lintFileContent(filePath, content) {
  const violations = [];
  const lines = content.split(/\r?\n/);
  let commentLineCount = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const lineNumber = index + 1;
    const trimmed = line.trim();

    if (trimmed.startsWith("//") && !(lineNumber === 1 && trimmed.startsWith("#!"))) {
      commentLineCount += 1;
    }

    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(line)) {
        violations.push({
          file: filePath,
          line: lineNumber,
          rule: rule.id,
          message: rule.message
        });
      }
    }
  }

  const nonEmptyLines = lines.filter((line) => line.trim().length > 0).length;
  if (nonEmptyLines >= 20 && commentLineCount / nonEmptyLines > 0.1) {
    violations.push({
      file: filePath,
      line: 1,
      rule: "max-comment-ratio",
      message: `Comment ratio too high (${commentLineCount}/${nonEmptyLines}); prefer self-explanatory code over narrating comments.`
    });
  }

  return violations;
}

function main() {
  const rootDir = process.cwd();
  const files = collectCodeFiles(rootDir);
  const allViolations = [];

  for (const filePath of files) {
    const relPath = path.relative(rootDir, filePath);
    if (relPath === path.join("scripts", "anti-slop-lint.mjs")) {
      continue;
    }
    const content = fs.readFileSync(filePath, "utf8");
    allViolations.push(...lintFileContent(relPath, content));
  }

  if (allViolations.length > 0) {
    for (const violation of allViolations) {
      console.error(`${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`);
    }
    process.exit(1);
  }

  console.log(`anti-slop-lint passed (${files.length} files scanned, 0 violations).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
