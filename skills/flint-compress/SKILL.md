---
name: flint-compress
description: >
  Shrink a memory or instruction file (CLAUDE.md, AGENTS.md, a todo or notes
  file) that is loaded into every session, so it costs fewer input tokens,
  without losing any rule. Keeps a backup. Use for /flint-compress <path>.
argument-hint: "<path to file>"
disable-model-invocation: true
---

# Flint compress

A memory file is read at the start of every session, so each word in it is paid again every time. Rewrite it shorter. Lose no rule.

1. Requires a file path. Refuse files that look like secrets (`.env`, `credentials`, keys, tokens) and files that are not natural-language instructions (code, JSON, YAML).
2. Copy the original to `<name>.original.md` in the system temp dir (not beside the file, so it is not loaded as a second memory file). Tell the user the backup's full path.
3. Rewrite in place:
   - Keep every rule, constraint, name, path, command, number, URL and code block verbatim.
   - Keep every not, never, no, only, except, must.
   - Cut filler, repetition, explanation of obvious rules, polite phrasing, and duplicate rules (keep the strictest).
   - Merge rules that say the same thing. Prefer short imperative bullets. Keep headings that group rules.
   - Never add a rule or change what a rule means.
4. Compare old and new: list each rule of the original and confirm it is in the new file. A missing rule goes back in.
5. Report: old and new size in words, and the backup path.
