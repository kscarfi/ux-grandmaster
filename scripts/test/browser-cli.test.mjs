import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRuntime } from "../lib/runtime.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "uxg.mjs");
const run = (args, env = {}) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", env: { ...process.env, ...env } });

const dir = mkdtempSync(join(tmpdir(), "uxg-br-"));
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

test("evals can point uxg to an installed runtime with an EVAL_ variable", () => {
  // The setup help prints the runtime folder.
  const evalHome = join(dir, "eval-home");
  const ownHome = join(dir, "own-home");
  const folder = (env) => run(["setup", "--help"], { UX_GRANDMASTER_HOME: "", EVAL_UX_GRANDMASTER_HOME: "", ...env }).stdout;
  assert.ok(folder({ EVAL_UX_GRANDMASTER_HOME: evalHome }).includes(join(evalHome, "runtime")));
  assert.ok(folder({ EVAL_UX_GRANDMASTER_HOME: evalHome, UX_GRANDMASTER_HOME: ownHome }).includes(join(ownHome, "runtime")));
});

const ready = resolveRuntime("playwright") && resolveRuntime("axe-core", "axe.min.js");
const browser = { skip: ready ? false : "the browser runtime is not installed: run uxg setup" };

test("axe finds a real contrast failure and a missing label in Chromium", browser, () => {
  const r = run(["axe", page, "--json"]);
  assert.equal(r.status, 1, r.stderr);
  const ids = JSON.parse(r.stdout).violations.map((v) => v.id);
  assert.ok(ids.includes("color-contrast"), ids.join());
  assert.ok(ids.includes("label"), ids.join());
});

test("screenshot writes one PNG per width", browser, () => {
  const r = run(["screenshot", page, "--widths", "360,1280", "--out", dir, "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const { shots } = JSON.parse(r.stdout);
  assert.deepEqual(shots.map((s) => s.width), [360, 1280]);
  for (const s of shots) assert.equal(readFileSync(s.file).subarray(1, 4).toString(), "PNG");
});

test("setup says what to do when its folder cannot be written", () => {
  const file = join(mkdtempSync(join(tmpdir(), "uxg-home-")), "a-file");
  writeFileSync(file, "");
  const r = spawnSync(process.execPath, [CLI, "setup"], { encoding: "utf8", env: { ...process.env, UX_GRANDMASTER_HOME: join(file, "home") } });
  assert.equal(r.status, 2);
  assert.match(r.stdout + r.stderr, /UX_GRANDMASTER_HOME/);
});
