#!/usr/bin/env bash
# Flint statusline badge: [FLINT] or [FLINT:LITE|ULTRA]. Claude Code pipes session JSON on stdin.
dir="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
id=$(sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([A-Za-z0-9_-]\{1,128\}\)".*/\1/p' | head -n1)
mode=$(head -n1 "$dir/flint/sessions/${id:-default}" 2>/dev/null | tr -d '[:space:]')
case "$mode" in
  full) printf '\033[38;5;108m[FLINT]\033[0m' ;;
  lite) printf '\033[38;5;108m[FLINT:LITE]\033[0m' ;;
  ultra) printf '\033[38;5;173m[FLINT:ULTRA]\033[0m' ;;
esac
