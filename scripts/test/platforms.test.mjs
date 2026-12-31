import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, posix, relative, sep, win32 } from "node:path";
import { fileURLToPath } from "node:url";
import { detectPlatforms, listFiles, projectNames, shownPath } from "../lib/platforms.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "uxg.mjs");
const scan = (root, ...args) => spawnSync(process.execPath, [CLI, "scan", root, ...args], { encoding: "utf8", maxBuffer: 1e8 });
const scanJson = (root, ...args) => JSON.parse(scan(root, "--json", ...args).stdout);

const PAGE = "export const Page = () => <img src=\"a.png\" />;\n";
/** A folder with these files: { "src/App.tsx": "text" }. */
function project(files) {
  const root = mkdtempSync(join(tmpdir(), "uxg-files-"));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  return root;
}
const read = (root) => listFiles(root).files.map((f) => relative(root, f).split(sep).join("/")).sort();

test("other files do not count against the limit of source files", () => {
  const root = project({ "app/Page.tsx": PAGE });
  mkdirSync(join(root, "data"));
  for (let i = 0; i < 20001; i++) writeFileSync(join(root, "data", `${i}.txt`), "");
  const r = scanJson(root);
  assert.equal(r.scannedFiles, 1);
  assert.equal(r.partial, false);
  assert.equal(r.counts.high, 1);
});

test("a scan that stops at the limit says so and never looks clean", () => {
  const clean = "export const A = () => <p>Hi</p>;\n";
  const root = project({ "a.tsx": clean, "b.tsx": clean, "c.tsx": clean, "notes.txt": "" });
  const full = scan(root, "--max-files", "3", "--fail-on", "low");
  assert.equal(full.status, 0);
  assert.doesNotMatch(full.stdout, /Partial/);

  const text = scan(root, "--max-files", "2");
  assert.equal(text.status, 0);
  assert.match(text.stdout, /^Scanned 2 source file\(s\) in /);
  assert.match(text.stdout, /Partial scan: .*more than 2 source files/);
  assert.match(text.stdout, /--max-files/);

  const json = scanJson(root, "--max-files", "2");
  assert.equal(json.scannedFiles, 2);
  assert.equal(json.partial, true);
  assert.match(json.warnings.join("\n"), /more than 2 source files/);

  assert.equal(scan(root, "--max-files", "2", "--fail-on", "high").status, 2, "a gate cannot pass on a part of the code");
  assert.equal(scan(root, "--max-files", "none").status, 2);
});

test("files that are too large are named", () => {
  const root = project({ "a.tsx": PAGE, "src/data.ts": `export const a = "${"x".repeat(1_000_001)}";` });
  const r = scan(root);
  assert.match(r.stdout, /Scanned 1 source file/);
  assert.match(r.stdout, /over 1 MB.*src\/data\.ts/);
  const json = scanJson(root);
  assert.equal(json.partial, true);
  assert.deepEqual(json.notRead, ["src/data.ts"]);
});

test("a folder without source files is not reported as a folder without problems", () => {
  const root = project({ "README.md": "# Hi" });
  const r = scan(root);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Scanned 0 source file\(s\)/);
  assert.match(r.stdout, /No source files found.*nothing was checked/i);
  assert.doesNotMatch(r.stdout, /Candidates: 0/);
  assert.match(scanJson(root).warnings.join("\n"), /No source files found/);
  assert.equal(scan(root, "--fail-on", "high").status, 2, "a gate that checked nothing cannot pass");
});

