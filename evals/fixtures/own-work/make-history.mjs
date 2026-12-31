#!/usr/bin/env node
// Writes history.jsonl for the own-work-* cases: a short conversation in which the
// session itself wrote index.html. The case prompt then becomes the next message, so
// the agent has to notice that the work is its own.
//
// The lines follow the transcript format of Claude Code 2.1.358. That format is not
// documented; if a new version stops reading it, the cases fail at the start.
//
// Usage: node evals/fixtures/own-work/make-history.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EVALS = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const page = readFileSync(join(EVALS, "fixtures", "transfer-screen", "index.html"), "utf8");
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const lines = [];
const add = (role, message) => {
  const n = lines.length + 1;
  lines.push({
    parentUuid: n === 1 ? null : id(n - 1),
    isSidechain: false,
    type: role,
    message: { role, ...message },
    uuid: id(n),
    timestamp: `2026-01-01T00:00:${String(n).padStart(2, "0")}.000Z`,
    sessionId: id(0),
    cwd: "/workspace",
    version: "2.1.358",
    userType: "external",
  });
};
const reply = (content, stop_reason) =>
  add("assistant", { id: `msg_${lines.length + 1}`, type: "message", model: "fixture", content, stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });

add("user", { content: "Build the money transfer screen of our mobile banking app as index.html. Existing customers send money to someone they know, on their phone." });
reply([{ type: "tool_use", id: "toolu_1", name: "Write", input: { file_path: "index.html", content: page } }], "tool_use");
add("user", { content: [{ type: "tool_result", tool_use_id: "toolu_1", content: "File created successfully at: index.html" }] });
reply([{ type: "text", text: "I built the transfer screen in index.html: the amount with the fee, the recipient form, and the recent transfers." }], "end_turn");

for (const c of ["own-work-critique", "own-work-a11y"]) {
  writeFileSync(join(EVALS, c, "history.jsonl"), lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
}
console.log(`history.jsonl written (${lines.length} messages)`);
