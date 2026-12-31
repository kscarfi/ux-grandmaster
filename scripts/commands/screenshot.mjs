// uxg screenshot: render a page at several viewport sizes so the agent can look at it.

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { QUIET_TIMEOUT_MS, launchChromium, openPage, toUrl } from "../lib/runtime.mjs";

/** Default viewport widths: the reflow width of WCAG 1.4.10, phone, tablet, laptop. */
export const DEFAULT_WIDTHS = [320, 360, 768, 1280];
const DEFAULT_HEIGHT = 900;
/** A page that waits for a style sheet draws nothing, and has had its time already. */
const UNDRAWN_TIMEOUT_MS = 5_000;

export const help = `Usage:
  uxg screenshot <url-or-html-file> [options]

Renders the page in Chromium and saves one PNG per width, so the result can
be looked at before anyone calls it done.

Options:
  --widths <list>       Comma-separated viewport widths. Default: ${DEFAULT_WIDTHS.join(",")}.
  --height <px>         Viewport height. Default: ${DEFAULT_HEIGHT}.
  --theme <light|dark>  Emulated color scheme. Default: light.
  --full-page           Capture the whole page, not just the viewport.
  --wait <ms>           Extra wait after load, for animations or data. Default: 300.
  --out <dir>           Output folder. Default: .ux-grandmaster/screenshots
  --name <prefix>       File name prefix. Default: screen.
  --allow-error-page    Capture the page even when it answers with an HTTP error, such as a 404 page you designed.
  --use-project-playwright
                        Use the Playwright installed in the current project.
                        This runs the project's code, so use it only in a project you trust.
  --json                Print JSON.

A page that answers with an HTTP error is not captured. A redirect, for example
to a login page, is named in the result. A page that is still loading data after
${QUIET_TIMEOUT_MS / 1000} seconds is captured as it is then, and the result says so. It is not
captured when part of it is missing or it was not drawn by then.

Motion is reduced during capture. Needs \`uxg setup\` once.

Exit codes: 0 done, 2 usage error or the page could not be captured.`;

export async function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      widths: { type: "string", default: DEFAULT_WIDTHS.join(",") },
      height: { type: "string", default: String(DEFAULT_HEIGHT) },
      theme: { type: "string", default: "light" },
      "full-page": { type: "boolean", default: false },
      wait: { type: "string", default: "300" },
      out: { type: "string", default: ".ux-grandmaster/screenshots" },
      name: { type: "string", default: "screen" },
      "allow-error-page": { type: "boolean", default: false },
      "use-project-playwright": { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };
  if (positionals.length !== 1) throw usage("Give one URL or HTML file.");
  if (!["light", "dark"].includes(values.theme)) throw usage("--theme must be light or dark.");
  const widths = values.widths.split(",").map((w) => Number.parseInt(w, 10));
  if (widths.some((w) => !Number.isInteger(w) || w < 200 || w > 3840)) throw usage("--widths must be whole numbers from 200 to 3840.");
  if (!values.name || /[\\/]|\.\./.test(values.name)) throw usage('--name must be a plain file name prefix, without "/", "\\" or "..". Use --out for the folder.');
  const height = Number.parseInt(values.height, 10);
  const wait = Number.parseInt(values.wait, 10);

  const url = toUrl(positionals[0]);
  const out = resolve(values.out);

  const browser = await launchChromium({ useProject: values["use-project-playwright"], target: positionals[0] });
  const shoot = async (width) => {
    const context = await browser.newContext({
      viewport: { width, height },
      colorScheme: values.theme,
      reducedMotion: "reduce",
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(`${width}px: ${m.text()}`));
    page.on("pageerror", (e) => errors.push(`${width}px: ${e.message}`));
    const { look } = await openPage(page, url, { allowErrorPage: values["allow-error-page"] });
    const { opened, result } = await look(
      async ({ quiet, finalUrl }) => ({
        overflow: await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        png: await page.screenshot({ fullPage: values["full-page"], timeout: quiet ? 30_000 : UNDRAWN_TIMEOUT_MS }).catch((err) => {
          if (quiet || err.name !== "TimeoutError") throw err;
          throw new Error(`${finalUrl} was not drawn after ${QUIET_TIMEOUT_MS / 1000} seconds. A style sheet it needs may not answer.`);
        }),
      }),
      wait,
    );
    const file = join(out, `${values.name}-${width}-${values.theme}.png`);
    mkdirSync(out, { recursive: true });
    writeFileSync(file, result.png);
    await context.close();
    const shot = { width, theme: values.theme, file, horizontalOverflowPx: Math.max(0, result.overflow), finalUrl: opened.finalUrl, status: opened.status };
    return { shot, notes: opened.notes, errors };
  };
  let taken;
  try {
    // All widths at the same time, so a page that never goes quiet costs its time limit once.
    taken = await Promise.all(widths.map(shoot));
  } finally {
    await browser.close();
  }
  const shots = taken.map((t) => t.shot);
  const notes = new Set(taken.flatMap((t) => t.notes));
  const consoleErrors = taken.flatMap((t) => t.errors);

  if (values.json) return { output: JSON.stringify({ url, notes: [...notes], shots, consoleErrors }, null, 2), code: 0 };
  const lines = [
    ...shots.map(
      (s) => `${s.file}${s.horizontalOverflowPx ? `  (scrolls sideways by ${s.horizontalOverflowPx}px)` : ""}`,
    ),
    ...(notes.size ? ["", ...[...notes].map((n) => `Note: ${n}`)] : []),
    ...(consoleErrors.length ? ["", "Console errors:", ...consoleErrors.map((e) => `- ${e}`)] : []),
    "",
    "Open each image and look at it before reporting the screen as done.",
  ];
  return { output: lines.join("\n"), code: 0 };
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
