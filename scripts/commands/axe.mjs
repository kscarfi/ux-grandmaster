// uxg axe: run axe-core in Chromium against a page, for WCAG 2.2 A and AA rules.

import { parseArgs } from "node:util";
import { QUIET_TIMEOUT_MS, axeSource, launchChromium, openPage, toUrl } from "../lib/runtime.mjs";

/** axe-core tags for WCAG 2.0, 2.1 and 2.2, levels A and AA. */
export const DEFAULT_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const IMPACT_ORDER = ["critical", "serious", "moderate", "minor"];

export const help = `Usage:
  uxg axe <url-or-html-file> [options]

Runs axe-core against the rendered page and lists violations by impact,
with the elements and the WCAG criteria involved.

Options:
  --width <px>          Viewport width. Default: 1280. Run again at 360 for mobile.
  --theme <light|dark>  Emulated color scheme. Default: light.
  --tags <list>         axe rule tags. Default: ${DEFAULT_TAGS.join(",")}.
  --allow-error-page    Check the page even when it answers with an HTTP error, such as a 404 page you designed.
  --use-project-playwright
                        Use the Playwright and axe-core installed in the current project.
                        This runs the project's code, so use it only in a project you trust.
  --json                Print JSON.

A page that answers with an HTTP error is not checked. A redirect, for example
to a login page, is named in the result. A page that is still loading data after
${QUIET_TIMEOUT_MS / 1000} seconds is checked as it is then, and the result says so. It is not checked
when part of it is missing, because the server or a script did not answer.

axe finds roughly the issues a machine can find. Keyboard order, focus
visibility in context, meaningful labels and reading order still need a
manual check. Needs \`uxg setup\` once.

Exit codes: 0 no violations, 1 violations found, 2 usage error or the page could not be checked.`;

export async function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      width: { type: "string", default: "1280" },
      theme: { type: "string", default: "light" },
      tags: { type: "string", default: DEFAULT_TAGS.join(",") },
      "allow-error-page": { type: "boolean", default: false },
      "use-project-playwright": { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };
  if (positionals.length !== 1) throw usage("Give one URL or HTML file.");
  const width = Number.parseInt(values.width, 10);
  if (!Number.isInteger(width) || width < 200) throw usage("--width must be a whole number of at least 200.");
  if (!["light", "dark"].includes(values.theme)) throw usage("--theme must be light or dark.");

  const url = toUrl(positionals[0]);
  const tags = values.tags.split(",").map((t) => t.trim()).filter(Boolean);
  const runtime = { useProject: values["use-project-playwright"], target: positionals[0] };
  const source = axeSource(runtime);

  const browser = await launchChromium(runtime);
  let seen = null;
  try {
    const open = async (options) => {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        colorScheme: values.theme,
        reducedMotion: "reduce",
        ...options,
      });
      const page = await context.newPage();
      return { page, ...(await openPage(page, url, { allowErrorPage: values["allow-error-page"] })) };
    };
    let visit = await open();
    const forbidden = () => forbidsScripts(visit.headers()["content-security-policy"]);
    // evaluate() is not subject to the page's Content-Security-Policy, a script tag is.
    // With bypassCSP on every page, axe would test styles that the policy blocks for visitors.
    const runAxe = async () => {
      await visit.page.evaluate(source);
      return visit.page.evaluate(
        // eslint-disable-next-line no-undef
        (runTags) => axe.run(document, { runOnly: { type: "tag", values: runTags }, resultTypes: ["violations", "incomplete"] }),
        tags,
      );
    };
    // Ask before the wait, and again after it: a script can go on to such a page.
    if (!forbidden()) seen = await visit.look(() => (forbidden() ? null : runAxe()));
    if (!seen?.result) {
      visit = await open({ bypassCSP: true });
      seen = await visit.look(runAxe);
      seen.opened.notes.push("The page's Content-Security-Policy forbids all scripts, so it was checked with that policy switched off.");
    }
  } finally {
    await browser.close();
  }
  const { opened, result: results } = seen;

  const violations = results.violations
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      helpUrl: v.helpUrl,
      wcag: v.tags.filter((t) => /^wcag\d{3,4}$/.test(t)).map(formatCriterion),
      nodes: v.nodes.map((n) => ({ target: n.target.join(" "), summary: n.failureSummary })),
    }))
    .sort((a, b) => IMPACT_ORDER.indexOf(a.impact) - IMPACT_ORDER.indexOf(b.impact));
  const needsReview = results.incomplete.map((v) => ({ id: v.id, help: v.help, count: v.nodes.length }));
  const code = violations.length ? 1 : 0;

  if (values.json) {
    return {
      output: JSON.stringify(
        {
          url,
          finalUrl: opened.finalUrl,
          status: opened.status,
          width,
          theme: values.theme,
          axeVersion: results.testEngine.version,
          tags,
          notes: opened.notes,
          violations,
          needsReview,
        },
        null,
        2,
      ),
      code,
    };
  }
  const lines = [`axe-core ${results.testEngine.version} at ${width}px, ${values.theme} theme. Tags: ${tags.join(", ")}.`, ...opened.notes.map((n) => `Note: ${n}`), ""];
  if (!violations.length) {
    lines.push(
      opened.quiet
        ? "No violations found by axe."
        : `No violations found by axe in what had loaded after ${QUIET_TIMEOUT_MS / 1000} seconds, but the page was still loading data.`,
    );
  }
  for (const v of violations) {
    lines.push(`[${v.impact}] ${v.id}: ${v.help}${v.wcag.length ? ` (WCAG ${v.wcag.join(", ")})` : ""}`);
    for (const n of v.nodes.slice(0, 5)) lines.push(`  - ${n.target}`);
    if (v.nodes.length > 5) lines.push(`  - and ${v.nodes.length - 5} more`);
  }
  if (needsReview.length) {
    lines.push("", "Needs a manual check (axe could not decide):", ...needsReview.map((r) => `- ${r.id}: ${r.help} (${r.count})`));
  }
  lines.push("", "axe covers what a machine can test. Still check keyboard order, focus and reading order by hand.");
  return { output: lines.join("\n"), code };
}

/** A sandbox without allow-scripts also stops the timers axe needs, so axe would never finish. */
function forbidsScripts(policy = "") {
  return policy.split(/[;,]/).some((d) => /^\s*sandbox\b/i.test(d) && !/\ballow-scripts\b/i.test(d));
}

/** "wcag143" -> "1.4.3", "wcag1410" -> "1.4.10" */
function formatCriterion(tag) {
  const d = tag.replace("wcag", "");
  return `${d[0]}.${d[1]}.${d.slice(2)}`;
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
