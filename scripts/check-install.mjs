#!/usr/bin/env node
// Install smoke tests on the agent CLIs found on this machine, each in an empty
// home folder, from a clean copy of what a commit would contain. This mirrors the
// awesome-copilot intake smoke test (marketplace add, then install, then look for
// the installed manifest). CLIs that are not installed are reported as skipped.
//
// Usage: node scripts/check-install.mjs [--require claude]

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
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
  const r = spawnSync(cmd, args, { env, encoding: "utf8", timeout: 180000, stdio: ["ignore", "pipe", "pipe"] });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
};
const results = [];
const size = (dir) =>
  readdirSync(dir, { withFileTypes: true }).reduce((n, e) => {
    const p = join(dir, e.name);
    return n + (e.isDirectory() ? size(p) : e.isFile() ? statSync(p).size : 0);
  }, 0);
const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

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

// Codex CLI: marketplace, install, and the pieces it reads from the root plugin.json
if (!has("codex")) {
  results.push(["Codex CLI", "skipped", "codex is not installed (npm install -g @openai/codex)"]);
} else {
  const env = homeEnv("codex");
  env.CODEX_HOME = join(env.HOME, ".codex");
  mkdirSync(env.CODEX_HOME, { recursive: true });
  const add = run("codex", ["plugin", "marketplace", "add", stage], env);
  const inst = add.ok ? run("codex", ["plugin", "add", "ux-grandmaster@ux-grandmaster"], env) : add;
  const version = JSON.parse(readFileSync(join(stage, "plugin.json"), "utf8")).version;
  const dir = join(env.CODEX_HOME, "plugins", "cache", "ux-grandmaster", "ux-grandmaster", version);
  const skills = existsSync(join(dir, "skills")) ? readdirSync(join(dir, "skills")).length : 0;
  const ok = inst.ok && skills === expectedSkills && existsSync(join(dir, "hooks", "codex-hooks.json"));
  results.push(["Codex CLI", ok ? "pass" : "fail", ok ? `${skills} skills, session hook file in place` : inst.out]);
}

// Qwen Code: finds the plugin through a marketplace file; loads the skills only
if (!has("qwen")) {
  results.push(["Qwen Code", "skipped", "qwen is not installed (npm install -g @qwen-code/qwen-code)"]);
} else {
  const env = homeEnv("qwen");
  const inst = run("qwen", ["extensions", "install", `${stage}:ux-grandmaster`, "--consent"], env);
  const list = inst.ok ? run("qwen", ["extensions", "list"], env) : inst;
  const listed = readdirSync(join(stage, "skills")).filter((n) => list.out.includes(n)).length;
  const ok = list.ok && listed === expectedSkills;
  results.push(["Qwen Code", ok ? "pass" : "fail", ok ? `${listed} skills` : list.out.slice(0, 1500)]);
}

// Claude Code: install from the marketplace into an empty home, then count the
// components, look at what landed on disk, and run the session hook as a shell would.
if (!has("claude")) {
  results.push(["Claude Code", "skipped", "claude is not installed"]);
} else {
  const env = homeEnv("claude");
  // A folder marketplace is copied as it is, so the stage must hold only published files.
  const add = run("claude", ["plugin", "marketplace", "add", stage], env);
  const inst = add.ok ? run("claude", ["plugin", "install", "ux-grandmaster@ux-grandmaster"], env) : add;
  const problems = inst.ok ? [] : [inst.out];
  const list = run("claude", ["plugin", "list"], env).out;
  const details = run("claude", ["plugin", "details", "ux-grandmaster"], env).out;
  const count = (re) => Number(details.match(re)?.[1] ?? 0);
  // Claude Code lists commands with skills: 6 short commands on top of the skills.
  if (count(/Skills \((\d+)\)/) !== expectedSkills + 6) problems.push(`expected ${expectedSkills} skills and 6 commands, got ${count(/Skills \((\d+)\)/)} in all`);
  if (count(/Agents \((\d+)\)/) !== 4) problems.push(`expected 4 agents, got ${count(/Agents \((\d+)\)/)}`);
  if (count(/Hooks \((\d+)\)/) !== 1) problems.push("the session hook is missing");
  if (/ignored because/i.test(list)) problems.push(list.match(/.*ignored because.*/i)[0].trim());
  const cache = join(env.HOME, ".claude", "plugins", "cache");
  const installed = existsSync(cache) ? size(cache) : 0;
  // Claude Code installs the packages of a root lockfile, development ones included:
  // 1.2.0 took 522 MB. Development tools live in dev/ for that reason.
  if (installed > 10 * 1048576) problems.push(`installed size is ${mb(installed)}; the plugin itself is ${mb(size(stage))}`);

  const hooks = JSON.parse(readFileSync(join(stage, "hooks", "claude-hooks.json"), "utf8")).hooks.SessionStart.flatMap((h) => h.hooks);
  const shell = (extra) =>
    hooks.map((h) => spawnSync("sh", ["-c", h.command], { env: { PATH: "/usr/bin:/bin", CLAUDE_PLUGIN_ROOT: stage, ...extra }, encoding: "utf8" }));
  const plain = shell({});
  if (plain.some((r) => r.status !== 0) || !plain[0].stdout.includes("UX Grandmaster is installed")) problems.push("the session hook does not print the note");
  if (plain[1].stdout.trim()) problems.push("the library note is printed without a library");
  if (!shell({ CLAUDE_PLUGIN_OPTION_LIBRARY_PATH: "/tmp/My Books" })[1].stdout.includes("/tmp/My Books")) problems.push("the chosen library folder does not reach the session note");
  results.push(["Claude Code", problems.length ? "fail" : "pass", problems.length ? problems.join("\n") : `${expectedSkills} skills, 6 commands, 4 agents, 1 hook, ${mb(installed)} of files`]);
}

rmSync(work, { recursive: true, force: true });
for (const [name, status, detail] of results) console.log(`${status.padEnd(7)}  ${name}${detail ? `: ${detail}` : ""}`);
// CI names the CLI it installed, so that a missing one is a failure there and not a skip.
const at = process.argv.indexOf("--require");
const required = at === -1 ? null : results.find(([name]) => name.toLowerCase().startsWith(process.argv[at + 1] ?? "?"));
if (at !== -1 && required?.[1] !== "pass") {
  console.error(`Required and not tested: ${process.argv[at + 1]}`);
  process.exit(1);
}
process.exit(results.some((r) => r[1] === "fail") ? 1 : 0);
