---
name: flint-commit
description: >
  Write a short, exact commit message: Conventional Commits, why over what.
  Use for /flint-commit, "write a commit message", "commit this".
---

# Flint commit

Read `git diff --staged --stat`, then the staged hunks you need. Check `git log --oneline -10` and match the project's existing convention if it differs from the rules below.

## Subject

- `<type>(<scope>): <imperative summary>`, scope optional.
- Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `style`, `revert`.
- Imperative: "add", "fix", "remove". 50 characters when possible, 72 hard cap. No trailing period.

## Body

- Skip it when the subject says everything.
- Add it only for a non-obvious why, a breaking change, migration notes or linked issues.
- Wrap at 72. Bullets with `-`. Issue refs at the end: `Closes #42`.
- Never: "This commit", "I", "we", "now", restating the diff, emoji (unless the project uses them).
- AI attribution or co-author trailers: include exactly what the user's or harness's rules require, nothing more.

Show the message. Commit only if the user asked you to commit.
