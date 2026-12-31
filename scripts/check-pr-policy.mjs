import fs from "node:fs";
import process from "node:process";

export const AUTO_MERGE_MAX_FILES = 15;
export const AUTO_MERGE_MAX_CHANGED_LINES = 400;

export const PROTECTED_PATH_PATTERNS = [
  { category: "auth", regex: /(^|\/)(auth|login|signin|signup|oauth|sso|session|sessions|rbac|acl|permissions?)(\/|$|\.)/i },
  { category: "auth", regex: /(^|\/)[^/]*auth[^/]*\.(js|mjs|cjs|ts|tsx|py|go|rb|java|rs)$/i },
  { category: "billing", regex: /(^|\/)(billing|payment|payments|checkout|stripe|invoice|invoices|subscription|subscriptions|wallet|pricing)(\/|$|\.)/i },
  { category: "billing", regex: /(^|\/)[^/]*(billing|payment|stripe|checkout)[^/]*\.(js|mjs|cjs|ts|tsx|py|go|rb|java|rs)$/i },
  { category: "secrets", regex: /(^|\/)(\.env|secrets?|credentials?|keystore)(\/|$|\.)/i },
  { category: "database-migration", regex: /(^|\/)(migrations?|prisma\/migrations|drizzle)(\/|$)/i },
  { category: "factory-governance", regex: /^\.github\/(workflows\/|CODEOWNERS$)/i },
  { category: "factory-governance", regex: /^(AGENTS\.md|GEMINI\.md|eslint\.config\.|\.agents\/rules\/|multica\/software-factory\/|scripts\/(check-pr-policy|anti-slop-lint|validate-factory))/i }
];

const DOCS_ONLY_PATTERNS = [
  /\.md$/i,
  /^docs\//i,
  /^brain\//i,
  /^\.github\/ISSUE_TEMPLATE\//i,
  /^\.github\/PULL_REQUEST_TEMPLATE\.md$/i
];

const VIDEO_URL_PATTERNS = [
  /https?:\/\/[^\s)]+\.(webm|mp4|mov)(\?[^\s)]*)?/i,
  /https?:\/\/github\.com\/user-attachments\/assets\/[a-z0-9-]+/i,
  /https?:\/\/github\.com\/[^/\s]+\/[^/\s]+\/actions\/runs\/\d+/i
];

const TYPE_LABELS = ["bugfix", "cleanup", "feat"];

export function findProtectedMatches(changedFiles) {
  const matches = [];
  for (const file of changedFiles) {
    const normalized = file.replace(/\\/g, "/");
    for (const rule of PROTECTED_PATH_PATTERNS) {
      if (rule.regex.test(normalized)) {
        matches.push({ file: normalized, category: rule.category });
        break;
      }
    }
  }
  return matches;
}

export function isDocsOnlyChange(changedFiles) {
  if (changedFiles.length === 0) {
    return false;
  }
  return changedFiles.every((file) => {
    const normalized = file.replace(/\\/g, "/");
    return DOCS_ONLY_PATTERNS.some((pattern) => pattern.test(normalized));
  });
}

export function hasVideoProof(body, changedFiles) {
  const text = body || "";
  const hasVideoLink = VIDEO_URL_PATTERNS.some((pattern) => pattern.test(text));
  const hasDoctorConfirm = /\[x\]\s*doctor/i.test(text) || /doctor\s*:\s*pass/i.test(text);
  if (hasVideoLink && hasDoctorConfirm) {
    return { ok: true, mode: "video" };
  }
  if (isDocsOnlyChange(changedFiles) && /video-exempt\s*:\s*docs-only/i.test(text)) {
    return { ok: true, mode: "docs-exempt" };
  }
  return {
    ok: false,
    mode: "missing",
    reason: hasVideoLink
      ? "PR includes a video/artifact link but is missing fresh-build doctor confirmation (`[x] Doctor passed`)."
      : "No verification video URL/attachment found (add Playwright `.webm`/`.mp4` or GitHub attachment/Actions artifact link plus `[x] Doctor passed`)."
  };
}

export function hasLinkedIssue(body) {
  const text = body || "";
  return /(fixes|closes|resolves|refs)\s+#\d+/i.test(text) || /\b[A-Z]{2,10}-\d+\b/.test(text);
}