/** Runs the scan with a file or folder that cannot be read. Permissions do not stop the root user, so this does. */
function scanWithLocked(name, root, ...args) {
  const lock = `import fs from "node:fs"; import { syncBuiltinESMExports } from "node:module";
    for (const f of ["readFileSync", "readdirSync"]) {
      const real = fs[f];
      fs[f] = (path, ...rest) => {
        if (String(path).endsWith(${JSON.stringify(name)})) throw Object.assign(new Error("EACCES"), { code: "EACCES" });
        return real(path, ...rest);
      };
    }
    syncBuiltinESMExports();`;
  return spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(lock)}`, CLI, "scan", root, ...args], { encoding: "utf8" });
}

test("--fail-on that could not be checked ends with 2 and says why, and a finding wins with 1", () => {
  const clean = "export const A = () => <p>Hi</p>;\n";
  const reason = (r) => /--fail-on high could not be checked \(exit code 2\): (.*)\./.exec(r.stdout)?.[1];

  const none = scan(project({ "README.md": "# Hi" }), "--fail-on", "high");
  assert.deepEqual([none.status, reason(none)], [2, "there are no source files"]);

  const two = project({ "a.tsx": clean, "b.tsx": clean });
  const capped = scan(two, "--fail-on", "high", "--max-files", "1");
  assert.deepEqual([capped.status, reason(capped)], [2, "only 1 source files were read"]);
  const json = scan(two, "--fail-on", "high", "--max-files", "1", "--json");
  assert.equal(json.status, 2);
  assert.match(JSON.parse(json.stdout).warnings.at(-1), /^--fail-on high could not be checked/);

  const locked = project({ "a.tsx": clean, "secret/b.tsx": clean });
  for (const name of ["b.tsx", "secret"]) {
    const r = scanWithLocked(name, locked, "--fail-on", "high");
    assert.deepEqual([r.status, reason(r)], [2, "1 file(s) or folder(s) could not be read"], name);
    assert.equal(scanWithLocked(name, locked).status, 0, "without --fail-on nothing is asked");
  }
  const all = scanWithLocked("b.tsx", project({ "b.tsx": clean }), "--fail-on", "high");
  assert.deepEqual([all.status, reason(all)], [2, "no source file could be read"]);

  // A finding that was seen is a finding, whatever else was not read.
  const found = project({ "a.tsx": PAGE, "b.tsx": clean });
  for (const r of [scan(found, "--fail-on", "high", "--max-files", "1"), scanWithLocked("b.tsx", found, "--fail-on", "high")]) {
    assert.deepEqual([r.status, reason(r)], [1, undefined]);
  }
  assert.equal(scan(found, "--fail-on", "high", "--max-files", "1", "--rule", "tiny-text").status, 2, "a finding that is not listed does not count");
});

test("folders named like build output are read when they are part of the source", () => {
  const root = project({
    "package.json": "{}",
    "src/pages/vendor/Vendor.tsx": PAGE,
    "src/features/build/Build.tsx": PAGE,
    "app/dist/page.tsx": PAGE,
    "src/bin/Bin.tsx": PAGE,
    "src/target/Target.tsx": PAGE,
    "src/node_modules/x/index.js": "",
  });
  assert.deepEqual(read(root), ["app/dist/page.tsx", "package.json", "src/bin/Bin.tsx", "src/features/build/Build.tsx", "src/pages/vendor/Vendor.tsx", "src/target/Target.tsx"]);
  assert.equal(scanJson(root).scannedFiles, 5);
  // The same folder, scanned from inside the project.
  assert.deepEqual(read(join(root, "src", "features")), ["build/Build.tsx"]);
});

test("build output next to a project file is skipped, at any depth", () => {
  const root = project({
    "package.json": "{}",
    "dist/index.js": "",
    "out/index.html": "",
    "coverage/index.html": "",
    "packages/ui/package.json": "{}",
    "packages/ui/dist/ui.js": "",
    "packages/ui/src/dist/Dist.tsx": PAGE,
    "android/app/build.gradle.kts": "",
    "android/app/build/Generated.kt": "",
    "mobile/pubspec.yaml": "",
    "mobile/build/main.dart": "",
    "ios/App.xcodeproj/project.pbxproj": "",
    "ios/build/View.swift": "",
    "ios/Pods/Pod.swift": "",
    ".next/server/page.js": "",
    "api/composer.json": "{}",
    "api/vendor/lib/a.js": "",
  });
  assert.deepEqual(read(root), [
    "android/app/build.gradle.kts",
    "api/composer.json",
    "ios/App.xcodeproj/project.pbxproj",
    "mobile/pubspec.yaml",
    "package.json",
    "packages/ui/package.json",
    "packages/ui/src/dist/Dist.tsx",
  ]);
});

test("a plain folder that belongs to no project is treated as one", () => {
  assert.deepEqual(read(project({ "index.html": "", "dist/index.html": "" })), ["index.html"]);
});

test("Unity's Library and Temp folders are skipped only in a Unity project", () => {
  const unity = { "ProjectSettings/ProjectVersion.txt": "", "Assets/a.js": "", "Library/b.js": "", "Temp/c.js": "" };
  assert.deepEqual(read(project(unity)), ["Assets/a.js", "ProjectSettings/ProjectVersion.txt"]);
  assert.deepEqual(read(project({ "package.json": "{}", "Library/Shelf.tsx": PAGE })), ["Library/Shelf.tsx", "package.json"]);
});

const git = (cwd, ...args) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "protocol.file.allow=always", ...args], { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
};
const noGit = { skip: spawnSync("git", ["--version"]).status !== 0 };

test("a folder named like build output is skipped when git ignores it", noGit, () => {
  const root = project({
    ".gitignore": "/public/build\n",
    "package.json": "{}",
    "public/build/app.js": "",
    "public/index.html": "",
    "resources/build/Build.tsx": PAGE,
  });
  assert.deepEqual(read(root), [".gitignore", "package.json", "public/build/app.js", "public/index.html", "resources/build/Build.tsx"]);
  spawnSync("git", ["init", "-q"], { cwd: root });
  assert.deepEqual(read(root), [".gitignore", "package.json", "public/index.html", "resources/build/Build.tsx"]);
});

test("an outer repository that ignores the whole project hides nothing in it", noGit, () => {
  const outer = project({ ".gitignore": "work/\n", "work/shop/package.json": "{}", "work/shop/src/vendor/Vendors.tsx": PAGE });
  git(outer, "init", "-q");
  assert.deepEqual(read(join(outer, "work", "shop")), ["package.json", "src/vendor/Vendors.tsx"]);
});

test("a submodule does not stop the question to git about the other folders", noGit, () => {
  const lib = project({ ".gitignore": "/gen/build\n", "a.js": "" });
  git(lib, "init", "-q");
  git(lib, "add", ".");
  git(lib, "commit", "-qm", "lib");
  const root = project({ ".gitignore": "/public/build\n", "package.json": "{}", "public/build/app.js": "", "src/build/Build.tsx": PAGE });
  git(root, "init", "-q");
  git(root, "submodule", "--quiet", "add", lib, "lib");
  for (const [name, text] of [["lib/gen/build/out.js", ""], ["lib/src/build/B.tsx", PAGE]]) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  assert.deepEqual(read(root).filter((f) => /build\//.test(f)), ["lib/src/build/B.tsx", "src/build/Build.tsx"]);
});

test("git is started once for each repository, not for each folder in a submodule", noGit, () => {
  const lib = project({ "a.js": "" });
  git(lib, "init", "-q");
  git(lib, "add", ".");
  git(lib, "commit", "-qm", "lib");
  const root = project({ ".gitignore": "/public/build\n", "package.json": "{}", "public/build/app.js": "" });
  git(root, "init", "-q");
  git(root, "submodule", "--quiet", "add", lib, "lib");
  writeFileSync(join(root, "lib", ".gitignore"), "/m1/src/vendor\n");
  for (let n = 1; n <= 30; n++) {
    mkdirSync(join(root, "lib", `m${n}`, "src", "vendor"), { recursive: true });
    writeFileSync(join(root, "lib", `m${n}`, "src", "vendor", "a.js"), "");
  }
  const count = `import cp from "node:child_process"; import { syncBuiltinESMExports } from "node:module";
    const real = cp.spawnSync;
    let starts = 0;
    cp.spawnSync = (name, ...rest) => { if (name === "git") starts++; return real(name, ...rest); };
    process.on("exit", () => console.error("git starts: " + starts));
    syncBuiltinESMExports();`;
  const r = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(count)}`, CLI, "scan", root, "--json"], { encoding: "utf8" });
  assert.equal(JSON.parse(r.stdout).scannedFiles, 30, "a.js of the submodule and 29 of 30 vendor folders");
  const starts = Number(/git starts: (\d+)/.exec(r.stderr)?.[1]);
  assert.ok(starts > 0 && starts <= 6, `git was started ${starts} times`);
});

