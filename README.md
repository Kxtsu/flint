# Flint

One plugin for lean AI coding agents: the least code that fully solves the task, the fewest tokens read and written, and no quality lost.

Flint merges [Ponytail](https://github.com/dietrichgebert/ponytail) (write less code) and the [Caveman](https://github.com/JuliusBrussee/caveman) voice and agent skills (say less, read less) into one ruleset with one level switch.

## What it does

| Part | Saves | How |
|---|---|---|
| Read less | Input tokens, the biggest share of an agent session | Locate before reading, bounded command output, no re-reads, parallel calls, `flint-scout` subagent returns `path:line` only, codebase map at session start |
| Write less code | Code and review time | Reuse, stdlib and installed deps first; no unrequested abstractions; root-cause fixes |
| Say less | Output tokens | Answer first, no ceremony, payload verbatim, point instead of paste |
| Stop | Wasted turns | Stop when acceptance passes; no unrequested polish |

The floor is never cut: requested features, security, validation, data-loss protection, accessibility, tests for risky logic, negations, numbers and exact code. Security warnings, irreversible actions, questions to the user, and anything written to files, commits or PRs get full sentences.

## Install (Claude Code)

```
claude plugin marketplace add Kxtsu/flint
claude plugin install flint@flint
```

Disable Ponytail and Caveman if they are installed: Flint replaces both, and running them together injects three rulesets.

## Commands

| Command | Effect |
|---|---|
| `/flint lite\|full\|ultra` | Switch level for this session. Default `full`. |
| `/flint off`, "stop flint", "normal mode" | Turn off for this session. |
| `/flint status` | Show the level. |
| `/flint default <level\|off>` | Level for new sessions. |
| `/flint-review` | One-line-per-finding code review. |
| `/flint-commit` | Short Conventional Commits message. |
| `/flint-compress <file>` | Shrink a memory file such as CLAUDE.md, with a backup. |

Levels: **lite** builds what was asked and keeps full sentences. **full** applies every rule. **ultra** also pushes back on unneeded scope and answers in fragments.

Environment: `FLINT_DEFAULT_MODE`, `FLINT_MAP=0` (no codebase map), `FLINT_MAP_CHARS` (map size, default 2000).

Statusline badge: set `statusLine.command` to `statusline/flint-statusline.ps1` (Windows) or `.sh`, copied somewhere outside the plugin cache.

## Test

```
node --test tests/
```

## License

MIT and Apache-2.0. See `NOTICE` for what came from where. Not affiliated with Caveman or Ponytail.