export function evaluatePrPolicy(input) {
  const labels = (input.labels || []).map((label) => String(label).toLowerCase());
  const changedFiles = input.changedFiles || [];
  const changedLines = Number(input.changedLines || 0);
  const body = input.body || "";
  const isDraft = Boolean(input.isDraft);

  const matchedTypes = TYPE_LABELS.filter((label) => labels.includes(label));
  const protectedMatches = findProtectedMatches(changedFiles);
  const videoCheck = hasVideoProof(body, changedFiles);
  const linkedIssue = hasLinkedIssue(body);

  const gateErrors = [];
  const humanApprovalReasons = [];

  if (matchedTypes.length === 0) {
    gateErrors.push("Missing required PR type label: add exactly one of `bugfix`, `cleanup`, or `feat`.");
  } else if (matchedTypes.length > 1) {
    gateErrors.push(`Violates One Bug, One PR: multiple type labels present (${matchedTypes.join(", ")}).`);
  }

  if (!linkedIssue) {
    gateErrors.push("Missing linked issue reference (e.g. `Fixes #12` or Multica issue ID `SF-12`).");
  }

  if (!videoCheck.ok) {
    gateErrors.push(videoCheck.reason);
  }

  if (protectedMatches.length > 0) {
    const categories = [...new Set(protectedMatches.map((m) => m.category))].join(", ");
    humanApprovalReasons.push(`Touches protected path(s) [${categories}]: ${protectedMatches.map((m) => m.file).join(", ")}`);
  }

  const prType = matchedTypes.length === 1 ? matchedTypes[0] : null;
  if (prType === "feat") {
    humanApprovalReasons.push("New features (`feat`) always require human sign-off in Needs You.");
  }

  if (labels.includes("needs-human-approval")) {
    humanApprovalReasons.push("Explicit `needs-human-approval` label is present.");
  }

  if (changedFiles.length > AUTO_MERGE_MAX_FILES || changedLines > AUTO_MERGE_MAX_CHANGED_LINES) {
    humanApprovalReasons.push(
      `Diff exceeds small-PR auto-merge threshold (${changedFiles.length} files / ${changedLines} lines > ${AUTO_MERGE_MAX_FILES} files / ${AUTO_MERGE_MAX_CHANGED_LINES} lines).`
    );
  }

  const hasVerifiedVideoLabel = labels.includes("verified-video");
  if (!hasVerifiedVideoLabel && videoCheck.mode !== "docs-exempt") {
    humanApprovalReasons.push("Missing `verified-video` confirmation label from Verifier.");
  }

  if (isDraft) {
    humanApprovalReasons.push("PR is still a draft.");
  }

  const requiresHumanApproval = humanApprovalReasons.length > 0;
  const gatePassed = gateErrors.length === 0;
  const autoMergeEligible =
    gatePassed &&
    !requiresHumanApproval &&
    (prType === "bugfix" || prType === "cleanup");

  return {
    prType,
    gatePassed,
    gateErrors,
    touchesProtectedPaths: protectedMatches.length > 0,
    protectedMatches,
    videoCheck,
    linkedIssue,
    requiresHumanApproval,
    humanApprovalReasons,
    autoMergeEligible
  };
}

function readInputFromArgsOrEnv() {
  const fileArgIndex = process.argv.indexOf("--input");
  if (fileArgIndex !== -1 && process.argv[fileArgIndex + 1]) {
    return JSON.parse(fs.readFileSync(process.argv[fileArgIndex + 1], "utf8"));
  }
  if (process.env.PR_POLICY_INPUT_JSON) {
    return JSON.parse(process.env.PR_POLICY_INPUT_JSON);
  }
  return null;
}

function main() {
  const input = readInputFromArgsOrEnv();
  if (!input) {
    console.log("Usage: node scripts/check-pr-policy.mjs --input <pr-context.json> [--enforce]");
    process.exit(0);
  }

  const enforce = process.argv.includes("--enforce");
  const result = evaluatePrPolicy(input);
  console.log(JSON.stringify(result, null, 2));

  if (process.env.GITHUB_OUTPUT) {
    const lines = [
      `gate_passed=${result.gatePassed}`,
      `touches_protected=${result.touchesProtectedPaths}`,
      `requires_human_approval=${result.requiresHumanApproval}`,
      `auto_merge_eligible=${result.autoMergeEligible}`,
      `pr_type=${result.prType || "none"}`
    ];
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join("\n")}\n`);
  }

  if (enforce && !result.gatePassed) {
    for (const error of result.gateErrors) {
      console.error(`POLICY GATE FAILED: ${error}`);
    }
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
