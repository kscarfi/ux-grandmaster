// Optional runtime packages (Playwright, axe-core) for the screenshot and axe scripts.
// The core scripts need nothing. These two need a browser, so they are installed
// once, on request, into ~/.ux-grandmaster/runtime with `uxg setup`.
//
// Loading Playwright runs its code on this machine. The project under review may
// be untrusted, so a copy inside it is used only with --use-project-playwright.

import { createRequire } from "node:module";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homeDir } from "./library.mjs";

/** Versions installed by `uxg setup`. Pinned so every machine gets the same checks. Same as scripts/runtime/package.json. */
export const RUNTIME_PACKAGES = {
  playwright: "1.65.0",
  "axe-core": "4.14.0",
};

const NAVIGATION_TIMEOUT_MS = 30000;
/** How long a page may keep loading data. Pages that poll never go quiet. */
export const QUIET_TIMEOUT_MS = 30000;
const ANSWER_TIMEOUT_MS = 5000;

/** What marks the top folder of a project that is not a git repository. */
const PROJECT_FILES = ["package.json", "package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb"];

export function runtimeDir() {
  return join(homeDir(), "runtime");
}

/**
 * Find an installed package: the UX Grandmaster runtime folder first, then the
 * folders in NODE_PATH. Copies that belong to the reviewed project are left out
 * and listed in `refused`, unless `useProject` puts them first.
 */
export function findRuntime(name, { useProject = false, target } = {}) {
  const reviewed = [process.cwd(), ...targetFolder(target)].map(real);
  const project = folders(process.cwd()).map((d) => [join(d, "node_modules"), "the current project"]);
  // A relative entry points into whatever folder the command runs in.
  const shared = (process.env.NODE_PATH ?? "").split(delimiter).filter(isAbsolute).map((d) => [d, "NODE_PATH"]);
  const refused = [];
  const places = [...(useProject ? project : []), [join(runtimeDir(), "node_modules"), null], ...shared, ...(useProject ? [] : project)];
  for (const [modules, from] of places) {
    const dir = join(modules, name);
    const version = versionOf(dir);
    if (!version) continue;
    if (from === null || useProject || (from === "NODE_PATH" && !belongsTo(reviewed, dir))) return { found: { name, version, dir, from }, refused };
    if (!refused.includes(dir)) refused.push(dir);
  }
  return { found: null, refused };
}

