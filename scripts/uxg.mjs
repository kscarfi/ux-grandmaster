#!/usr/bin/env node
// UX Grandmaster command-line helpers. Run `node scripts/uxg.mjs help` for the list.

const COMMANDS = {
  figma: "Read a Figma file through the REST API: outline, text, inventory, export",
  scan: "Find likely UX and accessibility problems in a codebase, and its platform guidelines",
  contrast: "WCAG 2.2 and APCA contrast for color pairs or a token file",
  library: "Index and search your own design library, with page citations",
  funnel: "Step conversion and drop-off from an event CSV, by segment",
  cohort: "Retention table by start week or month",
  "ab-test": "Read an A/B test (with sample ratio check) or plan its sample size",
  sources: "Log research sources and check dates, staleness and triangulation",
  decision: "Append a design decision with its evidence to design/decisions.md",
  screenshot: "Render a page at several widths to PNG (needs `uxg setup`)",
  axe: "Run axe-core WCAG 2.2 A and AA checks on a page (needs `uxg setup`)",
  setup: "Install the optional browser runtime for screenshot and axe",
};

const [, , name, ...rest] = process.argv;

// A reader that stops early (`uxg scan . | head`) is not an error of this command.
// Windows can report the closed pipe as EOF.
let lost = false;
for (const stream of [process.stdout, process.stderr]) {
  stream.on("error", (err) => {
    if (err.code === "EPIPE" || err.code === "EOF") return;
    lost = true;
    process.exitCode = 2;
    if (stream === process.stdout) console.error(`uxg: the output could not be written: ${err.message}`);
  });
}

// Never process.exit(): it drops what a full pipe has not taken yet, so output
// stops at 64 KiB. Set the exit code and let Node end when everything is written.
// The write error can come before main() ends or after it.
const exitCode = await main();
process.exitCode = lost ? 2 : exitCode;

async function main() {
  if (!name || name === "help" || isHelp(name)) {
    const width = Math.max(...Object.keys(COMMANDS).map((k) => k.length));
    console.log(
      [
        "Usage: uxg <command> [options]",
        "",
        "Commands:",
        ...Object.entries(COMMANDS).map(([k, v]) => `  ${k.padEnd(width)}  ${v}`),
        "",
        "Run `uxg <command> --help` for a command's options.",
      ].join("\n"),
    );
    return 0;
  }

  if (!Object.hasOwn(COMMANDS, name)) {
    console.error(`Unknown command "${name}". Run \`uxg help\` for the list.`);
    return 2;
  }

  try {
    const mod = await import(`./commands/${name}.mjs`);
    // Asking for help wins over every other argument, also after a subcommand.
    const { output, code } = rest.some(isHelp) ? { output: mod.help, code: 0 } : await mod.run(rest);
    if (output) console.log(output);
    return code;
  } catch (err) {
    const usage = err?.name === "UsageError" || err?.constructor?.name === "UsageError" || err?.code?.startsWith?.("ERR_PARSE_ARGS");
    console.error(`uxg ${name}: ${err.message}`);
    if (usage) console.error(`Run \`uxg ${name} --help\` for usage.`);
    return 2;
  }
}

function isHelp(arg) {
  return arg === "--help" || arg === "-h";
}
