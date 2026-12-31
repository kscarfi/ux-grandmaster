// Detect which platforms and UI frameworks a project targets, and point to the
// official design guidelines for each. URLs checked on 2026-11-20.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import * as nodePath from "node:path";

const { dirname, join } = nodePath;

export const GUIDELINES = {
  web: {
    name: "Web",
    links: [
      ["WCAG 2.2", "https://www.w3.org/TR/WCAG22/"],
      ["WAI-ARIA Authoring Practices", "https://www.w3.org/WAI/ARIA/apg/"],
      ["MDN Accessibility", "https://developer.mozilla.org/en-US/docs/Web/Accessibility"],
    ],
  },
  ios: {
    name: "iOS and iPadOS",
    links: [
      ["Apple HIG: Designing for iOS", "https://developer.apple.com/design/human-interface-guidelines/designing-for-ios"],
      ["Apple HIG: Designing for iPadOS", "https://developer.apple.com/design/human-interface-guidelines/designing-for-ipados"],
      ["Apple HIG: Accessibility", "https://developer.apple.com/design/human-interface-guidelines/accessibility"],
    ],
  },
  macos: {
    name: "macOS",
    links: [["Apple HIG: Designing for macOS", "https://developer.apple.com/design/human-interface-guidelines/designing-for-macos"]],
  },
  visionos: {
    name: "visionOS (Apple Vision Pro)",
    links: [
      ["Apple HIG: Designing for visionOS", "https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos"],
      ["Apple HIG: Spatial layout", "https://developer.apple.com/design/human-interface-guidelines/spatial-layout"],
      ["Apple HIG: Eyes", "https://developer.apple.com/design/human-interface-guidelines/eyes"],
    ],
  },
  watchos: {
    name: "watchOS",
    links: [["Apple HIG: Designing for watchOS", "https://developer.apple.com/design/human-interface-guidelines/designing-for-watchos"]],
  },
  tvos: {
    name: "tvOS",
    links: [["Apple HIG: Designing for tvOS", "https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos"]],
  },
  carplay: {
    name: "CarPlay",
    links: [["Apple HIG: CarPlay", "https://developer.apple.com/design/human-interface-guidelines/carplay"]],
  },
  android: {
    name: "Android",
    links: [
      ["Material Design 3", "https://m3.material.io"],
      ["Android: Mobile design", "https://developer.android.com/design/ui/mobile"],
      ["Android: Large screens", "https://developer.android.com/design/ui/large-screens"],
      ["Android: Accessibility", "https://developer.android.com/guide/topics/ui/accessibility"],
    ],
  },
  wearos: {
    name: "Wear OS",
    links: [["Android: Design for Wear OS", "https://developer.android.com/design/ui/wear"]],
  },
  androidtv: {
    name: "Android TV and Google TV",
    links: [["Android: Design for TV", "https://developer.android.com/design/ui/tv"]],
  },
  androidcars: {
    name: "Android for Cars",
    links: [["Android: Design for cars", "https://developer.android.com/design/ui/cars"]],
  },
  androidxr: {
    name: "Android XR",
    links: [
      ["Android: Design for XR", "https://developer.android.com/design/ui/xr"],
      ["Android: Design for AI glasses", "https://developer.android.com/design/ui/ai-glasses"],
    ],
  },
  metahorizon: {
    name: "Meta Horizon OS (Quest)",
    links: [
      ["Meta Horizon OS design", "https://developers.meta.com/horizon/design/"],
      ["Meta Horizon design index (llms.txt)", "https://developers.meta.com/horizon/llmstxt/design/llms.txt"],
    ],
  },
  windows: {
    name: "Windows",
    links: [
      ["Windows app design", "https://learn.microsoft.com/en-us/windows/apps/design/"],
      ["Fluent 2", "https://fluent2.microsoft.design"],
    ],
  },
  flutter: {
    name: "Flutter",
    links: [["Flutter accessibility", "https://docs.flutter.dev/ui/accessibility-and-internationalization/accessibility"]],
  },
  reactnative: {
    name: "React Native",
    links: [["React Native accessibility", "https://reactnative.dev/docs/accessibility"]],
  },
};