/** Load Playwright and start Chromium. */
export async function launchChromium(options) {
  const { found, refused } = findRuntime("playwright", options);
  if (!found) throw missing("playwright", refused);
  // Playwright's WebSocket library looks for these two optional add-ons in NODE_PATH
  // too, where the project could supply them.
  process.env.WS_NO_BUFFER_UTIL = process.env.WS_NO_UTF_8_VALIDATE = "1";
  const { chromium } = createRequire(join(found.dir, "package.json"))(found.dir);
  try {
    return await chromium.launch();
  } catch (err) {
    if (!/Executable doesn't exist/.test(err.message)) throw err;
    const e = new Error(
      `Playwright ${found.version} in ${found.dir} has no Chromium. ` +
        (found.from === "the current project"
          ? "Install it there, or leave out --use-project-playwright and run `uxg setup` once."
          : "Run `uxg setup` once."),
    );
    e.name = "MissingBrowser";
    throw e;
  }
}

/** The source of axe-core, to run inside the page. */
export function axeSource(options) {
  const { found, refused } = findRuntime("axe-core", options);
  if (!found) throw missing("axe-core", refused);
  return readFileSync(join(found.dir, "axe.min.js"), "utf8");
}

function missing(name, refused) {
  const e = new Error(
    [
      `${name} is not installed. There are two ways to get it:`,
      `- Run \`uxg setup\` once. It installs Playwright and axe-core into ${runtimeDir()} (about 200 MB with the Chromium browser).`,
      `- If your project has Playwright and axe-core, pass --use-project-playwright. It runs the project's code, so use it only in a project you trust.`,
      ...refused.map((dir) => `Found but not used, because it belongs to the project: ${dir}`),
    ].join("\n"),
  );
  e.name = "MissingRuntime";
  return e;
}

/**
 * Go to an address. The page may still be loading then, and a script can go on to
 * another page at any time: look() waits, and says which page it looked at.
 */
export async function openPage(page, url, { allowErrorPage = false } = {}) {
  // The last answer to the main frame, and the one that the document in it came from.
  // An answer such as a 204 or a download leaves the document as it is.
  let answer = null;
  let shown = null;
  let moves = 0;
  page.on("response", (r) => {
    if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) answer = r;
  });
  page.on("framenavigated", (frame) => {
    if (frame !== page.mainFrame()) return;
    moves++;
    if (answer && address(answer.url()) === address(frame.url())) shown = answer;
  });
  // Not "load": a page that opens an app link or starts a download never fires it.
  await page.goto(url, { waitUntil: "commit", timeout: NAVIGATION_TIMEOUT_MS });

  let left = QUIET_TIMEOUT_MS;
  const goesQuiet = async () => {
    const start = Date.now();
    try {
      // 0 would mean no limit.
      await page.waitForLoadState("networkidle", { timeout: Math.max(1, left) });
      return true;
    } catch (err) {
      if (err.name !== "TimeoutError") throw err;
      return false;
    } finally {
      left -= Date.now() - start;
    }
  };

  /**
   * Wait until the page is quiet, then `extraWait` ms more, and say which page it is
   * by then. Fails on an HTTP error, because a clean result for a 404 page says
   * nothing about the page that was asked for.
   */
  const settle = async (extraWait = 0) => {
    let quiet = await goesQuiet();
    if (extraWait > 0) {
      await page.waitForTimeout(extraWait);
      quiet = await goesQuiet();
    }
    const notes = [];
    if (!quiet) {
      // A page stuck in a script never answers, and evaluate() has no time limit of its own.
      const state = await Promise.race([page.evaluate(() => document.readyState), sleep(ANSWER_TIMEOUT_MS, null, { ref: false })]);
      if (!state) throw new Error(`${page.url()} does not respond. One of its scripts may never end.`);
      // The browser stops reading at a script that never arrives, so part of the page, or all of it, is missing.
      if (state === "loading") throw new Error(`${page.url()} was not there in full after ${QUIET_TIMEOUT_MS / 1000} seconds, because the server or a script it needs did not answer. The page was not checked.`);
      notes.push(`The page was still loading data after ${QUIET_TIMEOUT_MS / 1000} seconds. It was checked as it was then.`);
    }

    const finalUrl = page.url();
    if (finalUrl.startsWith("chrome-error:")) throw new Error(`${url} went on to an address that could not be loaded, so the page was not checked.`);
    const status = /^https?:/.test(finalUrl) && shown ? shown.status() : null;
    if (finalUrl !== new URL(url).href) {
      notes.push(`The page opened at ${finalUrl}, not at ${url}. If that is a login page, this result is about the login page.`);
    }
    if (status !== null && (status < 200 || status > 299)) {
      const said = `${finalUrl} answered ${status}${shown.statusText() ? ` ${shown.statusText()}` : ""}`;
      if (!allowErrorPage) throw new Error(`${said}, so the page was not checked. Pass --allow-error-page to check an error page on purpose.`);
      notes.push(`${said}. This result is about the error page.`);
    }
    return { finalUrl, status, quiet, notes };
  };

  /** Run `action` on the settled page. If the page went on to another one meanwhile, do it again there. */
  const look = async (action, extraWait) => {
    for (let again = 2; ; again--) {
      const opened = await settle(extraWait);
      const before = moves;
      try {
        const result = await action(opened);
        if (!again || moves === before) return { opened, result };
      } catch (err) {
        const leaving = /Execution context was destroyed|Not attached to an active page/.test(err.message);
        if (!again || (!leaving && moves === before)) throw err;
        // This error comes before url() gives the new address.
        if (moves === before) await page.waitForEvent("framenavigated", { predicate: (f) => f === page.mainFrame(), timeout: ANSWER_TIMEOUT_MS });
      }
    }
  };
  return { look, headers: () => shown?.headers() ?? {} };
}

/** An address as two events of one navigation both report it. */
function address(url) {
  const { protocol, host, pathname, search } = new URL(url);
  return `${protocol}//${host}${pathname}${search}`;
}

/** Turn a path or URL argument into a URL Playwright can open. */
export function toUrl(target) {
  if (/^https?:\/\//i.test(target) || target.startsWith("file://")) return target;
  if (!existsSync(target)) throw new Error(`No such file or URL: ${target}`);
  return pathToFileURL(target).href;
}

function versionOf(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version;
  } catch {
    return null;
  }
}

/** A reviewed folder's own files: everything in its project, and every node_modules that Node would search from there. */
function belongsTo(reviewed, dir) {
  return [dir, real(dir)].some((path) =>
    reviewed.some((folder) => {
      const root = projectRoot(folder);
      return (root && inside(root, path)) || folders(folder).some((d) => inside(join(d, "node_modules"), path));
    }),
  );
}

/** The repository, or else the nearest folder with a package.json or a lockfile, or else the folder itself. */
function projectRoot(folder) {
  const holds = (names) => folders(folder).find((d) => names.some((name) => existsSync(join(d, name))));
  const marked = holds([".git"]) ?? holds(PROJECT_FILES);
  if (marked) return marked;
  // Tools that the user installed for themselves are below these two.
  return folder === dirname(folder) || folder === real(homedir()) ? null : folder;
}

function targetFolder(target) {
  if (!target || /^https?:/i.test(target)) return [];
  return [dirname(target.startsWith("file:") ? fileURLToPath(target) : resolve(target))];
}

/** The folder and its parents, nearest first. */
function folders(dir) {
  const parent = dirname(dir);
  return parent === dir ? [dir] : [dir, ...folders(parent)];
}

function inside(folder, path) {
  const rel = relative(folder, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function real(path) {
  try {
    return realpathSync.native(path);
  } catch {
    return path;
  }
}
