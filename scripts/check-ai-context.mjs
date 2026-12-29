#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

const MAX_CURRENT_STATE_LINES = Number.parseInt(
  process.env.AI_CONTEXT_MAX_LINES ?? "80",
  10,
);

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

function runGit(args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

let root;
try {
  root = runGit(["rev-parse", "--show-toplevel"]);
} catch {
  console.error("ERROR: no se pudo localizar la raíz del repositorio Git.");
  process.exit(2);
}

process.chdir(root);

const requiredFiles = [
  "AGENTS.md",
  "ai-context/README.md",
  "ai-context/INDEX.md",
  "ai-context/CURRENT-STATE.md",
  "ai-context/CONTEXT-LIFECYCLE.md",
  "ai-context/AGENT-WORKFLOW.md",
  "ai-context/DECISIONS.md",
  "ai-context/KNOWN-GAPS.md",
  "docs/INDEX.md",
];

for (const path of requiredFiles) {
  if (!existsSync(path)) {
    fail(`falta el archivo requerido ${path}`);
  }
}

const currentPath = "ai-context/CURRENT-STATE.md";
if (existsSync(currentPath)) {
  const current = readFileSync(currentPath, "utf8");
  const lineCount = current.split(/\r?\n/u).length;

  if (lineCount > MAX_CURRENT_STATE_LINES) {
    fail(
      `${currentPath} tiene ${lineCount} líneas; límite L0: ${MAX_CURRENT_STATE_LINES}`,
    );
  }

  const baseMatch = current.match(
    /Base verificada:\*\*\s*`([^`]+?)\s*@\s*([0-9a-f]{7,40})`/iu,
  );

  if (!baseMatch) {
    fail(
      `${currentPath} debe contener "**Base verificada:** \`<rama> @ <commit>\`"`,
    );
  } else {
    const [, baseBranch, baseSha] = baseMatch;

    try {
      runGit(["cat-file", "-e", `${baseSha}^{commit}`]);
    } catch {
      fail(`el commit base ${baseSha} no existe en el repositorio`);
    }

    try {
      execFileSync("git", ["merge-base", "--is-ancestor", baseSha, "HEAD"], {
        stdio: "ignore",
      });
    } catch {
      fail(`${baseSha} no es ancestro de HEAD`);
    }

    console.log(`INFO: contexto anclado en ${baseBranch.trim()} @ ${baseSha}.`);
  }
}

const agents = existsSync("AGENTS.md")
  ? readFileSync("AGENTS.md", "utf8")
  : "";
const readme = existsSync("ai-context/README.md")
  ? readFileSync("ai-context/README.md", "utf8")
  : "";
const index = existsSync("ai-context/INDEX.md")
  ? readFileSync("ai-context/INDEX.md", "utf8")
  : "";

if (!agents.includes("ai-context/CURRENT-STATE.md")) {
  fail("AGENTS.md no remite a ai-context/CURRENT-STATE.md");
}
if (!readme.includes("CURRENT-STATE.md")) {
  fail("ai-context/README.md no remite a CURRENT-STATE.md");
}
if (!index.includes("CONTEXT-LIFECYCLE.md")) {
  fail("ai-context/INDEX.md no remite a CONTEXT-LIFECYCLE.md");
}
if (!index.includes("docs/INDEX.md")) {
  fail("ai-context/INDEX.md no remite a docs/INDEX.md");
}

if (process.exitCode) {
  process.exit(process.exitCode);
}

console.log(
  `OK: contexto L0 coherente; HEAD ${runGit(["rev-parse", "--short", "HEAD"])}.`,
);