// Never part of a project's own source.
const ALWAYS_SKIP = new Set(["node_modules", "bower_components", "Pods", "Carthage", "DerivedData", "storybook-static", "__pycache__"]);
// Build output or packages, but also good names for a feature. Skipped next to a project file or when git ignores them.
const BUILD_OUTPUT = new Set(["dist", "build", "out", "coverage", "vendor", "obj", "bin", "target"]);
// Written by the Unity editor.
const UNITY_OUTPUT = new Set(["Library", "Temp", "Obj", "Logs"]);
const PROJECT_FILE = /^(?:package\.json|deno\.jsonc?|bower\.json|composer\.json|pubspec\.yaml|build\.gradle(?:\.kts)?|settings\.gradle(?:\.kts)?|pom\.xml|Package\.swift|Podfile|Cargo\.toml|go\.mod|Gemfile|pyproject\.toml|angular\.json|.+\.(?:csproj|vcxproj|sln|xcodeproj|xcworkspace))$/;

/** A path as it is printed: with forward slashes on every system. */
export const shownPath = (p, path = nodePath) => p.split(path.sep).join("/");

/** Paths relative to the root, as they are printed. */
export function projectNames(root, files, path = nodePath) {
  const folder = root.endsWith(path.sep) ? root : root + path.sep;
  return files.map((f) => shownPath(f.startsWith(folder) ? f.slice(folder.length) : path.relative(root, f), path));
}

/**
 * All files of a project except dependencies and build output:
 * { files, sources, capped, unreadable }. `sources` are the files for which isSource is
 * true. Only these count against maxSources; when there are more, `capped` is true and
 * the walk ends. `unreadable` lists folders that could not be opened.
 */
export function listFiles(root, { isSource = () => false, maxSources = Infinity } = {}) {
  const out = { files: [], sources: [], capped: false, unreadable: [] };
  let folders = [{ path: root, top: true }];
  const doubtful = []; // named like build output, but not next to a project file
  while (folders.length) {
    const { path, top } = folders.pop();
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      out.unreadable.push(path);
      entries = [];
    }
    const isProject = entries.some((e) => PROJECT_FILE.test(e.name)) || (top && !isInsideProject(path));
    const isUnity = entries.some((e) => e.name === "ProjectSettings");
    for (const e of entries) {
      const p = join(path, e.name);
      if (e.isDirectory()) {
        if ((e.name.startsWith(".") && e.name !== ".github") || ALWAYS_SKIP.has(e.name) || (isUnity && UNITY_OUTPUT.has(e.name))) continue;
        if (!BUILD_OUTPUT.has(e.name)) folders.push({ path: p });
        else if (!isProject) doubtful.push(p);
      } else if (e.isFile()) {
        if (isSource(e.name)) {
          if (out.sources.length >= maxSources) {
            out.capped = true;
            return out;
          }
          out.sources.push(p);
        }
        out.files.push(p);
      }
    }
    if (!folders.length && doubtful.length) {
      const ignored = ignoredByGit(root, doubtful);
      folders = doubtful.filter((p) => !ignored.has(p)).map((p) => ({ path: p }));
      doubtful.length = 0;
    }
  }
  return out;
}

/** Does a folder above this one hold a project file? Then this folder is a part of it. */
function isInsideProject(folder) {
  for (let dir = dirname(folder), last = folder; dir !== last; last = dir, dir = dirname(dir)) {
    try {
      if (readdirSync(dir).some((name) => name === ".git" || PROJECT_FILE.test(name))) return true;
    } catch {
      return false;
    }
  }
  return false;
}

