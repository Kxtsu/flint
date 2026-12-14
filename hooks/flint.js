#!/usr/bin/env node
// Flint hooks for Claude Code. Usage: flint.js start|subagent|prompt, hook payload JSON on stdin.
//   start     SessionStart: pick the level, inject the ruleset and a codebase map.
//   subagent  SubagentStart: SessionStart context never reaches subagents, so inject the ruleset here too.
//   prompt    UserPromptSubmit: /flint lite|full|ultra|off|status|default <level>, "stop flint", "normal mode".
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const LEVELS = ['lite', 'full', 'ultra'];
const ROOT = path.join(__dirname, '..');
const stateDir = () => path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'flint');

function read(file) { try { return fs.readFileSync(file, 'utf8'); } catch (e) { return null; } }
function write(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }

// Level is kept per session so parallel sessions don't overwrite each other. An id that is not
// path-safe falls back to one shared slot instead of touching paths outside the state dir.
const sessionFile = (id) => path.join(stateDir(), 'sessions', /^[\w-]{1,128}$/.test(id || '') ? id : 'default');
const lastFile = () => path.join(stateDir(), 'last');

function defaultLevel() {
  const v = String(process.env.FLINT_DEFAULT_MODE || read(path.join(stateDir(), 'default')) || 'full').trim().toLowerCase();
  return v === 'off' || LEVELS.includes(v) ? v : 'full';
}
const getLevel = (id) => (read(sessionFile(id)) || '').trim() || null;
function setLevel(id, level) { write(sessionFile(id), level); write(lastFile(), level); }

function rules(level) {
  const body = (read(path.join(ROOT, 'skills', 'flint', 'SKILL.md')) || '').replace(/^---[\s\S]*?---\s*/, '');
  // Keep only this level's row of the Levels table; every other line applies at all levels.
  const kept = body.split(/\r?\n/).filter((line) => {
    const m = line.match(/^\|\s*\*\*(\w+)\*\*\s*\|/);
    return !m || !LEVELS.includes(m[1]) || m[1] === level;
  }).join('\n').trim();
  return `FLINT MODE ACTIVE — level: ${level}\n\n${kept || 'Flint rules file is missing: reinstall the flint plugin.'}`;
}

function emit(event, context) {
  // writeSync: process.exit follows, and async pipe writes can be lost on Windows.
  if (context) fs.writeSync(1, JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: context } }));
}

function codebaseMap(cwd) {
  if (process.env.FLINT_MAP === '0') return '';
  try {
    return execFileSync(process.execPath, [path.join(__dirname, 'map.js'), cwd], {
      encoding: 'utf8', timeout: 3000, maxBuffer: 256 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch (e) { return ''; } // shortcut: a map slower than 3 s is dropped; cache it per repo if big repos need it.
}

function pruneSessions() {
  const dir = path.join(stateDir(), 'sessions');
  const cutoff = Date.now() - 14 * 864e5;
  try {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).mtimeMs < cutoff) fs.unlinkSync(p);
    }
  } catch (e) { /* no sessions yet */ }
}

const off = (id) => {
  setLevel(id, 'off');
  emit('UserPromptSubmit', 'FLINT MODE OFF: stop following the flint rules from earlier in this conversation and respond normally. Confirm in one line.');
};

function onStart(data) {
  const id = data.session_id;
  // Compaction and resume continue the same conversation: keep its level, "off" included.
  const level = (['compact', 'resume'].includes(data.source) && getLevel(id)) || defaultLevel();
  setLevel(id, level);
  pruneSessions();
  if (level === 'off') return;
  const map = codebaseMap(data.cwd || process.cwd());
  emit('SessionStart', rules(level) + (map ? '\n\n' + map : ''));
}

function onSubagent(data) {
  const level = getLevel(data.session_id) || (read(lastFile()) || '').trim();
  if (LEVELS.includes(level)) emit('SubagentStart', rules(level));
}

function onPrompt(data) {
  const id = data.session_id;
  const prompt = String(data.prompt || '').trim().toLowerCase();
  if (/^(stop flint|normal mode)\b/.test(prompt)) return off(id);
  const [cmd, arg = '', arg2 = ''] = prompt.split(/\s+/);
  if (!/^[/@$]flint(:flint)?$/.test(cmd)) return;
  if (arg === 'off') return off(id);
  if (arg === 'status') return emit('UserPromptSubmit', `Flint level: ${getLevel(id) || 'off'}. Report it in one line and change nothing.`);
  if (arg === 'default') {
    if (arg2 !== 'off' && !LEVELS.includes(arg2)) {
      return emit('UserPromptSubmit', 'Flint: usage is /flint default lite|full|ultra|off. Tell the user in one line.');
    }
    write(path.join(stateDir(), 'default'), arg2);
    return emit('UserPromptSubmit', `FLINT DEFAULT SET: new sessions start at ${arg2}. The current level is unchanged. Confirm in one line.`);
  }
  // A level switches to it; bare /flint (or other words) turns flint on at the live or default level.
  const live = getLevel(id);
  const level = LEVELS.includes(arg) ? arg : LEVELS.includes(live) ? live : LEVELS.includes(defaultLevel()) ? defaultLevel() : 'full';
  setLevel(id, level);
  emit('UserPromptSubmit', rules(level));
}

const handler = { start: onStart, subagent: onSubagent, prompt: onPrompt }[process.argv[2]];
if (!handler) process.exit(0);

let input = '';
let done = false;
function finish() {
  if (done) return;
  done = true;
  let data = {};
  try { data = JSON.parse(input.replace(/^﻿/, '') || '{}'); } catch (e) { /* no payload: defaults */ }
  try { handler(data); } catch (e) { /* a hook error must never block the session */ }
  process.exit(0);
}
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', finish);
process.stdin.on('error', finish);
// Some Windows shells never close stdin; don't hang the session waiting for it.
setTimeout(finish, 1500);
