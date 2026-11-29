#!/usr/bin/env node
// PreToolUse guard for Edit, MultiEdit and Write.
// Blocks changes that would break compatibility or touch secrets:
//   - existing files in supabase/migrations/ (new migration files are allowed)
//   - existing files in scripts/fixtures/
//   - src/data/retiredLessonQuizzes.ts (frozen quiz records of retired lessons)
//   - .env files, the .aws/ folder and signing keys
//   - release-sensitive fields in app.json (EAS project, updates, runtime, IDs)
// Exit code 2 blocks the tool call and shows stderr to Claude.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const block = (reason) => {
  process.stderr.write(
    `Blocked by .claude/hooks/guard-protected-files.mjs: ${reason}\n` +
      'Explain to Manos why this change is needed and ask before proceeding.\n',
  );
  process.exit(2);
};

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // Not our input shape; never block on a parse problem.
}

const toolInput = input.tool_input ?? {};
let filePath = toolInput.file_path;
if (!filePath) process.exit(0);
// On Windows, accept Git Bash (MSYS) style paths such as /c/Projects/... as C:/Projects/...
if (process.platform === 'win32') {
  const msys = /^\/([a-zA-Z])\/(.*)$/.exec(filePath);
  if (msys) filePath = `${msys[1]}:/${msys[2]}`;
}

const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const absolute = path.resolve(projectDir, filePath);
const rel = path.relative(projectDir, absolute).split(path.sep).join('/');
if (rel.startsWith('..')) process.exit(0); // Outside the repository.

const base = path.posix.basename(rel);
const exists = existsSync(absolute);

if (base === '.env' || base.startsWith('.env.')) {
  if (base !== '.env.example') block(`${rel} is an environment file and may hold secrets.`);
}
if (rel === '.aws' || rel.startsWith('.aws/')) block(`${rel} is inside the local AWS credentials folder.`);
if (/\.(jks|p8|p12|key|pem|mobileprovision)$/i.test(base)) block(`${rel} looks like a signing key or certificate.`);

if (rel.startsWith('supabase/migrations/') && exists) {
  block(
    `${rel} is an existing migration. Applied migrations must never change; ` +
      'add a new, later-dated migration file instead.',
  );
}
if (rel.startsWith('scripts/fixtures/') && exists) {
  block(`${rel} is a historical compatibility fixture. Fixtures record past states and must not change.`);
}
if (rel === 'src/data/retiredLessonQuizzes.ts' && exists) {
  block(
    `${rel} holds the frozen quiz records of retired lessons. Saved attempts, rewards and ` +
      'reviews depend on it, and validate:content pins its hash.',
  );
}

if (rel === 'app.json' && exists) {
  const current = readFileSync(absolute, 'utf8');
  let next;
  if (typeof toolInput.content === 'string') {
    next = toolInput.content;
  } else {
    const edits = Array.isArray(toolInput.edits) ? toolInput.edits : [toolInput];
    next = current;
    for (const edit of edits) {
      if (typeof edit.old_string !== 'string' || typeof edit.new_string !== 'string') continue;
      next = edit.replace_all
        ? next.split(edit.old_string).join(edit.new_string)
        : next.replace(edit.old_string, edit.new_string);
    }
  }
  let before;
  let after;
  try {
    before = JSON.parse(current).expo ?? {};
    after = JSON.parse(next).expo ?? {};
  } catch {
    process.exit(0); // Let the edit through; typecheck and tests will catch a broken file.
  }
  const sensitive = {
    owner: (e) => e.owner,
    slug: (e) => e.slug,
    'extra.eas': (e) => e.extra?.eas,
    updates: (e) => e.updates,
    runtimeVersion: (e) => e.runtimeVersion,
    'ios.bundleIdentifier': (e) => e.ios?.bundleIdentifier,
    'android.package': (e) => e.android?.package,
  };
  const changed = Object.entries(sensitive)
    .filter(([, get]) => JSON.stringify(get(before)) !== JSON.stringify(get(after)))
    .map(([name]) => name);
  if (changed.length > 0) {
    block(`this edit changes release-sensitive app.json fields (${changed.join(', ')}).`);
  }
}

process.exit(0);