/** Which of these folders does git ignore? None when git is missing or the project does not use it. */
function ignoredByGit(root, folders) {
  const answer = ignoredIn(root, folders);
  if (answer) return answer;
  if (!askGit(root, ["."])) return new Set(); // no git, or no repository
  // git gives up at a folder in a submodule: ask each repository for its own folders, all at once.
  const byRepository = new Map();
  const known = new Map();
  for (const folder of folders) {
    const repository = repositoryOf(dirname(folder), root, known);
    if (!byRepository.has(repository)) byRepository.set(repository, []);
    byRepository.get(repository).push(folder);
  }
  return new Set([...byRepository].flatMap(([repository, own]) => [...(ignoredIn(repository, own) ?? [])]));
}

/** The folders that git ignores, asked in one of their parents; null when git has no answer. */
function ignoredIn(cwd, folders) {
  const names = projectNames(cwd, folders);
  const ignored = askGit(cwd, [".", ...names]);
  // An outer repository can ignore the whole project, for example in a folder for work
  // copies. Its answers say nothing about the project then.
  if (ignored?.has(".")) return new Set();
  return ignored && new Set(folders.filter((_, i) => ignored.has(names[i])));
}

/** The nearest folder with a .git entry around `folder`, up to the root of the scan. */
function repositoryOf(folder, root, known) {
  const up = dirname(folder);
  if (folder === root || up === folder) return root;
  if (!known.has(folder)) known.set(folder, existsSync(join(folder, ".git")) ? folder : repositoryOf(up, root, known));
  return known.get(folder);
}

/** The folders that git ignores, of the ones given as names relative to `cwd`; null when git has no answer. */
function askGit(cwd, names) {
  // fsmonitor and hooks could run commands from the configuration of the project that is scanned.
  const options = ["-c", "core.fsmonitor=false", "-c", "core.hooksPath=/dev/null"];
  const input = names.map((name) => `${name}/\0`).join("");
  const r = spawnSync("git", [...options, "check-ignore", "-z", "--stdin"], { cwd, input, encoding: "utf8", timeout: 10_000, maxBuffer: 1e8 });
  if (r.status !== 0 && r.status !== 1) return null;
  return new Set(r.stdout.split("\0").filter(Boolean).map((name) => name.replace(/\/$/, "")));
}