test("paths are compared the same way on Windows", () => {
  const names = projectNames("C:\\work\\game", ["C:\\work\\game\\ProjectSettings\\ProjectVersion.txt", "C:\\work\\game\\src\\App.tsx"], win32);
  assert.deepEqual(names, ["ProjectSettings/ProjectVersion.txt", "src/App.tsx"]);
  assert.deepEqual(projectNames("/", ["/src/App.tsx"]), ["src/App.tsx"]);
  assert.equal(shownPath("C:\\work\\game", win32), "C:/work/game");
  assert.equal(shownPath("/work/a\\b", posix), "/work/a\\b", "a backslash is a part of the name on other systems");
});

test("Meta Quest projects are found through Unity's files", () => {
  const root = project({ "ProjectSettings/ProjectVersion.txt": "", "Packages/manifest.json": '{"dependencies":{"com.meta.xr.sdk.core":"1.0.0"}}' });
  assert.deepEqual(detectPlatforms(root).map((p) => p.key), ["metahorizon"]);
});

test("findings name files with forward slashes", () => {
  const root = project({ "src/a/Page.tsx": PAGE });
  const r = scanJson(root);
  assert.equal(r.findings[0].file, "src/a/Page.tsx");
  assert.equal(r.root, root.split(sep).join("/"));
});
