// Drives hooks/flint.js the way Claude Code does: payload JSON on stdin, context JSON on stdout.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, '..', 'hooks', 'flint.js');

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flint-test-'));
  const run = (mode, payload, env = {}) => {
    const r = spawnSync(process.execPath, [HOOK, mode], {
      input: JSON.stringify(payload),
      env: { ...process.env, CLAUDE_CONFIG_DIR: dir, FLINT_MAP: '0', FLINT_DEFAULT_MODE: '', ...env },
      encoding: 'utf8',
    });
    assert.strictEqual(r.status, 0, r.stderr);
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.additionalContext : '';
  };
  const level = (id) => fs.readFileSync(path.join(dir, 'flint', 'sessions', id), 'utf8');
  return { dir, run, level };
}

test('session start injects full rules with only the full level row', () => {
  const { run, level } = setup();
  const ctx = run('start', { session_id: 's1', source: 'startup' });
  assert.match(ctx, /^FLINT MODE ACTIVE — level: full/);
  assert.match(ctx, /## 1\. Read less/);
  assert.match(ctx, /\| \*\*full\*\* \|/);
  assert.doesNotMatch(ctx, /\| \*\*(lite|ultra)\*\* \|/);
  assert.doesNotMatch(ctx, /^---/m, 'frontmatter stripped');
  assert.strictEqual(level('s1'), 'full');
});

test('level switch, status, off, and compaction keeps the live level', () => {
  const { run, level } = setup();
  run('start', { session_id: 's2', source: 'startup' });
  assert.match(run('prompt', { session_id: 's2', prompt: '/flint ultra' }), /level: ultra[\s\S]*\*\*ultra\*\*/);
  assert.strictEqual(level('s2'), 'ultra');
  assert.match(run('prompt', { session_id: 's2', prompt: '/flint status' }), /Flint level: ultra/);
  assert.match(run('start', { session_id: 's2', source: 'compact' }), /level: ultra/);
  assert.match(run('prompt', { session_id: 's2', prompt: 'Stop flint please' }), /FLINT MODE OFF/);
  assert.strictEqual(run('start', { session_id: 's2', source: 'compact' }), '', 'stays off after compaction');
  assert.match(run('prompt', { session_id: 's2', prompt: '/flint' }), /level: full/, 'bare /flint turns it back on');
});

test('ordinary prompts inject nothing', () => {
  const { run } = setup();
  assert.strictEqual(run('prompt', { session_id: 's3', prompt: 'fix the flint parser' }), '');
  assert.strictEqual(run('prompt', { session_id: 's3', prompt: '/flintstones' }), '');
});

test('default level persists for new sessions and rejects junk', () => {
  const { run } = setup();
  assert.match(run('prompt', { session_id: 's4', prompt: '/flint default lite' }), /DEFAULT SET: new sessions start at lite/);
  assert.match(run('start', { session_id: 's5', source: 'startup' }), /level: lite/);
  assert.match(run('prompt', { session_id: 's4', prompt: '/flint default banana' }), /usage/);
  assert.match(run('prompt', { session_id: 's4', prompt: '/flint default off' }), /start at off/);
  assert.strictEqual(run('start', { session_id: 's6', source: 'startup' }), '');
});

test('subagents get the parent session level; nothing when off', () => {
  const { run } = setup();
  run('start', { session_id: 's7', source: 'startup' });
  run('prompt', { session_id: 's7', prompt: '/flint lite' });
  assert.match(run('subagent', { session_id: 's7' }), /level: lite/);
  run('prompt', { session_id: 's7', prompt: 'normal mode' });
  assert.strictEqual(run('subagent', { session_id: 's7' }), '');
});

test('path-unsafe session id stays inside the state dir', () => {
  const { dir, run } = setup();
  run('start', { session_id: '../../evil', source: 'startup' });
  assert.ok(fs.existsSync(path.join(dir, 'flint', 'sessions', 'default')));
  assert.ok(!fs.existsSync(path.join(dir, 'evil')));
});

test('no or broken stdin payload still starts at the default level', () => {
  const r = spawnSync(process.execPath, [HOOK, 'start'], {
    input: 'not json',
    env: { ...process.env, CLAUDE_CONFIG_DIR: setup().dir, FLINT_MAP: '0' },
    encoding: 'utf8',
  });
  assert.match(r.stdout, /FLINT MODE ACTIVE — level: full/);
});

test('codebase map lists ESM, CommonJS and Python names when enabled', () => {
  const { dir, run } = setup();
  const proj = path.join(dir, 'proj');
  fs.mkdirSync(path.join(proj, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'lib', 'a.mjs'), 'export function parseDate() {}\n');
  fs.writeFileSync(path.join(proj, 'lib', 'b.js'), 'module.exports = { slugify, retry };\nexports.clamp = 1;\n');
  fs.writeFileSync(path.join(proj, 'lib', 'c.py'), 'def load_config():\n  pass\n');
  const ctx = run('start', { session_id: 's8', source: 'startup', cwd: proj }, { FLINT_MAP: '1' });
  assert.match(ctx, /Codebase map[\s\S]*lib\/: /);
  for (const name of ['parseDate', 'slugify', 'retry', 'clamp', 'load_config']) assert.match(ctx, new RegExp(name));
  assert.doesNotMatch(run('start', { session_id: 's9', source: 'startup', cwd: proj }), /Codebase map/, 'FLINT_MAP=0 skips it');
});
