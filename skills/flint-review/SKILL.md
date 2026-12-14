---
name: flint-review
description: >
  Code review that is short and complete: one line per finding with location,
  problem and fix. Checks correctness, safety, behavior under real load, tests
  on risky code, speed, and whether every line is needed. Use for /flint-review,
  "review this", "review the diff", "review my PR", "is this over-engineered".
argument-hint: "[path | commit | branch | PR]"
---

# Flint review

Review the target (default: the uncommitted diff, else the last commit). Read the code it connects to, not only the diff: callers, the functions it calls, the tests that cover it. Use `git diff --stat` first, then read the changed ranges.

## What to check, in order

1. Correct: wrong logic, off-by-one, null or empty input, error paths, broken callers.
2. Safe: input validation at trust boundaries, auth, injection, secrets, data loss.
3. Holds under real use: concurrency, retries, large inputs, timeouts, partial failure.
4. Tested: risky logic without a test or self-check.
5. Fast enough: work in loops that belongs outside, N+1 queries, needless copies.
6. Needed: code, options, abstractions or dependencies nobody asked for; reinvented helpers that already exist in the codebase or stdlib.

## Format

One line per finding, sorted by file then line:

`path:L<line>: <severity>: <problem>. <fix>.`

Severity: `bug` (broken behavior), `risk` (works but fragile), `bloat` (code that need not exist), `nit` (style; author may ignore), `q` (a real question, not a hidden suggestion).

Last line: `totals: N bug, N risk, N bloat, N nit, N q`. No findings: `No issues.` plus one line on what you did not check.

## Rules

- Exact line numbers and symbol names in backticks. A concrete fix, never "consider refactoring".
- No "I noticed", "you might want to", "great work". No restating what the line does.
- Unsure? Use `q`, not a hedge.
- Give the why only when the fix does not make it obvious.
- Security findings and architectural disagreements get a full paragraph with the reasoning, then resume one-liners.
- Review only. Edit nothing unless the user asks for fixes.
