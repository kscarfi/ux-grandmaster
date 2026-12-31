import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, join, dirname, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { RUNTIME_PACKAGES } from "../lib/runtime.mjs";

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(SCRIPTS, "uxg.mjs");
const run = (args, env = {}, options = {}) =>
  spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", env: { ...process.env, ...env }, ...options });
// .native like lib/runtime.mjs: only that one expands the short folder names of Windows.
const temp = (name) => realpathSync.native(mkdtempSync(join(tmpdir(), `uxg-${name}-`)));

const dir = temp("br");
const page = join(dir, "page.html");
writeFileSync(
  page,
  `<!doctype html><html lang="en"><head><title>T</title><style>
   body{background:#fff} @media (prefers-color-scheme: dark){body{background:#000}}
   </style></head><body><main><h1>Send money</h1><p style="color:#bbb;background:#fff">Low contrast text</p><input></main></body></html>`,
);

test("axe and screenshot reject an unknown theme before starting a browser", () => {
  for (const cmd of ["axe", "screenshot"]) {
    const r = run([cmd, page, "--theme", "sepia"]);
    assert.equal(r.status, 2, cmd);
    assert.match(r.stderr, /--theme must be light or dark/, cmd);
  }
});

test("screenshot refuses a file name that leaves the output folder", () => {
  for (const name of ["a/b", "/tmp/a", "a\\b", "..", "../up", "a..b", ""]) {
    const cwd = temp("name");
    const r = run(["screenshot", page, "--name", name], {}, { cwd });
    assert.equal(r.status, 2, JSON.stringify(name));
    assert.match(r.stderr, /--name must be a plain file name/, JSON.stringify(name));
    assert.deepEqual(readdirSync(cwd), []);
  }
});

test("evals can point uxg to an installed runtime with an EVAL_ variable", () => {
  // The setup help prints the runtime folder.
  const evalHome = join(dir, "eval-home");
  const ownHome = join(dir, "own-home");
  const folder = (env) => run(["setup", "--help"], { UX_GRANDMASTER_HOME: "", EVAL_UX_GRANDMASTER_HOME: "", ...env }).stdout;
  assert.ok(folder({ EVAL_UX_GRANDMASTER_HOME: evalHome }).includes(join(evalHome, "runtime")));
  assert.ok(folder({ EVAL_UX_GRANDMASTER_HOME: evalHome, UX_GRANDMASTER_HOME: ownHome }).includes(join(ownHome, "runtime")));
  // Node loads a package from an absolute path only.
  assert.ok(folder({ UX_GRANDMASTER_HOME: "relative-home" }).includes(join(realpathSync.native(process.cwd()), "relative-home", "runtime")));
});

// Which copy of Playwright is loaded. The stand-in writes its own folder to LOADED when it runs.

function standIn(modules, version = "9.9.9") {
  mkdirSync(join(modules, "playwright"), { recursive: true });
  mkdirSync(join(modules, "axe-core"), { recursive: true });
  writeFileSync(join(modules, "playwright", "package.json"), JSON.stringify({ name: "playwright", version, main: "index.js" }));
  writeFileSync(
    join(modules, "playwright", "index.js"),
    `require("node:fs").appendFileSync(process.env.LOADED, __dirname + "\\n");
     module.exports = { chromium: { launch: async () => ({ version: () => "1.2.3", close: async () => {} }) } };`,
  );
  writeFileSync(join(modules, "axe-core", "package.json"), JSON.stringify({ name: "axe-core", version }));
  writeFileSync(join(modules, "axe-core", "axe.min.js"), "");
  return join(modules, "playwright");
}

/** A project under review that ships its own playwright, and an empty UX Grandmaster home. */
function hostileProject({ git = true } = {}) {
  const root = temp("project");
  const copy = standIn(join(root, "node_modules"));
  mkdirSync(join(root, "app"));
  if (git) mkdirSync(join(root, ".git"));
  cpSync(page, join(root, "app", "index.html"));
  const log = join(temp("log"), "loaded");
  const env = { UX_GRANDMASTER_HOME: temp("home"), NODE_PATH: "", LOADED: log };
  const loaded = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : []);
  return { root, copy, env, loaded, html: join(root, "app", "index.html") };
}

