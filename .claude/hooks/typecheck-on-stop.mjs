#!/usr/bin/env node
// Stop hook: when Claude finishes a turn, run the TypeScript check, but only
// if .ts/.tsx files changed since the last clean run. Errors go back to Claude
// (exit code 2) so it fixes them before handing over.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // No input: run with defaults.
}

const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const stateDir = path.join(projectDir, '.claude', '.state');
const stateFile = path.join(stateDir, 'typecheck.json');

const git = (...args) => spawnSync('git', args, { cwd: projectDir, encoding: 'utf8' });

const status = git('status', '--porcelain', '--untracked-files=all', '--', '*.ts', '*.tsx');
if (status.status !== 0) process.exit(0); // Not a git checkout: nothing to compare.

const changed = status.stdout
  .split('\n')
  .filter(Boolean)
  .map((line) => line.slice(3).trim().replace(/^"|"$/g, ''))
  .map((file) => (file.includes(' -> ') ? file.split(' -> ')[1] : file))
  .sort();

// Fingerprint the changed TypeScript files by content.
const hash = createHash('sha256');
for (const file of changed) {
  hash.update(file);
  const absolute = path.join(projectDir, file);
  if (existsSync(absolute)) hash.update(readFileSync(absolute));
}
const fingerprint = hash.digest('hex');

let last = {};
try {
  last = JSON.parse(readFileSync(stateFile, 'utf8'));
} catch {
  // First run.
}

if (changed.length === 0 || last.fingerprint === fingerprint) {
  // Nothing new since the last run. If that run failed and Claude already tried
  // once (stop_hook_active), let it stop instead of looping.
  if (changed.length === 0 || last.ok || input.stop_hook_active) process.exit(0);
}

const tsc = path.join(projectDir, 'node_modules', 'typescript', 'bin', 'tsc');
if (!existsSync(tsc)) process.exit(0); // Dependencies not installed yet.

const result = spawnSync(process.execPath, [tsc, '--noEmit', '--pretty', 'false'], {
  cwd: projectDir,
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});
const ok = result.status === 0;

mkdirSync(stateDir, { recursive: true });
writeFileSync(stateFile, JSON.stringify({ fingerprint, ok, at: new Date().toISOString() }) + '\n');

if (ok) process.exit(0);

const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
const lines = output.split('\n');
const shown = lines.slice(0, 40).join('\n');
process.stderr.write(
  `TypeScript check failed after this turn's changes (${lines.length} lines of output, first 40 shown):\n` +
    `${shown}\n\nFix these errors, or tell Manos why they are expected.\n`,
);
process.exit(2);
