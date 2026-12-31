// uxg setup: install the optional browser runtime for screenshot and axe.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { RUNTIME_PACKAGES, findRuntime, launchChromium, runtimeDir } from "../lib/runtime.mjs";

const VERSIONS = Object.entries(RUNTIME_PACKAGES).map(([k, v]) => `${k} ${v}`).join(" and ");

export const help = `Usage:
  uxg setup [--check]

Installs ${VERSIONS} into
${runtimeDir()}, then downloads the Chromium browser that Playwright uses.
Only \`uxg screenshot\` and \`uxg axe\` need this. Everything else works without it.

The packages come from the npm registry in the exact versions and with the
checksums of scripts/runtime/package-lock.json, and no install script runs.
With PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 the browser is not downloaded.
An earlier install is replaced only after everything new has arrived.

  --check   Report which copies will be used and start Chromium once. Installs nothing.
  --use-project-playwright
            With --check: report what \`uxg axe\` and \`uxg screenshot\` use with the
            same option. This runs the project's code.

Exit codes: 0 ready, 1 something is missing or failed, 2 usage error or no write access.`;

export async function run(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      check: { type: "boolean", default: false },
      "use-project-playwright": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };
  const useProject = values["use-project-playwright"];
  if (values.check) return check({ useProject });
  if (useProject) throw usage("--use-project-playwright goes with --check. It installs nothing.");

  const dir = runtimeDir();
  const modules = join(dir, "node_modules");
  // npm ci empties node_modules before it downloads, so an earlier install stays
  // where it is and the new one is made next to it.
  const earlier = existsSync(modules);
  let work = dir;
  try {
    mkdirSync(dir, { recursive: true });
    if (earlier) work = mkdtempSync(join(dir, "new-"));
    writePackageFiles(work);
  } catch (err) {
    return {
      output: `Cannot write to ${dir} (${err.code}). Set UX_GRANDMASTER_HOME to a folder you can write to and run uxg setup again. Until then, say that the page was not rendered and list the browser checks as not tested.`,
      code: 2,
    };
  }

  process.stderr.write(`Installing ${VERSIONS} into ${dir}\n`);
  const skipDownload = /^(1|true)$/i.test(process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD ?? "");
  try {
    let problem = installPackages(work);
    if (!problem && skipDownload) {
      process.stderr.write("Not downloading Chromium, because PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD is set\n");
    } else if (!problem) {
      process.stderr.write("Downloading Chromium for Playwright\n");
      problem = downloadChromium(work);
    }
    if (problem) return { output: earlier ? `${problem} The earlier install in ${dir} was not changed.` : problem, code: 1 };
    if (earlier) {
      swap(modules, work);
      writePackageFiles(dir);
      // Playwright writes down which folder a browser belongs to, and later deletes the
      // browsers of folders that are gone. This run downloads nothing, it adds the new folder.
      if (!skipDownload) downloadChromium(dir);
    }
  } finally {
    // Keep it when the swap failed halfway: then the earlier install is in there.
    if (work !== dir && existsSync(modules)) rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  }

  try {
    await startChromium();
  } catch (err) {
    const reason =
      skipDownload && err.name === "MissingBrowser"
        ? "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD is set, so its Chromium was not downloaded. Unset it and run uxg setup again."
        : err.message;
    return { output: `Playwright and axe-core are installed in ${dir}, but Chromium does not start. ${reason}`, code: 1 };
  }
  return { output: `Ready. Runtime installed in ${dir}.`, code: 0 };
}

function writePackageFiles(folder) {
  // Over whatever an earlier version left there: npm ci needs these two to agree.
  for (const file of ["package.json", "package-lock.json"]) {
    writeFileSync(join(folder, file), readFileSync(new URL(`../runtime/${file}`, import.meta.url)));
  }
}

/** Returns what went wrong, or null. */
function installPackages(folder) {
  const flags = ["ci", "--ignore-scripts", "--no-fund", "--no-audit"];
  // On Windows npm is a .cmd file, which Node starts only through a shell.
  const npm =
    process.platform === "win32"
      ? spawnSync(`npm ${flags.join(" ")}`, { cwd: folder, stdio: "inherit", shell: true })
      : spawnSync("npm", flags, { cwd: folder, stdio: "inherit" });
  if (npm.error?.code === "ENOENT") return "npm was not found. It comes with Node.js: https://nodejs.org";
  return npm.status === 0 ? null : "npm ci failed. See the messages above.";
}

/** Returns what went wrong, or null. */
function downloadChromium(folder) {
  const cli = join(folder, "node_modules", "playwright", "cli.js");
  const browser = spawnSync(process.execPath, [cli, "install", "chromium"], { cwd: folder, stdio: "inherit" });
  return browser.status === 0 ? null : "Chromium download failed. See the messages above.";
}

/** Put the node_modules of `work` in the place of `modules`, or leave `modules` as it was. */
function swap(modules, work) {
  const old = join(work, "earlier");
  let copied = false;
  try {
    try {
      renameSync(modules, old);
    } catch (err) {
      // An install that came with a container image is in another file system layer.
      if (err.code !== "EXDEV") throw err;
      cpSync(modules, old, { recursive: true, verbatimSymlinks: true });
      copied = true;
      rmSync(modules, { recursive: true, force: true, maxRetries: 5 });
    }
    renameSync(join(work, "node_modules"), modules);
  } catch (err) {
    if (copied) cpSync(old, modules, { recursive: true, verbatimSymlinks: true });
    else if (existsSync(old) && !existsSync(modules)) renameSync(old, modules);
    throw new Error(`Cannot replace ${modules} (${err.code}), so it was not changed. Close the programs that use it and run uxg setup again.`);
  }
}

/** Report the copies that axe and screenshot will load, by the same rules, and whether Chromium starts. */
async function check(options) {
  const lines = [];
  let missing = false;
  let starts = true;
  for (const [name, pinned] of Object.entries(RUNTIME_PACKAGES)) {
    const { found, refused } = findRuntime(name, options);
    if (found) {
      const from = found.from ? ` (${found.from})` : "";
      lines.push(`${name}: installed, ${found.version} from ${found.dir}${from}`);
      if (found.version !== pinned) lines.push(`  The pinned version is ${pinned}. \`uxg setup\` installs it.`);
    } else {
      missing = true;
      lines.push(`${name}: missing`);
      for (const dir of refused) lines.push(`  Not used: ${dir}. It belongs to the project; --use-project-playwright runs it anyway.`);
    }
  }
  if (findRuntime("playwright", options).found) {
    try {
      lines.push(`chromium: installed, ${await startChromium(options)}`);
    } catch (err) {
      starts = false;
      lines.push(`chromium: does not start. ${err.message}`);
    }
  } else {
    lines.push("chromium: missing");
  }
  if (missing) lines.push("", "Run `uxg setup` once to install what is missing.");
  return { output: lines.join("\n"), code: missing || !starts ? 1 : 0 };
}

async function startChromium(options) {
  const browser = await launchChromium(options);
  const version = browser.version();
  await browser.close();
  return version;
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
