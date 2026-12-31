#!/usr/bin/env node
// Builds the plugin copy that the figma-link-review eval loads.
//
// claude plugin eval only accepts a plugin shipped with a case if it sits in the
// case's own subdirectory, and an MCP server can only be mocked if the plugin
// under test declares it. So this copies the real skills, agents, hooks and
// scripts into evals/figma-link-review/harness/ and adds a placeholder "figma"
// MCP server, which the case's mocks/ answer. The copy is not committed.
// Run it before that case: node scripts/prepare-eval-harness.mjs [plugin folder]
//
// The folder defaults to this repository. run-evals.mjs passes the copy of the
// version it measures, which can be an older one with other folders.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
const H = join(PLUGIN, "evals", "figma-link-review", "harness");
rmSync(H, { recursive: true, force: true });
mkdirSync(join(H, ".claude-plugin"), { recursive: true });
// 1.2.0 keeps its commands and its hook file in .claude-plugin/. The marketplace
// file stays out: it would make the copy a marketplace instead of a plugin.
for (const d of [".claude-plugin", "skills", "agents", "commands", "hooks", "scripts"]) {
  if (!existsSync(join(PLUGIN, d))) continue;
  cpSync(join(PLUGIN, d), join(H, d), {
    recursive: true,
    filter: (p) => !p.includes(`${sep}${join("scripts", "test")}`) && basename(p) !== "marketplace.json",
  });
}
const manifest = JSON.parse(readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf8"));
delete manifest.userConfig;
writeFileSync(join(H, ".claude-plugin", "plugin.json"), JSON.stringify(manifest, null, 2) + "\n");
writeFileSync(
  join(H, ".mcp.json"),
  JSON.stringify({ mcpServers: { figma: { command: "node", args: ["-e", "process.exit(0)"] } } }, null, 2) + "\n",
);
console.log(`Harness ready at ${H}`);