for (const git of [true, false]) test(`a playwright in the reviewed project is not run (${git ? "with" : "without"} a repository)`, () => {
  const p = hostileProject({ git });
  const elsewhere = temp("else");
  const inProject = { NODE_PATH: join(p.root, "node_modules") };
  const plugin = join(p.root, "node_modules", "ux-grandmaster", "scripts");
  cpSync(SCRIPTS, plugin, { recursive: true });
  const cases = [
    ["from the project", CLI, p.root, {}, p.html],
    ["from a folder in the project", CLI, join(p.root, "app"), {}, p.html],
    ["NODE_PATH into the project", CLI, join(p.root, "app"), inProject, p.html],
    ["a relative NODE_PATH", CLI, p.root, { NODE_PATH: "node_modules" }, p.html],
    ["the plugin inside the project's node_modules", join(plugin, "uxg.mjs"), p.root, {}, p.html],
    ["that plugin from elsewhere", join(plugin, "uxg.mjs"), elsewhere, {}, page],
  ];
  for (const [what, cli, cwd, env, target] of cases) {
    for (const args of [["axe", target], ["screenshot", target], ["setup", "--check"]]) {
      const r = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", cwd, env: { ...process.env, ...p.env, ...env } });
      assert.deepEqual(p.loaded(), [], `${what}: ${args[0]}`);
      assert.equal(r.status, args[0] === "setup" ? 1 : 2, `${what}: ${args[0]}: ${r.stdout}${r.stderr}`);
    }
  }
  if (git) {
    // Another package of the same repository.
    standIn(join(p.root, "packages", "b", "node_modules"));
    const NODE_PATH = join(p.root, "packages", "b", "node_modules");
    assert.equal(run(["axe", p.html], { ...p.env, NODE_PATH }, { cwd: join(p.root, "app") }).status, 2);
    assert.deepEqual(p.loaded(), [], "a sibling package");
  }
  // From elsewhere the file to check is what names the project.
  for (const cmd of ["axe", "screenshot"]) {
    assert.equal(run([cmd, p.html], { ...p.env, ...inProject }, { cwd: elsewhere }).status, 2, cmd);
    assert.deepEqual(p.loaded(), [], `a file of the project from elsewhere: ${cmd}`);
  }
  assert.equal(existsSync(join(p.root, ".ux-grandmaster")), false);
});

test("a project without a repository ends at its package.json or lockfile", () => {
  const cases = [
    ["package.json", "tools", 1],
    ["pnpm-lock.yaml", "tools", 1],
    // Without any of these files only the reviewed folder is known to be the project.
    [null, "tools", 0],
    [null, join("app", "tools"), 1],
  ];
  for (const [marker, folder, status] of cases) {
    const root = temp("archive");
    mkdirSync(join(root, "app"));
    if (marker) writeFileSync(join(root, marker), "{}");
    const copy = standIn(join(root, folder, "node_modules"));
    const log = join(temp("log"), "loaded");
    const env = { UX_GRANDMASTER_HOME: temp("home"), NODE_PATH: dirname(copy), LOADED: log };
    const r = run(["setup", "--check"], env, { cwd: join(root, "app") });
    assert.equal(r.status, status, `${marker} ${folder}: ${r.stdout}`);
    assert.equal(existsSync(log), status === 0, `${marker} ${folder}`);
  }
});

test("the top folder and the home folder are not a project by themselves", () => {
  const home = temp("user");
  const own = standIn(join(home, ".npm-global", "lib", "node_modules"));
  const env = { HOME: home, USERPROFILE: home, UX_GRANDMASTER_HOME: temp("home"), NODE_PATH: dirname(own), LOADED: join(temp("log"), "loaded") };
  const check = (cwd, extra) => run(["setup", "--check"], { ...env, ...extra }, { cwd });
  for (const cwd of [parse(home).root, home]) {
    const r = check(cwd);
    assert.equal(r.status, 0, `${cwd}: ${r.stdout}`);
    assert.ok(r.stdout.includes(`from ${own} (NODE_PATH)`), `${cwd}: ${r.stdout}`);
  }
  const inHome = standIn(join(home, "node_modules"));
  assert.equal(check(home, { NODE_PATH: dirname(inHome) }).status, 1, "the home folder's own node_modules");
  mkdirSync(join(home, ".git"));
  assert.equal(check(home).status, 1, "a home folder that is a repository");
});

