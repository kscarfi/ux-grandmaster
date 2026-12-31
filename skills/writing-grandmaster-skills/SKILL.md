---
name: writing-grandmaster-skills
description: Adds or improves a UX Grandmaster skill with an eval-first loop. Use to change how UX Grandmaster behaves, fix a skill that fired wrongly or gave bad advice, or contribute a skill.
license: MIT
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Writing UX Grandmaster skills

A skill earns its place by changing what an agent does. Prove the change with an eval before and after.

## Loop

1. **Find the gap.** A prompt where agents do the wrong thing today. Write down the prompt and what a senior designer would do instead.
2. **Write the eval first.** In `evals/<case>/`: `prompt.md` with the realistic request, and `graders/` with one grader per expected behavior (regex or file checks where a pattern can decide it, short PASS and FAIL rubrics that hold their source material otherwise). A pattern needs at least three passing and three failing samples in `evals/<case>/samples.md`, and a work case needs an `own-skill` grader that names its specialist skill, never the router. Add fixtures under `evals/fixtures/`; write them from scratch.
3. **Run the baseline.** `claude plugin eval . --case <case> --scaffold --allow-tools Write Edit Bash`. The case should fail or score low without the change. If it already passes, the skill is not needed.
4. **Write the smallest skill that fixes it.** Only what the agent would not do on its own: the process, the gates, the checks.
5. **Run again**, with and without the plugin, on at least two models. Keep the change only if it improves the score and does not break other cases, including the trigger-silence cases. `node scripts/run-evals.mjs --compare <ref>` compares two versions case by case.
6. **Test the trigger.** A description is right when the skill loads for requests it covers and stays quiet for near misses. Add both kinds to the trigger set (`evals/trigger-*`; 36 requests, a third of them near misses such as a type fix in a UI file), run it three times, and compare the rate before and after the change.
7. **Record** the results in `evals/RESULTS.md`, unedited, and any AI mistakes in `docs/build-log.md`.

## Skill rules

- Folder and `name` match, lowercase with hyphens, gerund form: `critiquing-designs`.
- `description`: third person, what it does and when to use it, with the words users actually say. The trigger comes first and starts with a verb. Up to 320 characters for a skill and 700 for the router, 11,000 for the whole list: agents cut or drop long lists, and every session pays for them. When you shorten one, test the words you remove: people ask with them. No spaced hyphens.
- Frontmatter uses only portable fields: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`.
- `SKILL.md` under 500 lines; detail in `references/`, one level deep.
- Platform-neutral text: say what a tool does ("a tool that starts subagents") instead of naming one agent's tool. Platform notes go in `skills/using-ux-grandmaster/references/<platform>.md`.
- A skill that runs the helper scripts carries the "Running uxg" path note and a `compatibility` line. A skill that starts a subagent passes it the full command, because subagents do not see the skill.
- Every skill says what to do when subagents, scripts or tools are missing.
- Original text only. Paraphrase principles and name the source.
- No numbers that were not computed or cited.
- Plain copy: short sentences, no em dashes, no hype words.
