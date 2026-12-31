# Contributing to UX Grandmaster

Thanks for helping. UX Grandmaster is a design methodology for AI agents, so a contribution is judged the way a design is: by evidence.

## Ground rules

1. **Evals come first.** A new skill, or a change to how a skill behaves, needs an eval case that fails without the change and passes with it. See `evals/`.
2. **Original text only.** Do not paste text from books, articles or other plugins. Paraphrase the principle in your own words and name the source.
3. **No made-up numbers.** Every number in a skill, a doc or an eval result must come from a script, a cited source or a real run.
4. **Keep skills short.** The agent is already capable. A skill holds only what it would not do on its own: the process, the gates and the checks. Each `SKILL.md` stays under 500 lines; detail goes in `references/`.
5. **Platform-neutral skill text.** Skills say what to do, not which agent's tool to call ("start the `design-critic` subagent", not a tool name). Platform differences live in `skills/using-ux-grandmaster/references/`. The one exception is the "Running `uxg`" note, which carries Claude Code's path variable next to the path that works everywhere.
6. **Plain copy.** Short sentences, no em dashes, no hype words.

## Workflow

1. Open an issue that describes the problem and the evidence for it.
2. Fork, branch, and write or update the eval case.
3. Make the change.
4. Run the checks:
   ```bash
   npm run setup:dev
   ```
   ```bash
   npm run check
   ```
   `setup:dev` installs the development tools into `dev/`, once. They stay out of the root `package.json`, because agents install the packages they find there with the plugin. `check` runs the script tests, the skill and agent rules, the platform file check, the submission checks and the secret scan, and lists at the end what it could not check on your machine. `npm run check:release` fails on anything skipped: it also needs `node scripts/uxg.mjs setup`, `claude` and `gitleaks`. Browser tests are skipped when the browser runtime is not ready; set `UXG_REQUIRE_BROWSER=1` to make that a failure.

   After a change to a `uxg scan` rule, run `node scripts/test/corpus/score.mjs --misses`. Add code that was judged wrongly to `scripts/test/scan.test.mjs`, or label it in `scripts/test/corpus/`.
5. If you changed a skill, an agent or the session note, commit the change and run its cases: `node scripts/run-evals.mjs --case <name>`. The script refuses uncommitted changes; `--allow-dirty` measures them and marks the result. Runs cost money on your Claude account; the script prints how much.
6. Open a pull request with the eval results before and after your change, unedited.

## Reporting a mistake the agent made

If UX Grandmaster led an agent to a wrong or harmful design decision, open an issue with the prompt, the output and what should have happened. These reports become eval cases.

## Code of conduct

This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).
