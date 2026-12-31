#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ARTIFACT_DIRS = [
  "verification/artifacts",
  "test-results",
  "playwright-report"
];

function parseArgs(argv) {
  const args = argv.slice(2);
  const command = args[0] || "help";
  const flags = {
    json: args.includes("--json"),
    dryRun: args.includes("--dry-run"),
    help: args.includes("--help") || args.includes("-h"),
    feature: readFlagValue(args, "--feature"),
    url: readFlagValue(args, "--url") || process.env.APP_URL || "http://127.0.0.1:3000",
    steps: readFlagValue(args, "--steps") || "200"
  };
  return { command, flags };
}

function readFlagValue(args, name) {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) {
    return null;
  }
  return args[idx + 1];
}

function getGitSha() {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return "uncommitted";
  }
}

function commandExists(cmd) {
  const result = spawnSync("which", [cmd], { encoding: "utf8" });
  return result.status === 0;
}

function printOutput(data, asJson) {
  if (asJson) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  for (const [key, value] of Object.entries(data)) {
    console.log(`${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`);
  }
}

function showHelp() {
  console.log([
    "control-app.mjs — Agent-friendly CLI lever for SoftwareFactory verification",
    "",
    "Usage:",
    "  node verification/control-app.mjs <command> [options]",
    "",
    "Commands:",
    "  doctor                     Check fresh commit SHA, node version, and verification tooling",
    "  verify [--feature <name>]  Run Playwright verification with mandatory video recording",
    "  bombadil [--url <url>]     Run Bombadil property-based adversarial exploration",
    "  cleanup [--dry-run]        Remove local verification videos, traces, and reports",
    "",
    "Options:",
    "  --json                     Emit machine-readable JSON output",
    "  --dry-run                  Preview command or cleanup without side effects",
    "  --help, -h                 Show this help text"
  ].join("\n"));
}

function runDoctor(flags) {
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  const featureMapDir = path.resolve(".agents/skills/verify-app/references/features");
  const featureFiles = fs.existsSync(featureMapDir)
    ? fs.readdirSync(featureMapDir).filter((f) => f.endsWith(".md") && !f.startsWith("_") && f !== "README.md")
    : [];

  const report = {
    healthy: nodeMajor >= 20 && featureFiles.length > 0,
    commitSha: getGitSha(),
    nodeVersion: process.versions.node,
    featureCount: featureFiles.length,
    playwrightInstalled: fs.existsSync(path.resolve("node_modules/@playwright/test")),
    bombadilInstalled: commandExists("bombadil"),
    timestamp: new Date().toISOString()
  };

  printOutput(report, flags.json);
  process.exit(report.healthy ? 0 : 1);
}

function runVerify(flags) {
  const cmdArgs = ["playwright", "test", "--config=verification/playwright.config.mjs"];
  if (flags.feature) {
    cmdArgs.push("--grep", flags.feature);
  }
  if (flags.dryRun) {
    printOutput({ dryRun: true, command: `npx ${cmdArgs.join(" ")}` }, flags.json);
    return;
  }
  const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";
  const result = spawnSync(npxCommand, cmdArgs, {
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  process.exit(result.status ?? 1);
}

function runBombadil(flags) {
  const cmdArgs = ["test", flags.url, "--steps", String(flags.steps)];
  if (flags.dryRun) {
    printOutput({ dryRun: true, command: `bombadil ${cmdArgs.join(" ")}` }, flags.json);
    return;
  }
  if (!commandExists("bombadil")) {
    printOutput(
      {
        ok: false,
        error: "bombadil binary not found on PATH. Install from https://github.com/antithesishq/bombadil."
      },
      flags.json
    );
    process.exit(1);
  }
  const result = spawnSync("bombadil", cmdArgs, { stdio: "inherit" });
  process.exit(result.status ?? 1);
}

function runCleanup(flags) {
  const existing = ARTIFACT_DIRS.filter((dir) => fs.existsSync(path.resolve(dir)));
  if (flags.dryRun) {
    printOutput({ dryRun: true, wouldRemove: existing }, flags.json);
    return;
  }
  for (const dir of existing) {
    fs.rmSync(path.resolve(dir), { recursive: true, force: true });
  }
  printOutput({ removed: existing }, flags.json);
}

function main() {
  const { command, flags } = parseArgs(process.argv);
  if (flags.help || command === "help") {
    showHelp();
    return;
  }
  if (command === "doctor") {
    runDoctor(flags);
    return;
  }
  if (command === "verify") {
    runVerify(flags);
    return;
  }
  if (command === "bombadil") {
    runBombadil(flags);
    return;
  }
  if (command === "cleanup") {
    runCleanup(flags);
    return;
  }
  console.error(`Unknown command: ${command}. Run with --help for usage.`);
  process.exit(1);
}

main();
