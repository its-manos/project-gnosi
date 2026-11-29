const assert = require('node:assert/strict');
const { load } = require('./helpers/load-typescript.cjs');
const { playerTrophies } = load('src/gamification/trophies.ts');
let open = false;
const jsx = (type, props) => ({ type, props });
const { default: Collection } = load('src/components/PlayerCollection.tsx', {
  react: { useState: () => [open, value => { open = value; }] },
  'react/jsx-runtime': { jsx, jsxs: jsx },
  'react-native': { Modal: 'Modal', Pressable: 'Button', ScrollView: 'Scroll', Text: 'Text', View: 'View', StyleSheet: { create: x => x } },
  'react-native-svg': { __esModule: true, default: 'Svg', Circle: 'Circle', Path: 'Path' },
  './ProfileMarks': { TrophyMedal: 'TrophyMedal' },
  './ProgressMotion': { ProgressBarFill: 'ProgressBarFill' },
  './ProgressScreenMotion': { MotionPop: 'MotionPop' },
  './ProgressTrack': { __esModule: true, default: 'ProgressTrack' },
  './PlayerCharacter': { __esModule: true, default: 'Character' },
});
// The close button is a small component of its own: expand it so its label is visible.
const nodes = tree => !tree || typeof tree !== 'object' ? [] : tree.type?.name === 'CloseButton' ? nodes(tree.type(tree.props))
  : [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)];
const trophies = playerTrophies({ lessons: 15, worlds: 3, daily: 7, streak: 7, revision: 0, hangman: 0 });
let chosen;
const props = { trophies, ready: true, level: 5, variant: 'female', onChooseVariant: async value => { chosen = value; return true; } };
(async () => {
let tree = Collection(props);
assert.equal(nodes(tree).filter(n => n.type === 'Modal').length, 0, 'Closed gallery does not mount its images/tiles');
// One medal per family in its best earned tier; an untouched family shows its frame only.
const medals = nodes(tree).filter(n => n.type === 'TrophyMedal');
assert.deepEqual(medals.map(n => [n.props.family, n.props.tier]),
  [['lessons', 3], ['worlds', 2], ['daily', 2], ['streak', 2], ['revision', 0], ['hangman', 0]]);
const text = tree => typeof tree === 'string' || typeof tree === 'number' ? String(tree)
  : Array.isArray(tree) ? tree.map(text).join('') : tree && typeof tree === 'object' ? text(tree.props?.children) : '';
const nextCount = () => text(nodes(tree).find(n => n.props?.testID === 'profile-next-trophy-count'));
assert.equal(nextCount(), '3 από 5', 'A started goal shows how far it has come');
tree = Collection({ ...props, trophies: playerTrophies({ lessons: 0, worlds: 0, daily: 0, streak: 0, revision: 0, hangman: 0 }) });
assert.equal(nextCount(), '1 μάθημα', 'An untouched next goal shows its size in words, never 0 από 1');
assert.equal(nodes(tree).filter(n => n.type === 'ProgressBarFill').length, 1, 'The goal bar fills from empty');
assert.ok(!text(tree).includes('Daily Quiz'), 'Learner-facing copy is in Greek');
tree = Collection(props);
const button = nodes(tree).find(n => n.props?.accessibilityLabel === 'Όλες οι διακρίσεις');
button.props.onPress();
tree = Collection(props);
assert.equal(nodes(tree).filter(n => n.type === 'Modal').length, 1);
assert.equal(nodes(tree).filter(n => n.props?.trophy).length, 24, 'Every tier of every family is a tile in the collection');
assert.equal(text(nodes(tree).find(n => n.props?.testID === 'collection-caption')), 'Έχεις κερδίσει 9 από 24');
const lessonTiles = nodes(nodes(tree).find(n => n.props?.testID === 'collection-family-lessons')).filter(n => n.props?.trophy);
assert.deepEqual(lessonTiles.map(n => n.props.next), [false, false, false, true, false], "Only the family's next tier shows its progress");
assert.ok(lessonTiles.every((n, i) => i === 0 || n.props.delay > lessonTiles[i - 1].props.delay), 'Medals pop in one after another');
assert.equal(nodes(tree).filter(n => n.type === 'TrophyMedal').length, 6, 'The row shows one medal per family');
nodes(tree).find(n => n.type === 'Modal').props.onRequestClose();
assert.equal(open, false, 'Android back closes collection');
tree = Collection({ ...props, mode: 'character' });
assert.equal(nodes(tree).filter(n => n.type === 'Character').length, 1);
nodes(tree).find(n => n.props?.accessibilityLabel === 'Επίλεξε εμφάνιση χαρακτήρα').props.onPress();
tree = Collection({ ...props, mode: 'character' });
assert.equal(nodes(tree).filter(n => n.type === 'Character').length, 3, 'Only the current class and its two variants mount when opened');
const options = nodes(tree).filter(n => n.props?.accessibilityRole === 'radio');
assert.equal(options.length, 2);
assert.equal(options[1].props.accessibilityState.checked, true);
assert.ok(nodes(tree).filter(n => n.type === 'Character').every(n => n.props.level === 5), 'Never show earlier/later class artwork');
await options[0].props.onPress();
assert.equal(chosen, 'male');
assert.equal(open, false, 'Successful choice closes the picker');
open = true;
tree = Collection({ ...props, mode: 'character', onChooseVariant: async () => false });
await nodes(tree).find(n => n.props?.accessibilityLabel === 'Εμφάνιση 1').props.onPress();
assert.equal(open, true, 'Failed save leaves the picker available for retry');
tree = Collection({ ...props, mode: 'character', saving: true });
assert.ok(nodes(tree).filter(n => n.props?.accessibilityRole === 'radio').every(n => n.props.disabled));
nodes(tree).find(n => n.props?.accessibilityLabel === 'Κλείσιμο συλλογής').props.onPress();
assert.equal(open, false);
tree = Collection({ ...props, ready: false });
assert.equal(nodes(tree).find(n => n.props?.accessibilityLabel === 'Όλες οι διακρίσεις').props.disabled, true);
open = true;
tree = Collection({ ...props, trophies: playerTrophies({ lessons: 0, worlds: 0, daily: 0, streak: 0, revision: 0, hangman: 0 }) });
assert.equal(text(nodes(tree).find(n => n.props?.testID === 'collection-caption')), 'Η πρώτη σου διάκριση σε περιμένει.', 'Never 0 από 24');
console.log('Player collection discovery, lazy mounting, loading, modal dismissal and collection progress passed');

})().catch(error => { console.error(error); process.exitCode = 1; });