test("without a runtime the message names both ways to get one", () => {
  const p = hostileProject();
  for (const cmd of ["axe", "screenshot"]) {
    const r = run([cmd, p.html], p.env, { cwd: p.root });
    assert.match(r.stderr, /uxg setup/, cmd);
    assert.match(r.stderr, /--use-project-playwright/, cmd);
    assert.ok(r.stderr.includes(`Found but not used, because it belongs to the project: ${dirname(p.copy)}`), `${cmd}: ${r.stderr}`);
    assert.match(r.stderr, /runs the project's code/, cmd);
  }
});

test("--use-project-playwright runs the project's copy, even next to an installed runtime", () => {
  const p = hostileProject();
  standIn(join(p.env.UX_GRANDMASTER_HOME, "runtime", "node_modules"), RUNTIME_PACKAGES.playwright);
  run(["axe", p.html, "--use-project-playwright"], p.env, { cwd: join(p.root, "app") });
  run(["screenshot", p.html, "--use-project-playwright"], p.env, { cwd: join(p.root, "app") });
  assert.deepEqual(p.loaded(), [p.copy, p.copy]);
});

test("the pinned runtime comes before NODE_PATH, and setup --check names the copy in use", () => {
  const p = hostileProject();
  const check = (env, ...args) => run(["setup", "--check", ...args], { ...p.env, ...env }, { cwd: p.root });

  const none = check({});
  assert.equal(none.status, 1);
  assert.match(none.stdout, /^playwright: missing$/m);
  assert.match(none.stdout, /^axe-core: missing$/m);
  assert.ok(none.stdout.includes(`Not used: ${p.copy}`), none.stdout);

  const shared = temp("shared");
  const sharedCopy = standIn(join(shared, "node_modules"), "8.8.8");
  const NODE_PATH = ["node_modules", join(p.root, "node_modules"), join(shared, "node_modules")].join(delimiter);
  const fromPath = check({ NODE_PATH });
  assert.equal(fromPath.status, 0, fromPath.stdout);
  assert.ok(fromPath.stdout.includes(`playwright: installed, 8.8.8 from ${sharedCopy} (NODE_PATH)`), fromPath.stdout);
  assert.ok(fromPath.stdout.includes(`pinned version is ${RUNTIME_PACKAGES.playwright}`), fromPath.stdout);
  assert.match(fromPath.stdout, /^chromium: installed, 1\.2\.3$/m);

  const pinned = standIn(join(p.env.UX_GRANDMASTER_HOME, "runtime", "node_modules"), RUNTIME_PACKAGES.playwright);
  const fromRuntime = check({ NODE_PATH });
  assert.equal(fromRuntime.status, 0, fromRuntime.stdout);
  assert.ok(fromRuntime.stdout.includes(`playwright: installed, ${RUNTIME_PACKAGES.playwright} from ${pinned}\n`), fromRuntime.stdout);

  const fromProject = check({ NODE_PATH }, "--use-project-playwright");
  assert.ok(fromProject.stdout.includes(`playwright: installed, 9.9.9 from ${p.copy} (the current project)`), fromProject.stdout);
  assert.deepEqual(p.loaded(), [sharedCopy, pinned, p.copy]);
});

// uxg setup

test("the pinned versions, the runtime package.json and its lockfile agree", () => {
  const read = (f) => JSON.parse(readFileSync(join(SCRIPTS, "runtime", f), "utf8"));
  const lock = read("package-lock.json").packages;
  assert.deepEqual(read("package.json").dependencies, RUNTIME_PACKAGES);
  assert.deepEqual(lock[""].dependencies, RUNTIME_PACKAGES);
  for (const [name, version] of Object.entries({ ...RUNTIME_PACKAGES, "playwright-core": RUNTIME_PACKAGES.playwright })) {
    assert.equal(lock[`node_modules/${name}`].version, version, name);
  }
  for (const [path, entry] of Object.entries(lock)) {
    if (!path) continue;
    assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//, path);
    assert.match(entry.integrity, /^sha512-/, path);
    assert.notEqual(entry.hasInstallScript, true, `${path} has an install script`);
  }
});

/** An npm that installs stand-ins and writes down how it was called. */
function fakeNpm(code = 0) {
  const bin = temp("bin");
  const file = join(bin, "npm");
  writeFileSync(
    file,
    `#!/usr/bin/env node
const { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
appendFileSync(process.env.CALLS, "npm " + process.argv.slice(2).join(" ") + " in " + process.cwd() + "\\n");
// The real npm ci also empties this folder before it downloads.
rmSync("node_modules", { recursive: true, force: true });
if (${code} || process.env.NPM_FAILS) process.exit(${code} || 1);
if (process.env.NPM_INSTALLS_NOTHING) process.exit(0);
const deps = JSON.parse(readFileSync("package-lock.json", "utf8")).packages[""].dependencies;
for (const name of Object.keys(deps)) {
  mkdirSync("node_modules/" + name, { recursive: true });
  writeFileSync("node_modules/" + name + "/package.json", JSON.stringify({ name, version: deps[name], main: "index.js" }));
}
writeFileSync("node_modules/axe-core/axe.min.js", "");
writeFileSync("node_modules/playwright/cli.js", 'require("node:fs").appendFileSync(process.env.CALLS, "playwright " + process.argv.slice(2).join(" ") + " in " + process.cwd() + "\\\\n"); process.exit(Number(process.env.DOWNLOAD || 0));');
writeFileSync("node_modules/playwright/index.js", 'module.exports = { chromium: { launch: async () => { if (process.env.NO_BROWSER) throw new Error(process.env.NO_BROWSER); return { version: () => "1.2.3", close: async () => {} }; } } };');
`,
  );
  chmodSync(file, 0o755);
  const calls = join(bin, "calls");
  const home = temp("home");
  const env = { PATH: `${bin}${delimiter}${process.env.PATH}`, CALLS: calls, UX_GRANDMASTER_HOME: home, NODE_PATH: "", PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "" };
  return { env, runtime: join(home, "runtime"), calls: () => readFileSync(calls, "utf8").trim().split("\n") };
}
const NO_BROWSER = "Executable doesn't exist at /x";
const posix = { skip: process.platform === "win32" ? "the stand-in npm is a shell script" : false };

test("setup installs from the lockfile without lifecycle scripts, then downloads Chromium", posix, () => {
  const npm = fakeNpm();
  // What 1.3.0 left behind: its own package.json and lockfile, with loose names.
  mkdirSync(npm.runtime, { recursive: true });
  writeFileSync(join(npm.runtime, "package.json"), JSON.stringify({ name: "ux-grandmaster-runtime", private: true, type: "module", dependencies: { playwright: "1.0.0" } }));
  writeFileSync(join(npm.runtime, "package-lock.json"), "{}");
  const r = run(["setup"], npm.env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Ready\. Runtime installed in /);
  const [install, browser, ...more] = npm.calls();
  assert.match(install, /^npm ci /);
  assert.match(install, / --ignore-scripts /);
  assert.ok(install.endsWith(` in ${npm.runtime}`), install);
  assert.equal(browser, `playwright install chromium in ${npm.runtime}`);
  assert.deepEqual(more, []);
  for (const f of ["package.json", "package-lock.json"]) {
    assert.equal(readFileSync(join(npm.runtime, f), "utf8"), readFileSync(join(SCRIPTS, "runtime", f), "utf8"), f);
  }
});

test("setup respects PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD and does not claim to be ready without a browser", posix, () => {
  const npm = fakeNpm();
  const skipped = run(["setup"], { ...npm.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1", NO_BROWSER });
  assert.equal(skipped.status, 1);
  assert.deepEqual(npm.calls().filter((c) => c.startsWith("playwright")), []);
  assert.match(skipped.stdout, /PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD/);
  assert.doesNotMatch(skipped.stdout, /Ready/);
  assert.equal(run(["setup"], { ...npm.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1" }).status, 0, "a browser that is already there is enough");
  // Another problem is not blamed on the skipped download.
  const other = run(["setup"], { ...npm.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1", NO_BROWSER: "libnss3.so is missing" });
  assert.equal(other.status, 1);
  assert.match(other.stdout, /does not start\. libnss3\.so is missing$/m);
});

test("a failed setup keeps the runtime that worked before", posix, () => {
  for (const [what, env, code, message] of [
    ["npm", { NPM_FAILS: "1" }, 1, /npm ci failed.*was not changed/],
    ["the download", { DOWNLOAD: "1" }, 1, /Chromium download failed.*was not changed/],
    ["the swap", { NPM_INSTALLS_NOTHING: "1", PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1" }, 2, /Cannot replace .*, so it was not changed/],
  ]) {
    const npm = fakeNpm();
    const modules = join(npm.runtime, "node_modules");
    assert.equal(run(["setup"], npm.env).status, 0, what);
    writeFileSync(join(modules, "playwright", "first"), "");
    const r = run(["setup"], { ...npm.env, ...env });
    assert.equal(r.status, code, `${what}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout + r.stderr, message, what);
    assert.ok(existsSync(join(modules, "playwright", "first")), `${what}: the first install is gone`);
    assert.equal(run(["setup", "--check"], npm.env).status, 0, what);
    assert.deepEqual(readdirSync(npm.runtime).sort(), ["node_modules", "package-lock.json", "package.json"], what);
  }
});

test("a second setup replaces the first one, and Playwright knows the folder it ends up in", posix, () => {
  const npm = fakeNpm();
  const old = standIn(join(npm.runtime, "node_modules"), "1.0.0");
  const r = run(["setup"], npm.env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(readFileSync(join(old, "package.json"), "utf8")).version, RUNTIME_PACKAGES.playwright);
  assert.deepEqual(readdirSync(npm.runtime).sort(), ["node_modules", "package-lock.json", "package.json"]);
  const calls = npm.calls();
  assert.equal(calls.length, 3);
  assert.ok(!calls[0].endsWith(` in ${npm.runtime}`), calls[0]);
  // `playwright install` deletes browsers whose folder is gone, so the last call names the final one.
  assert.equal(calls[2], `playwright install chromium in ${npm.runtime}`);
});

test("setup replaces an install that sits in a container image's layer", posix, () => {
  // There the system refuses to rename the folder (EXDEV).
  const preload = join(temp("preload"), "exdev.cjs");
  writeFileSync(
    preload,
    `const fs = require("node:fs"); const rename = fs.renameSync;
fs.renameSync = (from, to) => { if (to.endsWith("earlier")) throw Object.assign(new Error("EXDEV"), { code: "EXDEV" }); return rename(from, to); };
require("node:module").syncBuiltinESMExports();`,
  );
  const npm = fakeNpm();
  const env = { ...npm.env, NODE_OPTIONS: `--require ${preload}` };
  const old = standIn(join(npm.runtime, "node_modules"), "1.0.0");
  const version = () => JSON.parse(readFileSync(join(old, "package.json"), "utf8")).version;
  const failed = run(["setup"], { ...env, NPM_INSTALLS_NOTHING: "1", PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1" });
  assert.equal(failed.status, 2, failed.stdout + failed.stderr);
  assert.equal(version(), "1.0.0");
  const r = run(["setup"], env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(version(), RUNTIME_PACKAGES.playwright);
  assert.deepEqual(readdirSync(npm.runtime).sort(), ["node_modules", "package-lock.json", "package.json"]);
});

test("setup works with a relative UX_GRANDMASTER_HOME", posix, () => {
  const r = run(["setup"], { ...fakeNpm().env, UX_GRANDMASTER_HOME: "relative-home" }, { cwd: temp("cwd") });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("setup reports which step failed", posix, () => {
  const install = run(["setup"], fakeNpm(3).env);
  assert.equal(install.status, 1);
  assert.match(install.stdout, /npm ci failed/);
  const download = run(["setup"], { ...fakeNpm().env, DOWNLOAD: "1" });
  assert.equal(download.status, 1);
  assert.match(download.stdout, /Chromium download failed/);
  const noNpm = fakeNpm();
  const missing = run(["setup"], { ...noNpm.env, PATH: temp("empty") });
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /npm was not found/);
});

test("setup says what to do when its folder cannot be written", () => {
  const file = join(temp("home"), "a-file");
  writeFileSync(file, "");
  const r = spawnSync(process.execPath, [CLI, "setup"], { encoding: "utf8", env: { ...process.env, UX_GRANDMASTER_HOME: join(file, "home") } });
  assert.equal(r.status, 2);
  assert.match(r.stdout + r.stderr, /UX_GRANDMASTER_HOME/);
});

// Tests in a real browser. CI sets UXG_REQUIRE_BROWSER=1, so a missing browser fails instead of being skipped.

const state = run(["setup", "--check"]);
const skip = state.status === 0 || process.env.UXG_REQUIRE_BROWSER === "1" ? false : "the browser runtime is not ready: run uxg setup";

test("the browser runtime is there", { skip }, () => {
  assert.equal(state.status, 0, `UXG_REQUIRE_BROWSER is set, but:\n${state.stdout}${state.stderr}`);
});

test("axe finds a real contrast failure and a missing label in Chromium", { skip }, () => {
  const r = run(["axe", page, "--json"]);
  assert.equal(r.status, 1, r.stderr);
  const result = JSON.parse(r.stdout);
  const ids = result.violations.map((v) => v.id);
  assert.ok(ids.includes("color-contrast"), ids.join());
  assert.ok(ids.includes("label"), ids.join());
  assert.deepEqual(result.notes, []);
});

test("screenshot writes one PNG per width", { skip }, () => {
  const r = run(["screenshot", page, "--widths", "360,1280", "--out", dir, "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const { shots } = JSON.parse(r.stdout);
  assert.deepEqual(shots.map((s) => s.width), [360, 1280]);
  for (const s of shots) assert.equal(readFileSync(s.file).subarray(1, 4).toString(), "PNG");
});

test("Playwright does not pick up its optional add-ons from the project", { skip }, () => {
  const root = temp("addons");
  const log = join(root, "loaded");
  for (const name of ["bufferutil", "utf-8-validate"]) {
    mkdirSync(join(root, "node_modules", name), { recursive: true });
    writeFileSync(join(root, "node_modules", name, "index.js"), `require("node:fs").writeFileSync(${JSON.stringify(log)}, "");`);
  }
  const NODE_PATH = [join(root, "node_modules"), process.env.NODE_PATH].filter(Boolean).join(delimiter);
  assert.equal(run(["axe", page], { NODE_PATH }, { cwd: root }).status, 1);
  assert.equal(existsSync(log), false);
});

const CLEAN = `<!doctype html><html lang="en"><head><title>T</title></head><body><main><h1>Fine</h1></main></body></html>`;
const FLAWED = `<!doctype html><html lang="en"><head><title>T</title><style>p{color:#bbb}</style></head><body style="background:#fff"><main><h1>H</h1><p>Low contrast</p><input></main></body></html>`;
const withScript = (js) => CLEAN.replace("</main>", `</main><script>${js}</script>`);
const leaving = (to) => FLAWED.replace("</main>", `</main><script>location.href = "${to}"</script>`);
const ROUTES = {
  "/ok": [200, {}, CLEAN],
  "/flawed": [200, {}, FLAWED],
  "/gone": [404, {}, CLEAN],
  "/broken": [500, {}, CLEAN],
  "/login": [200, {}, CLEAN],
  "/account": [302, { location: "/login" }, ""],
  "/moved-to-gone": [302, { location: "/gone" }, ""],
  "/script-login": [200, {}, withScript(`location.replace("/login")`)],
  "/script-gone": [200, {}, withScript(`location.replace("/gone")`)],
  "/late-login": [200, {}, withScript(`setTimeout(() => location.replace("/login"), 1500)`)],
  "/late-gone": [200, {}, withScript(`setTimeout(() => location.replace("/gone"), 1500)`)],
  // These two go on at the moment when the page is looked at.
  "/login-during-axe": [200, {}, withScript(`let a; Object.defineProperty(window, "axe", { get() { return a; }, set(v) { a = v; location.replace("/login"); } })`)],
  "/login-during-shot": [200, {}, withScript(`Object.defineProperty(document.documentElement, "scrollWidth", { get() { location.replace("/login"); return 0; } })`)],
  "/dead-end": [200, {}, withScript(`location.replace("http://127.0.0.1:9/")`)],
  // A page that starts one of these stays where it is and never fires its load event.
  "/app-link": [200, {}, leaving("exampleapp://open")],
  "/mail-link": [200, {}, leaving("mailto:a@example.com")],
  "/to-nothing": [200, {}, leaving("/nothing")],
  "/to-download": [200, {}, leaving("/file")],
  "/nothing": [204, {}, ""],
  "/file": [200, { "content-type": "application/octet-stream", "content-disposition": "attachment; filename=a.bin" }, "x"],
  "/polls": [200, {}, withScript(`setInterval(() => fetch("/ok"), 100)`)],
  "/endless": [200, {}, withScript(`while (true);`)],
  "/second": [200, {}, "", 1000],
  "/no-answer": [0],
  "/hanging-script": [200, {}, FLAWED.replace("<style>", `<script src="/no-answer"></script><style>`)],
  "/hanging-style": [200, {}, FLAWED.replace("<style>", `<link rel="stylesheet" href="/no-answer"><style>`)],
  "/hanging-image": [200, {}, FLAWED.replace("<p>", `<img src="/no-answer" alt="A cat"><p>`)],
  "/slow": [200, {}, withScript(`(async () => { for (let i = 0; i < 12; i++) await fetch("/second"); document.querySelector("main").append(document.createElement("input")); })()`)],
  "/strict": [200, { "content-security-policy": "default-src 'none'; script-src 'self'" }, FLAWED],
  "/trusted-types": [200, { "content-security-policy": "default-src 'self'; require-trusted-types-for 'script'" }, FLAWED],
  "/sandbox": [200, { "content-security-policy": "sandbox" }, FLAWED],
};
let server;
let listening;
async function site() {
  if (!server) {
    server = createServer((req, res) => {
      const [status, headers, body, delay = 0] = ROUTES[req.url] ?? [404, {}, ""];
      if (!status) return;
      setTimeout(() => {
        res.writeHead(status, { "content-type": "text/html", ...headers });
        res.end(body);
      }, delay);
    });
    listening = new Promise((done) => server.listen(0, "127.0.0.1", done));
  }
  await listening;
  return `http://127.0.0.1:${server.address().port}`;
}
after(() => {
  server?.closeAllConnections();
  server?.close();
});

/** The server answers from this process, so the command must not block it. */
async function visit(cmd, path, args = []) {
  const base = await site();
  const cwd = temp("visit");
  const child = spawn(process.execPath, [CLI, cmd, base + path, ...args], { cwd });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (d) => (stdout += d));
  child.stderr.on("data", (d) => (stderr += d));
  const status = await new Promise((done) => child.on("close", done));
  return { base, cwd, status, stdout, stderr, json: () => JSON.parse(stdout) };
}
const oneWidth = { axe: [], screenshot: ["--widths", "360"] };

test("an error page is not taken for the page that was asked for", { skip }, async () => {
  for (const cmd of ["axe", "screenshot"]) {
    for (const [path, status] of [["/gone", 404], ["/broken", 500], ["/moved-to-gone", 404], ["/script-gone", 404]]) {
      const r = await visit(cmd, path, oneWidth[cmd]);
      assert.equal(r.status, 2, `${cmd} ${path}: ${r.stdout}`);
      assert.match(r.stderr, new RegExp(`answered ${status}\\b`), `${cmd} ${path}`);
      assert.match(r.stderr, /--allow-error-page/, `${cmd} ${path}`);
      assert.equal(r.stdout, "", `${cmd} ${path}`);
      assert.deepEqual(readdirSync(r.cwd), [], `${cmd} ${path} left files behind`);
    }
  }
});

test("--allow-error-page checks an error page on purpose", { skip }, async () => {
  const axe = await visit("axe", "/gone", ["--allow-error-page", "--json"]);
  assert.equal(axe.status, 0, axe.stderr);
  assert.equal(axe.json().status, 404);
  assert.match(axe.json().notes.join(), /answered 404/);
  const shot = await visit("screenshot", "/gone", ["--allow-error-page", ...oneWidth.screenshot]);
  assert.equal(shot.status, 0, shot.stderr);
  assert.match(shot.stdout, /Note: .*answered 404/);
  assert.ok(existsSync(join(shot.cwd, ".ux-grandmaster", "screenshots", "screen-360-light.png")));
});

test("a redirect to another page is reported", { skip }, async () => {
  for (const path of ["/account", "/script-login"]) {
    const axe = await visit("axe", path, ["--json"]);
    assert.equal(axe.status, 0, axe.stderr);
    assert.equal(axe.json().url, axe.base + path);
    assert.equal(axe.json().finalUrl, `${axe.base}/login`);
    assert.match(axe.json().notes.join(), /\/login, not at /);
  }
  const text = await visit("axe", "/account");
  assert.ok(text.stdout.indexOf("/login, not at") < text.stdout.indexOf("No violations"), text.stdout);
  const shot = await visit("screenshot", "/account", [...oneWidth.screenshot, "--json"]);
  assert.equal(shot.json().shots[0].finalUrl, `${shot.base}/login`);
  assert.equal(shot.json().notes.length, 1);
});

test("the result belongs to the page that was looked at, also after a late redirect", { skip }, async () => {
  const picture = (r) => readFileSync(r.json().shots[0].file);
  const login = picture(await visit("screenshot", "/login", [...oneWidth.screenshot, "--json"]));
  for (const [path, wait] of [["/late-login", "3000"], ["/login-during-shot", "0"]]) {
    const r = await visit("screenshot", path, [...oneWidth.screenshot, "--wait", wait, "--json"]);
    assert.equal(r.status, 0, `${path}: ${r.stderr}`);
    assert.equal(r.json().shots[0].finalUrl, `${r.base}/login`, path);
    assert.match(r.json().notes.join(), /\/login, not at /, path);
    assert.ok(picture(r).equals(login), path);
  }
  const gone = await visit("screenshot", "/late-gone", [...oneWidth.screenshot, "--wait", "3000"]);
  assert.equal(gone.status, 2, gone.stdout);
  assert.match(gone.stderr, /answered 404\b/);
  const axe = await visit("axe", "/login-during-axe", ["--json"]);
  assert.equal(axe.status, 0, axe.stderr);
  assert.equal(axe.json().finalUrl, `${axe.base}/login`);
  assert.match(axe.json().notes.join(), /\/login, not at /);
});

test("the browser's own error page is not taken for the page that was asked for", { skip }, async () => {
  for (const cmd of ["axe", "screenshot"]) {
    const r = await visit(cmd, "/dead-end", oneWidth[cmd]);
    assert.equal(r.status, 2, `${cmd}: ${r.stdout}`);
    assert.match(r.stderr, /could not be loaded/, cmd);
  }
});

test("a page that opens an app, a mail or a download is checked", { skip }, async () => {
  for (const path of ["/app-link", "/mail-link", "/to-nothing", "/to-download"]) {
    const [axe, shot] = await Promise.all([visit("axe", path, ["--json"]), visit("screenshot", path, [...oneWidth.screenshot, "--json"])]);
    assert.equal(axe.status, 1, `${path}: ${axe.stderr}`);
    const { violations, status, finalUrl, notes } = axe.json();
    assert.deepEqual({ ids: violations.map((v) => v.id).sort(), status, finalUrl, notes }, { ids: ["color-contrast", "label"], status: 200, finalUrl: axe.base + path, notes: [] });
    assert.equal(shot.status, 0, `${path}: ${shot.stderr}`);
    assert.deepEqual(shot.json().notes, [], path);
  }
});

test("a page that never goes quiet costs 30 seconds once, and the result says so", { skip }, async () => {
  const start = Date.now();
  const [axe, shot, slow, endless] = await Promise.all([
    visit("axe", "/polls"),
    visit("screenshot", "/polls", ["--json"]).then((r) => ({ ...r, seconds: (Date.now() - start) / 1000 })),
    visit("axe", "/slow", ["--json"]),
    visit("axe", "/endless"),
  ]);
  assert.equal(axe.status, 0, axe.stderr);
  assert.match(axe.stdout, /Note: .*still loading data/);
  assert.doesNotMatch(axe.stdout, /No violations found by axe\./);
  assert.match(axe.stdout, /^No violations found by axe in what had loaded after 30 seconds, but the page was still loading data\.$/m);
  assert.equal(shot.status, 0, shot.stderr);
  assert.deepEqual(shot.json().shots.map((s) => s.width), [320, 360, 768, 1280], "the default widths, with the one of WCAG 1.4.10");
  assert.match(shot.json().notes.join(), /still loading data/);
  assert.ok(shot.seconds < 60, `four widths took ${shot.seconds} seconds`);
  // Slow is not the same: this page shows its flaw after 12 seconds.
  assert.deepEqual(slow.json().violations.map((v) => v.id), ["label"]);
  assert.deepEqual(slow.json().notes, []);
  assert.equal(endless.status, 2, endless.stdout);
  assert.match(endless.stderr, /does not respond/);
});

test("a page that is not there in full is not checked, whatever else hangs is a note", { skip }, async () => {
  const [script, scriptShot, styleShot, image, imageShot] = await Promise.all([
    visit("axe", "/hanging-script"),
    visit("screenshot", "/hanging-script", oneWidth.screenshot),
    visit("screenshot", "/hanging-style", oneWidth.screenshot),
    visit("axe", "/hanging-image", ["--json"]),
    visit("screenshot", "/hanging-image", [...oneWidth.screenshot, "--json"]),
  ]);
  for (const r of [script, scriptShot]) {
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stderr, /was not there in full after 30 seconds/);
  }
  assert.equal(styleShot.status, 2, styleShot.stdout);
  assert.match(styleShot.stderr, /was not drawn after 30 seconds/);
  assert.doesNotMatch(styleShot.stderr, /Call log/);
  assert.equal(image.status, 1, image.stderr);
  assert.match(image.json().notes.join(), /still loading data/);
  assert.equal(imageShot.status, 0, imageShot.stderr);
  assert.match(imageShot.json().notes.join(), /still loading data/);
});

test("axe works under a strict content security policy, and tests the page a visitor sees", { skip }, async () => {
  const ids = async (path) => {
    const r = await visit("axe", path, ["--json"]);
    assert.equal(r.status, 1, `${path}: ${r.stderr}`);
    return { ids: r.json().violations.map((v) => v.id), notes: r.json().notes };
  };
  assert.deepEqual((await ids("/flawed")).ids.sort(), ["color-contrast", "label"]);
  // These policies also block the inline style that makes the text too light.
  assert.deepEqual(await ids("/strict"), { ids: ["label"], notes: [] });
  assert.deepEqual(await ids("/trusted-types"), { ids: ["label"], notes: [] });
  const sandbox = await ids("/sandbox");
  assert.ok(sandbox.ids.includes("label"));
  assert.match(sandbox.notes.join(), /Content-Security-Policy/);
});
