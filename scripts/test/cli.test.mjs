import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { run as sources } from "../commands/sources.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "uxg.mjs");
const cwd = mkdtempSync(join(tmpdir(), "uxg-cli-"));
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd, timeout: 60000 });

const commands = [...run("help").stdout.matchAll(/^ {2}([a-z][a-z-]*) {2}/gm)].map((m) => m[1]);
const SUBCOMMANDS = {
  decision: ["add", "list"],
  figma: ["outline", "text", "inventory", "export"],
  library: ["index", "search", "status"],
  sources: ["add", "check", "render"],
};

/** A source log whose rendered form is far above the 64 KiB a pipe holds. */
const bigLog = join(cwd, "sources.jsonl");
writeFileSync(
  bigLog,
  Array.from({ length: 1200 }, (_, i) =>
    JSON.stringify({ claim: `c${i}`, url: `https://${i}.example`, title: `Başlık ${i}`, summary: "s".repeat(200), type: "secondary", accessed: "2026-11-01", key: true }),
  ).join("\n"),
);

/** Run in a shell, so the pipe is the one a user gets. PIPESTATUS keeps the exit code of uxg. */
const shell = (line) => spawnSync("bash", ["-c", line], { encoding: "buffer", cwd, timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
const quoted = [process.execPath, CLI].map((s) => `"${s}"`).join(" ");
const noBash = { skip: spawnSync("bash", ["-c", "exit 0"]).status === 0 ? false : "bash is not installed" };

test("the help lists every command file", () => {
  const files = readdirSync(join(HERE, "..", "commands")).map((f) => basename(f, ".mjs"));
  assert.deepEqual([...commands].sort(), files.sort());
});

test("every command answers --help and -h with its usage and exit code 0", () => {
  for (const name of commands) {
    for (const flag of ["--help", "-h"]) {
      const forms = [[flag], ["--no-such-option", flag], ...(SUBCOMMANDS[name] ?? []).flatMap((sub) => [[sub, flag], [flag, sub]])];
      for (const form of forms) {
        const r = run(name, ...form);
        const line = `uxg ${name} ${form.join(" ")}`;
        assert.equal(r.status, 0, `${line}: ${r.stderr}`);
        assert.match(r.stdout, new RegExp(`^Usage:\\n {2}uxg ${name}\\b`), line);
        assert.equal(r.stderr, "", line);
      }
    }
  }
});

test("a command with subcommands and no arguments prints its usage and exits 2", () => {
  for (const name of Object.keys(SUBCOMMANDS)) {
    const r = run(name);
    assert.equal(r.status, 2, name);
    assert.match(r.stdout, /^Usage:/, name);
  }
});

test("errors exit 2 and go to stderr", () => {
  for (const args of [["nope"], ["toString"], ["sources", "nope"], ["sources", "check", "--file", "missing.jsonl"], ["axe"], ["axe", "--nope"], ["figma", "outline", "nope"]]) {
    const r = run(...args);
    assert.equal(r.status, 2, args.join(" "));
    assert.doesNotMatch(r.stderr, /\n\s+at /, args.join(" "));
  }
  assert.match(run("toString").stderr, /Unknown command "toString"/);
});

test("output above 64 KiB arrives whole through a pipe, with the exit code", noBash, () => {
  for (const [sub, code] of [["render", 0], ["check", 1]]) {
    const expected = Buffer.from(`${sources([sub, "--file", bigLog]).output}\n`);
    assert.ok(expected.length > 2 * 65536, `the test needs a big output, got ${expected.length}`);
    // The reader starts late, so the pipe is full before anyone reads.
    const r = shell(`${quoted} sources ${sub} --file "${bigLog}" | (sleep 0.3; cat); exit \${PIPESTATUS[0]}`);
    assert.equal(r.stdout.length, expected.length, sub);
    assert.ok(r.stdout.equals(expected), sub);
    assert.equal(r.status, code, sub);
  }
});

test("a reader that stops early is not an error", noBash, () => {
  const r = shell(`${quoted} sources render --file "${bigLog}" | head -c 10; exit \${PIPESTATUS[0]}`);
  assert.equal(r.stderr.toString(), "");
  assert.equal(r.stdout.length, 10);
  assert.equal(r.status, 0);
});

test("output that cannot be written is an error in plain words", { skip: noBash.skip || (existsSync("/dev/full") ? false : "there is no /dev/full") }, () => {
  for (const args of ["help", `sources render --file "${bigLog}"`]) {
    const r = shell(`${quoted} ${args} > /dev/full`);
    assert.equal(r.status, 2, args);
    assert.match(r.stderr.toString(), /^uxg: the output could not be written: ENOSPC[^\n]*\n$/, args);
  }
  // Nobody can read the message here, the exit code still has to be right.
  assert.equal(shell(`${quoted} help > /dev/full 2>&1`).status, 2);
});

test("a command ends by itself when stdin and stdout stay open", async () => {
  const child = spawn(process.execPath, [CLI, "sources", "check", "--file", bigLog], { cwd, stdio: ["pipe", "pipe", "pipe"] });
  child.stdout.resume();
  const code = await new Promise((done, fail) => {
    const timer = setTimeout(() => fail(new Error("still running after 20 seconds")), 20000);
    child.on("exit", (c) => (clearTimeout(timer), done(c)));
  });
  assert.equal(code, 1);
});
