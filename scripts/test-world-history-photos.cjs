/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const ts = require('typescript');
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, file);
const root = path.resolve(__dirname, '..');
const { lessons } = require('./helpers/historical-reading.cjs');
const { worldHistoryLessons } = require(root + '/content/archive/reading/worldHistoryLessons.ts');
const { worldHistoryArticleMedia } = require(root + '/content/archive/reading/worldHistoryMedia.ts');
const before = require('./fixtures/before-world-history-photos.json');
const rights = require('./fixtures/world-history-photo-rights.json');
const {assertPremergeCurriculum}=require('./helpers/assert-premerge-curriculum.cjs');
const sha = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const changed = new Set(before.changedIds);
assert.equal(changed.size, 20);
const olderIds=new Set(before.lessons.map(l=>l.id));
assert.deepEqual(lessons.filter(l=>olderIds.has(l.id)).map(l=>l.id),before.lessons.map(l=>l.id),
  'all 81 original catalogue identities survive, in order');
assertPremergeCurriculum(lessons);
assert.equal(worldHistoryLessons.length, 20);
for (const l of lessons) {
  assert.notEqual(l.coverKind, 'editorial', 'no current lesson remains on a generic cover');
  const cover = new URL(l.imageUrl);
  assert.equal(cover.protocol, 'https:', l.id + ': cover has an HTTPS source');
  assert.ok(cover.hostname && !cover.username && !cover.password, l.id + ': cover has a public source URL');
}
assert.equal(rights.length, 20);
assert.equal(rights.filter(r => r.reusedFrom).length, 5);
for (const l of worldHistoryLessons) {
  const record = rights.find(r => r.lessonId === l.id);
  assert.ok(record);
  assert.match(record.license, /^(Public domain|CC0|CC BY)/);
  assert.ok(record.creator && record.metadata && record.sourceUrl);
  assert.equal(record.sourceUrl, l.imageCreditUrl);
  assert.ok(l.imageCredit.includes(record.license));
  assert.ok(l.imageCaption.length > 60);
  const bytes = fs.readFileSync(root + '/' + record.assetPath);
  assert.ok(bytes.length > 1000);
  assert.deepEqual([...bytes.subarray(0, 3)], [255, 216, 255], 'cover is a real JPEG');
  assert.ok(worldHistoryArticleMedia[l.id]?.length, 'existing inline diagram retained');
}
assert.match(worldHistoryLessons.find(l => l.id === 'world-mongols-plague').imageCaption, /1430–1434/, 'manuscript description, not misleading filename, determines date');
assert.match(worldHistoryLessons.find(l => l.id === 'world-farming').imageCaption, /Σύγχρονη/);
assert.match(worldHistoryLessons.find(l => l.id === 'world-connected-present').imageCaption, /υποθετικό/);
console.log('World-history photos passed: 20 photographic/archival covers, 15 new and 5 reused assets, 81 historical catalogue IDs retained, current 116-lesson snapshot frozen; HTTPS cover sources checked.');