function readSafe(path, max = 2_000_000) {
  try {
    if (statSync(path).size > max) return "";
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

/**
 * Detect target platforms from project files. Returns a sorted list of keys of
 * GUIDELINES with the evidence that triggered each.
 */
export function detectPlatforms(root, files = listFiles(root).files) {
  const found = new Map();
  const add = (key, why) => {
    if (!found.has(key)) found.set(key, new Set());
    found.get(key).add(why);
  };
  const names = projectNames(root, files);
  const filesNamed = (test) => files.filter((_, i) => test.test(names[i]));

  const pkgPath = join(root, "package.json");
  if (existsSync(pkgPath)) {
    let pkg = {};
    try {
      pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    } catch {
      // ignore broken package.json
    }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
    if (deps["react-native"] || deps.expo) {
      add("reactnative", "react-native or expo in package.json");
      add("ios", "React Native targets iOS");
      add("android", "React Native targets Android");
    }
    if (["react-dom", "next", "vue", "nuxt", "svelte", "@sveltejs/kit", "@angular/core", "solid-js", "astro", "preact", "vite"].some((d) => deps[d])) {
      add("web", "web framework in package.json");
    }
    if (deps.electron || deps["@tauri-apps/api"]) add("web", "desktop web shell (Electron or Tauri)");
  }
  if (names.some((n) => /\.(html|jsx|tsx|vue|svelte|astro)$/.test(n))) add("web", "web UI files");

  if (names.some((n) => /(?:^|\/)pubspec\.yaml$/.test(n))) {
    add("flutter", "pubspec.yaml");
    add("ios", "Flutter targets iOS");
    add("android", "Flutter targets Android");
  }

  // Apple platforms
  const swiftFiles = filesNamed(/\.swift$/);
  const pbx = filesNamed(/(?:^|\/)project\.pbxproj$/);
  const appleText = [...pbx, ...filesNamed(/(?:^|\/)Package\.swift$/)].map((f) => readSafe(f)).join("\n");
  const swiftSample = swiftFiles.slice(0, 400).map((f) => readSafe(f, 400_000)).join("\n");
  if (swiftFiles.length || pbx.length) {
    if (/xros|visionOS|XROS_DEPLOYMENT_TARGET/.test(appleText) || /ImmersiveSpace|RealityView|\.windowStyle\(\.volumetric\)/.test(swiftSample)) {
      add("visionos", "visionOS target or ImmersiveSpace/RealityView");
    }
    if (/watchos|WATCHOS_DEPLOYMENT_TARGET|\.watchOS\(/.test(appleText) || /WKApplication|WatchKit/.test(swiftSample)) add("watchos", "watchOS target");
    if (/appletvos|TVOS_DEPLOYMENT_TARGET|\.tvOS\(/.test(appleText)) add("tvos", "tvOS target");
    if (/MACOSX_DEPLOYMENT_TARGET|\.macOS\(/.test(appleText) || /import AppKit|NSViewRepresentable/.test(swiftSample)) add("macos", "macOS target");
    if (/IPHONEOS_DEPLOYMENT_TARGET|\.iOS\(/.test(appleText) || /import UIKit|UIViewRepresentable/.test(swiftSample)) add("ios", "iOS target");
    if (/CarPlay|CPTemplate/.test(swiftSample)) add("carplay", "CarPlay framework");
    if (!found.has("ios") && !found.has("macos") && !found.has("visionos") && !found.has("watchos") && !found.has("tvos")) {
      add("ios", "Swift sources (platform not determined)");
    }
  }

  // Android
  const gradle = filesNamed(/(?:^|\/)(?:build\.gradle(?:\.kts)?|libs\.versions\.toml)$/).map((f) => readSafe(f)).join("\n");
  const manifest = filesNamed(/(?:^|\/)AndroidManifest\.xml$/).map((f) => readSafe(f)).join("\n");
  if (gradle || manifest) {
    if (/androidx\.xr|android\.software\.xr|com\.android\.extensions\.xr/.test(gradle + manifest)) add("androidxr", "androidx.xr dependency or XR feature");
    if (/androidx\.wear|android\.hardware\.type\.watch/.test(gradle + manifest)) add("wearos", "Wear OS dependency or watch feature");
    if (/androidx\.tv|android\.software\.leanback/.test(gradle + manifest)) add("androidtv", "TV dependency or leanback feature");
    if (/androidx\.car\.app|android\.hardware\.type\.automotive/.test(gradle + manifest)) add("androidcars", "car app library or automotive feature");
    if (/com\.android\.application|com\.android\.library|android\s*\{/.test(gradle) || manifest) add("android", "Android Gradle project");
  }

  // Meta Quest / Unity / Windows
  if (names.some((n) => /(?:^|\/)ProjectSettings\/ProjectVersion\.txt$/.test(n))) {
    const unityManifest = readSafe(join(root, "Packages", "manifest.json"));
    if (/com\.meta\.xr|com\.oculus/.test(unityManifest)) add("metahorizon", "Meta XR SDK in Unity packages");
  }
  if (/com\.meta\.spatial|horizonos|com\.oculus/.test(gradle + manifest)) add("metahorizon", "Meta spatial SDK or Horizon OS feature");
  const windows = filesNamed(/\.(?:csproj|vcxproj)$/).map((f) => readSafe(f)).join("\n");
  if (/WindowsAppSDK|Microsoft\.UI\.Xaml|UseWinUI|UseWPF/.test(windows)) {
    add("windows", "WinUI or WPF project");
  }

  return [...found.entries()]
    .map(([key, why]) => ({ key, name: GUIDELINES[key].name, evidence: [...why], guidelines: GUIDELINES[key].links }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
