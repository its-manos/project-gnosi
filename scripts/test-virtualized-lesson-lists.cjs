/* Node-only regression checks for the virtualized saved-lesson list; native views mocked. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const jsx = (type, props) => ({ type, props });
const native = {
  FlatList: 'FlatList', Pressable: 'Pressable', Text: 'Text', View: 'View',
  StyleSheet: { create: values => values },
};
function compile(file, imports) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { module: mod, exports: mod.exports, require: id => {
    if (id in imports) return imports[id];
    throw Error('Unexpected import ' + file + ': ' + id);
  } });
  return mod.exports;
}
const pathRules = compile('src/utils/lessonPath.ts', {
  '../data/lessonPaths': compile('src/data/lessonPaths.ts', {}),
  './devLessonAccess': { devLessonsUnlocked: () => false },
});
const discovery = compile('src/utils/readingDiscovery.ts', { './lessonPath': pathRules });
const ids = pathRules.lessonPaths['ancient-greece'];
assert.ok(ids.length >= 20, 'use a genuine long editorial path');
const catalogue = ids.map((id, index) => ({ id, title: `Lesson ${index + 1}`, categoryId: 'history', subcategoryId: 'ancient-greece' }));
const common = {
  '../utils/readingDiscovery': discovery,
  '../data/readingCatalogue': compile('src/data/readingCatalogue.ts', {
    '../utils/lessonPath': pathRules,
    './lessons': { lessons: catalogue, subcategories: [{ id: 'ancient-greece', categoryId: 'history' }] },
  }),
  'react/jsx-runtime': { jsx, jsxs: jsx },
  'react-native': native,
  '../components/AppBackground': { __esModule: true, default: 'AppBackground' },
  '../components/ProfilePageHeader': { __esModule: true, default: 'ProfilePageHeader',
    profilePageLayout: { horizontal: 18, top: 12, bottom: 18 } },
  '../components/HomeMotion': { MotionPressable: 'MotionPressable' },
  '../components/ProgressScreenMotion': { MotionSlideIn: 'MotionSlideIn' },
  '../components/ProfileMarks': { SpaceMark: 'SpaceMark' },
  '../components/worldIcons/categoryIconMap': { getCategoryWorldIcon: () => undefined },
  'react': { useState: init => [init, () => {}], useEffect() {} },
  'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path', Polygon: 'Polygon' },
  '../theme': { colors: {} },
};
const SavedLessonsScreen = compile('src/screens/SavedLessonsScreen.tsx', common).default;
// Saved rows are rendered through their component, so the press targets are visible.
const expand = tree => tree && typeof tree === 'object' && typeof tree.type === 'function' ? expand(tree.type(tree.props)) : tree;
const nodes = tree => { const node = expand(tree); return node && typeof node === 'object'
  ? [node, ...[node.props?.children, node.props?.ListHeaderComponent, node.props?.ListEmptyComponent]
    .flat(Infinity).flatMap(nodes)] : []; };
function list(tree, testID, length) {
  const flatList = nodes(tree).find(node => node.type === 'FlatList');
  assert.ok(flatList, testID + ' must virtualize the primary vertical scroll');
  assert.equal(flatList.props.testID, testID);
  assert.equal(flatList.props.data.length, length);
  assert.ok(flatList.props.initialNumToRender > 0 && flatList.props.initialNumToRender < 10);
  assert.ok(flatList.props.windowSize > 0 && flatList.props.windowSize < 10);
  assert.ok(flatList.props.maxToRenderPerBatch > 0 && flatList.props.maxToRenderPerBatch < 10);
  assert.equal(nodes(flatList).filter(node => node.props?.testID?.startsWith('saved-lesson-')).length, 0,
    'only FlatList may mount lesson rows');
  return flatList.props;
}
const opened = [], removed = [], backs = [];
const base = { completedLessonIds: [ids[0]], inProgressLessonIds: [ids[3]], progressLoaded: true,
  onBack: () => backs.push('back'), onOpenLesson: id => opened.push(id) };
const saved = [catalogue[0], catalogue[4], catalogue[3]];
const savedProps = { ...base, lessons: saved, onRemoveSavedLesson: id => removed.push(id) };
const tree = SavedLessonsScreen(savedProps);
assert.equal(tree.props.testID, 'saved-lessons-screen');
assert.ok(nodes(tree).some(node => node.type === 'AppBackground'));
const flat = list(tree, 'saved-lessons-list', saved.length);
const header = nodes(flat.ListHeaderComponent).find(node => node.type === 'ProfilePageHeader');
assert.equal(header.props.backAccessibilityLabel, 'Πίσω στο προφίλ');
header.props.onBack(); assert.deepEqual(backs, ['back']);
assert.deepEqual(Array.from(flat.data, lesson => flat.keyExtractor(lesson)), saved.map(lesson => lesson.id));
const savedRow = flat.renderItem({ item: saved[1], index: 1 });
assert.match(savedRow.props.lockedReason, /Lesson 4/, 'saved bookmarks retain editorial prerequisites');
const row = index => flat.renderItem({ item: saved[index], index }).props;
assert.equal(row(0).state, 'completed');
assert.equal(row(2).state, 'in-progress');
assert.equal(row(2).lockedReason, undefined, 'unfinished lessons remain resumable');
const open = nodes(flat.renderItem({ item: saved[0], index: 0 })).find(n => n.props?.testID === 'saved-lesson-' + ids[0]);
assert.equal(open.props.accessibilityRole, 'button');
open.props.onPress(); assert.deepEqual(opened, [ids[0]]);
const lockedOpen = nodes(savedRow).find(n => n.props?.testID === 'saved-lesson-' + ids[4]);
assert.equal(lockedOpen.props.disabled, true, 'a locked saved lesson does not open');
assert.match(lockedOpen.props.accessibilityLabel, /Κλειδωμένο\. Ολοκλήρωσε πρώτα: Lesson 4/);
const loading = list(SavedLessonsScreen({ ...savedProps, progressLoaded: false }), 'saved-lessons-list', saved.length);
const loadingRow = loading.renderItem({ item: saved[0], index: 0 }).props;
assert.equal(loadingRow.lockedReason, 'Φόρτωση προόδου…');
assert.equal(loadingRow.state, undefined);
const remove = nodes(savedRow).find(n => n.props?.testID === 'saved-remove-' + ids[4]);
assert.equal(remove.props.accessibilityLabel, 'Αφαίρεση από τα αποθηκευμένα: Lesson 5');
remove.props.onPress(); assert.deepEqual(removed, [ids[4]]);
const afterRemove = SavedLessonsScreen({ ...savedProps, lessons: saved.filter(lesson => lesson.id !== ids[4]) });
list(afterRemove, 'saved-lessons-list', 2);
const emptySaved = SavedLessonsScreen({ ...savedProps, lessons: [] });
const empty = list(emptySaved, 'saved-lessons-list', 0);
assert.ok(nodes(empty.ListEmptyComponent).some(n => n.props?.testID === 'saved-empty'));
const pageHeader = nodes(empty.ListHeaderComponent).find(n => n.type === 'ProfilePageHeader');
assert.equal(pageHeader.props.title, 'Αποθηκευμένα');
pageHeader.props.onBack();
assert.deepEqual(backs, ['back', 'back']);
console.log('Saved lesson list passed: bounded rendering, stable keys, prerequisites, resumed access, saved removal, hydration, empty state and Back. Native views mocked.');
