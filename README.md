<p align="center">
  <img src="assets/banner.svg" alt="Flint: read less, write less code, say less, lose nothing" width="100%">
</p>

<p align="center">
  <a href="LICENSE-MIT"><img src="https://img.shields.io/badge/license-MIT%20%2B%20Apache--2.0-5a544b?style=flat-square" alt="License: MIT and Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-5a544b?style=flat-square" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2018-5a544b?style=flat-square" alt="Node 18 or later">
  <img src="https://img.shields.io/badge/version-1.0.0-5a544b?style=flat-square" alt="Version 1.0.0">
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#levels">Levels</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="#faq">FAQ</a>
</p>

---

**Flint is a Claude Code plugin that makes the agent cheaper to run without making it worse.** It reads only what the task needs, writes the least code that fully solves it, answers in as few words as the facts allow, and stops when the work is done. Requested features, security, tests and exact code are never cut.

Flint merges two open-source projects into one ruleset with one switch: [Ponytail](https://github.com/dietrichgebert/ponytail), which keeps the code small, and [Caveman](https://github.com/JuliusBrussee/caveman), which keeps the replies short and the reading lean.

## Why

An agent session is billed on every token it reads and writes. Most of that is input: files opened in full, logs and test runs dumped into context, the same file read twice. Every one of those tokens is paid again on every later turn. Replies are the smaller share, and code nobody asked for costs twice: once to write, then again to review.

Ponytail and Caveman each attack part of this. Ponytail stops over-engineering. Caveman cuts filler from replies and adds agent skills for leaner reading. Installed together, they inject two rulesets that overlap and partly disagree. Flint keeps the best of both, settles the conflicts, adds a strict floor of things that are never cut, and ships as one plugin.

<p align="center">
  <img src="assets/compare.svg" alt="The same diagnosis from a typical agent in 96 words and from Flint in 30 words, with the fix, the file location and what was not verified" width="100%">
</p>
<p align="center"><sub>Illustrative example. Word counts are measured on the text shown. Flint has not been benchmarked yet.</sub></p>

## What it does

<p align="center">
  <img src="assets/anatomy.svg" alt="Four parts: read less, write less code, say less, stop. Below them, the floor that is never cut." width="100%">
</p>

| Part | What changes in the agent |
|---|---|
| **Read less** | Locates with Glob and Grep, then reads the relevant range instead of whole files. Bounds command output with quiet flags, `tail` and `git diff --stat`. Never re-reads unchanged files. Sends independent tool calls together. Hands broad searches to `flint-scout`, which returns `path:line` only. Saves repeated multi-step commands as scripts. Ranks hypotheses before editing an unknown bug. |
| **Write less code** | Walks a ladder before writing: does it need to exist, is it already in the codebase, the standard library, an installed dependency. No unrequested options, wrappers or abstractions. Bug fixes check every caller and fix the root cause once. New risky logic gets a small test or self-check, and it is run. |
| **Say less** | Answer first, no greeting or recap, one idea per sentence. Code, commands, paths and errors stay exact. Points to `path:line` instead of pasting. Ends with one line on what was skipped or not verified. |
| **Stop** | Stops when the acceptance check passes. No polish, renames or extra tests the task did not need. |

**The floor.** Requested features, authorization and security, validation at trust boundaries, data-loss protection, accessibility, tests for risky logic, every *not, never, no, only, except*, and numbers and units are never cut. Security warnings, irreversible actions, questions to you, and anything written to files, commits, PRs or docs get full, normal sentences.

## Install

Requires [Claude Code](https://claude.com/claude-code) with plugin support and Node.js 18 or later on your `PATH`.

```sh
claude plugin marketplace add Kxtsu/flint
claude plugin install flint@flint
```

Start a new session. Flint turns on by itself at the `full` level.

**If you use Ponytail or Caveman**, disable them. Flint replaces both, and running them together injects three overlapping rulesets.

```sh
claude plugin disable ponytail@ponytail
claude plugin disable caveman@caveman
```

<details>
<summary><b>Install from a local clone</b></summary>
<br>

```sh
git clone https://github.com/Kxtsu/flint.git
claude plugin marketplace add ./flint
claude plugin install flint@flint
```

</details>

<details>
<summary><b>Statusline badge</b></summary>
<br>

Shows `[FLINT]`, `[FLINT:LITE]` or `[FLINT:ULTRA]` for the current session. Copy the script out of the plugin folder first, because plugin updates replace that folder.

**Windows**: copy `statusline/flint-statusline.ps1` to `~/.claude/`, then add to `~/.claude/settings.json`:

```json
"statusLine": {
  "type": "command",
  "command": "powershell -ExecutionPolicy Bypass -File \"C:\\Users\\<you>\\.claude\\flint-statusline.ps1\""
}
```

**macOS and Linux**: copy `statusline/flint-statusline.sh` to `~/.claude/`, then:

```json
"statusLine": { "type": "command", "command": "bash ~/.claude/flint-statusline.sh" }
```

</details>

## Usage

Flint is on in every new session. Everything else is optional.

| Command | Effect |
|---|---|
| `/flint lite`, `/flint full`, `/flint ultra` | Switch the level for this session |
| `/flint off`, or say `stop flint` or `normal mode` | Turn Flint off for this session |
| `/flint` | Turn it back on at the current or default level |
| `/flint status` | Show the current level |
| `/flint default <lite\|full\|ultra\|off>` | Set the level for new sessions |
| `/flint-review [target]` | Code review, one line per finding: correctness, safety, load, tests, speed, and code that need not exist |
| `/flint-commit` | A short Conventional Commits message that explains why |
| `/flint-compress <file>` | Shrink a memory file such as `CLAUDE.md` without losing a rule, with a backup |

The `flint-scout` subagent is used by the agent on its own for broad code searches. You can also ask for it by name.

## Levels

One switch controls both the code and the voice.

| Level | Code | Replies |
|---|---|---|
| `lite` | Builds what was asked, and names the smaller option in one line so you can choose | Concise full sentences |
| `full` | Every rule above. **Default** | Terse, answer first |
| `ultra` | Also pushes back on any part of the request the need does not justify, before building | Fragments, each fact once |

The same answer at each level, for *"Why does `List` keep re-rendering?"*:

```text
lite   The items prop is a new array on every render, so List re-renders each
       time. Wrap it in useMemo in Page.

full   New items array each render, so List re-renders. Wrap it in useMemo in Page.

ultra  New items array per render. useMemo in Page.
```

Reading less, the floor, and the full-sentence cases apply at every level.

## How it works

<p align="center">
  <img src="assets/lifecycle.svg" alt="Three Claude Code events go through one hook, which injects the ruleset at the session's level, handles level switches, and gives subagents the same rules" width="100%">
</p>

Flint is a skill file plus one small Node script with no dependencies.

- **Session start.** `hooks/flint.js` picks the level (`default`, or the live level after compaction or resume), then adds the ruleset to the agent's context, keeping only the active level's row. It also adds a short codebase map of the project's exported functions and classes, so the agent reuses before it searches.
- **Your prompts.** `/flint …`, `stop flint` and `normal mode` are handled by the hook. Every other prompt passes through untouched.
- **Subagents.** Session context never reaches subagents in Claude Code, so the hook gives each one the same ruleset.
- **State.** The level is stored per session in `~/.claude/flint/sessions/<id>`, so parallel sessions don't overwrite each other. Files older than 14 days are pruned.
- **Fails open.** If the hook errors, times out or gets no input, your session starts normally. The codebase map has a 3-second budget and is dropped if it runs over.
- **Stays local.** Flint makes no network requests and sends nothing anywhere.

## Configuration

| Variable | Default | Effect |
|---|---|---|
| `FLINT_DEFAULT_MODE` | `full` | Level for new sessions. Overrides `/flint default` |
| `FLINT_MAP` | on | Set to `0` to skip the codebase map |
| `FLINT_MAP_CHARS` | `2000` | Size budget of the codebase map in characters |
| `CLAUDE_CONFIG_DIR` | `~/.claude` | Where Flint keeps its state |

## Project layout

```text
.claude-plugin/     plugin and marketplace manifests, hook registration
skills/flint/       the ruleset, the single source of truth
skills/flint-*/     review, commit and compress commands
agents/             flint-scout, the read-only code locator
hooks/flint.js      session, prompt and subagent hook
hooks/map.js        codebase map
statusline/         badge scripts for PowerShell and bash
tests/              hook tests
assets/             README images
```

## Development

```sh
node --test tests/
```

The tests drive `hooks/flint.js` the way Claude Code does, with hook JSON on stdin, against a temporary config folder. They cover level selection, switching, compaction, defaults, subagents, malformed input, path safety and the codebase map.

To change the rules, edit `skills/flint/SKILL.md`. The hook reads it on every session start, so there is nothing to rebuild.

## FAQ

**Does it make the agent worse?**
It is built not to. Every saving rule sits under a floor of things that are never cut, and when brevity and clarity conflict, clarity wins. If you see a drop in quality, open an issue with the prompt.

**How much does it save?**
It has not been benchmarked yet, so there is no number to quote. The upstream projects publish their own measurements, and most of Caveman's measured savings come from reading less, which is where Flint puts the most rules. The ruleset itself is about 1,400 words, added once per session.

**Can I keep Ponytail or Caveman installed?**
You can, but disable them. Their rules overlap with Flint's and would be injected alongside it.

**Does it work with Codex, Cursor or other agents?**
Not yet. Flint ships for Claude Code. The ruleset in `skills/flint/SKILL.md` is plain Markdown and can be used as an instruction file elsewhere, without the hooks.

## Credits

Flint is built on [Ponytail](https://github.com/dietrichgebert/ponytail) by Dietrich Gebert and [Caveman](https://github.com/JuliusBrussee/caveman) by Julius Brussee. [NOTICE](NOTICE) lists every file adapted from each project and what changed.

## License

Flint is released under the [MIT License](LICENSE-MIT). Portions adapted from Caveman are under the [Apache License 2.0](LICENSE-APACHE).

"Caveman" is a trademark of Julius Brussee. Flint is not affiliated with or endorsed by Caveman or Ponytail.
