import assert from "node:assert/strict";
import test from "node:test";
import { evaluatePrPolicy } from "./check-pr-policy.mjs";

const VALID_VIDEO_BODY = [
  "Fixes #12",
  "",
  "## Verification Proof",
  "- [x] Doctor passed on fresh commit",
  "- Video: https://github.com/user-attachments/assets/12345678-abcd-ef01-2345-6789abcdef01",
  "- Bombadil: 200 steps, 0 invariant violations"
].join("\n");

test("allows auto-merge for small non-Auth/Billing bugfix PR with video proof and verified-video label", () => {
  const result = evaluatePrPolicy({
    labels: ["bugfix", "verified-video"],
    changedFiles: ["src/components/SearchBar.tsx", "src/components/SearchBar.test.tsx"],
    changedLines: 42,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.gatePassed, true);
  assert.equal(result.touchesProtectedPaths, false);
  assert.equal(result.requiresHumanApproval, false);
  assert.equal(result.autoMergeEligible, true);
});

test("allows auto-merge for small cleanup PR with video proof", () => {
  const result = evaluatePrPolicy({
    labels: ["cleanup", "verified-video"],
    changedFiles: ["src/utils/timer.ts"],
    changedLines: 18,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.gatePassed, true);
  assert.equal(result.autoMergeEligible, true);
});

test("blocks auto-merge when PR touches Auth paths", () => {
  const result = evaluatePrPolicy({
    labels: ["bugfix", "verified-video"],
    changedFiles: ["src/auth/login.ts"],
    changedLines: 12,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.gatePassed, true);
  assert.equal(result.touchesProtectedPaths, true);
  assert.equal(result.requiresHumanApproval, true);
  assert.equal(result.autoMergeEligible, false);
});

test("blocks auto-merge when PR touches Billing or Payment paths", () => {
  const result = evaluatePrPolicy({
    labels: ["bugfix", "verified-video"],
    changedFiles: ["src/billing/stripeWebhook.ts"],
    changedLines: 25,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.touchesProtectedPaths, true);
  assert.equal(result.requiresHumanApproval, true);
  assert.equal(result.autoMergeEligible, false);
});

test("blocks auto-merge for feat PRs even with video proof", () => {
  const result = evaluatePrPolicy({
    labels: ["feat", "verified-video"],
    changedFiles: ["src/components/NewWidget.tsx"],
    changedLines: 55,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.gatePassed, true);
  assert.equal(result.requiresHumanApproval, true);
  assert.equal(result.autoMergeEligible, false);
});

test("fails gate when verification video proof is missing", () => {
  const result = evaluatePrPolicy({
    labels: ["bugfix", "verified-video"],
    changedFiles: ["src/components/Button.tsx"],
    changedLines: 10,
    body: "Fixes #19\nLooks good locally, build is green!",
    isDraft: false
  });

  assert.equal(result.gatePassed, false);
  assert.equal(result.autoMergeEligible, false);
});

test("fails gate when multiple type labels violate One Bug One PR", () => {
  const result = evaluatePrPolicy({
    labels: ["bugfix", "feat", "verified-video"],
    changedFiles: ["src/app.ts"],
    changedLines: 30,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.gatePassed, false);
  assert.equal(result.autoMergeEligible, false);
});

test("allows docs-only cleanup exemption without video", () => {
  const result = evaluatePrPolicy({
    labels: ["cleanup"],
    changedFiles: ["brain/lessons/index.md"],
    changedLines: 8,
    body: "Refs SF-42\nvideo-exempt: docs-only",
    isDraft: false
  });

  assert.equal(result.gatePassed, true);
  assert.equal(result.autoMergeEligible, true);
});

test("blocks auto-merge when PR modifies CI or lint governance files", () => {
  const result = evaluatePrPolicy({
    labels: ["cleanup", "verified-video"],
    changedFiles: ["eslint.config.mjs"],
    changedLines: 6,
    body: VALID_VIDEO_BODY,
    isDraft: false
  });

  assert.equal(result.touchesProtectedPaths, true);
  assert.equal(result.requiresHumanApproval, true);
  assert.equal(result.autoMergeEligible, false);
});
