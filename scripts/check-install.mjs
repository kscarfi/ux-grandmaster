#!/usr/bin/env node
// Install smoke tests on the agent CLIs found on this machine, each in an empty
// home folder, from a clean copy of what a commit would contain. This mirrors the
// awesome-copilot intake smoke test (marketplace add, then install, then look for
// the installed manifest). CLIs that are not installed are reported as skipped.
//
// Usage: node scripts/check-install.mjs

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const work = mkdtempSync(join(tmpdir(), "uxg-install-"));
const stage = join(work, "ux-grandmaster");
mkdirSync(stage);
const ls = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8" });
for (const f of ls.stdout.split("\0").filter(Boolean)) {
  try {
    cpSync(join(ROOT, f), join(stage, f), { recursive: true });
  } catch {
    // deleted but still tracked
  }
}
const expectedSkills = readdirSync(join(stage, "skills")).length;

const has = (cmd) => spawnSync("bash", ["-lc", `command -v ${cmd}`]).status === 0;
const homeEnv = (name) => {
  const home = join(work, `home-${name}`);
  mkdirSync(home, { recursive: true });
  return { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_CACHE_HOME: join(home, ".cache"), XDG_DATA_HOME: join(home, ".local", "share") };
};
const run = (cmd, args, env) => {
  const r = spawnSync(cmd, args, { env, encoding: "utf8", timeout: 180000 });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
};
const results = [];

// GitHub Copilot CLI
if (!has("copilot")) {
  results.push(["GitHub Copilot CLI", "skipped", "copilot is not installed (npm install -g @github/copilot)"]);
} else {
  const env = homeEnv("copilot");
  const add = run("copilot", ["plugin", "marketplace", "add", stage], env);
  const inst = add.ok ? run("copilot", ["plugin", "install", "ux-grandmaster@ux-grandmaster"], env) : add;
  // From a GitHub source Copilot copies the plugin into installed-plugins; from a
  // local marketplace it loads the plugin live from the source folder. Accept
  // either, and take the skill count from Copilot's own install message.
  const dir = join(env.HOME, ".copilot", "installed-plugins", "ux-grandmaster", "ux-grandmaster");
  const copied = existsSync(join(dir, "plugin.json"));
  const live = /loaded live from/i.test(inst.out) && existsSync(join(stage, "plugin.json"));
  const reported = inst.out.match(/Installed (\d+) skills?/i);
  const skills = reported ? Number(reported[1]) : copied && existsSync(join(dir, "skills")) ? readdirSync(join(dir, "skills")).length : 0;
  const warn = /warn/i.test(inst.out);
  const ok = inst.ok && (copied || live) && skills === expectedSkills && !warn;
  results.push(["GitHub Copilot CLI", ok ? "pass" : "fail", ok ? `${skills} skills` : inst.out || `installed ${skills} of ${expectedSkills} skills`]);
}

// Gemini CLI
if (!has("gemini")) {
  results.push(["Gemini CLI", "skipped", "gemini is not installed"]);
} else {
  const v = run("gemini", ["extensions", "validate", stage], homeEnv("gemini"));
  results.push(["Gemini CLI", v.ok ? "pass" : "fail", v.ok ? "" : v.out]);
}

// Claude Code: load the plugin from disk and count its components
if (!has("claude")) {
  results.push(["Claude Code", "skipped", "claude is not installed"]);
} else {
  const d = spawnSync("claude", ["--plugin-dir", stage, "plugin", "details", "ux-grandmaster"], { cwd: stage, encoding: "utf8" });
  const m = (d.stdout ?? "").match(/Skills \((\d+)\)/);
  // Claude Code lists commands with skills: 6 short commands on top of the skills.
  const ok = d.status === 0 && m && Number(m[1]) === expectedSkills + 6 && /Agents \(4\)/.test(d.stdout) && /Hooks \(1\)/.test(d.stdout);
  results.push(["Claude Code", ok ? "pass" : "fail", ok ? `${expectedSkills} skills, 6 commands, 4 agents, 1 hook` : (d.stdout + d.stderr).slice(0, 2000)]);
}

rmSync(work, { recursive: true, force: true });
for (const [name, status, detail] of results) console.log(`${status.padEnd(7)}  ${name}${detail ? `: ${detail}` : ""}`);
process.exit(results.some((r) => r[1] === "fail") ? 1 : 0);
