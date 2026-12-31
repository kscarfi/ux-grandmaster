# Security policy

## Supported versions

Only the latest release gets security fixes.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through the repository's **Security** tab, using **Report a vulnerability**. Include:

- What the problem is and where it is (file, script, hook or skill)
- Steps to reproduce it
- What an attacker could do with it

You will get a first reply within 7 days. Once a fix is ready, it ships in a tagged release and the advisory is published with credit to you, unless you ask to stay anonymous.

## Scope

UX Grandmaster ships skills (Markdown), hook scripts and helper scripts that run on your machine. Problems we treat as security issues:

- A hook or script that runs commands it should not, or reads files outside the project or the plugin folder
- A skill that tells the agent to send your data to an outside service without asking you
- Code from a project under review that runs without you asking for it
- Secrets committed to the repository

## What the browser commands run and reach

- **Install.** `uxg setup` installs Playwright and axe-core from the npm registry with `npm ci --ignore-scripts`. The versions and checksums are fixed in `scripts/runtime/package-lock.json`. Then Playwright downloads Chromium from its own download hosts. An earlier install is replaced only after both steps worked.
- **Which Playwright.** `uxg axe` and `uxg screenshot` load Playwright from the UX Grandmaster runtime folder, then from the folders in `NODE_PATH`. They skip a copy that belongs to the project you review, because loading it would run that project's code. `--use-project-playwright` turns this off for one command: use it only in a project you trust. `uxg setup --check` names the copy in use.
- **What counts as the project.** The git repository around the current folder and around the file you check. Without a repository, the nearest folder that has a `package.json` or a lockfile, going up, or else the folder itself (but not your home folder or the top of the disk). Every `node_modules` in that folder and in the folders above it counts too. One gap remains: without a repository, a package next to the one you review is not recognized. Do not point `NODE_PATH` into a project you do not trust.
- **The page.** Both commands open the file or address you give them, and the page's own scripts run in Chromium. Playwright starts Chromium without Chromium's own sandbox by default, so open a page you do not trust only in a container or a virtual machine.
- **Figma.** `uxg figma` sends your token only to `api.figma.com`. `uxg figma export` downloads the images from the address that Figma's API returns, without the token.
