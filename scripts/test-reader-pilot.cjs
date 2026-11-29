/* global __dirname */
// Interaction tests with mocked native views; device typography/scrolling need phone QA.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root = path.join(__dirname, '..');
const jsx = (type, props) => ({ type, props });
let states = [], refs = [], stateIndex = 0, refIndex = 0;
const openingCues = [];
const fontStore = { size: 18, subscribe: () => () => {}, getSnapshot: () => fontStore.size,
  getReadySnapshot: () => true,
  adjust: delta => { fontStore.size = Math.max(16, Math.min(24, fontStore.size + delta)); } };
const react = {
  useEffect: () => {},
  useMemo: fn => fn(),
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
  useState: initial => {
    const i = stateIndex++;
    if (!(i in states)) states[i] = initial;
    return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }];
  },
  useRef: value => { const i = refIndex++; return refs[i] ??= { current: value }; },
};
const native = { useWindowDimensions: () => ({ width: 390, height: 852, fontScale: 1 }), View: 'View', Text: 'Text', Pressable: 'Pressable', ScrollView: 'ScrollView', Modal: 'Modal', Platform: { OS: 'android' }, Linking: { openURL: async () => {} }, StyleSheet: { create: s => s } };
const analyticsScrollEvents = [];
const common = {
  '../play/RewardToast': { RewardToastHost: 'RewardToastHost' },
  "../components/ScreenEntrance": { __esModule: true, default: "ScreenEntrance" },
  '../play/preferences': { motionAllowed: () => true, playPreferences: { getSnapshot: () => ({}) } },
  '../play/soundStatus': { requestPracticeCue: kind => openingCues.push(kind) },
  '../play/motion': { AnswerMotion: 'AnswerMotion' },
  './QuizReveal': { __esModule: true, default: 'QuizReveal' },
  '../components/QuizReveal': { __esModule: true, default: 'QuizReveal' },
  '../components/HomeMotion': { MotionView: 'MotionView' },
  '../components/ProgressMotion': { ProgressBarFill: 'ProgressBarFill' },
  '../components/ProfileSectionHeader': { __esModule: true, default: 'ProfileSectionHeader', profileSectionLayout: { horizontal: 18, top: 8 } },
  '../components/ProgressTrack': { __esModule: true, default: 'ProgressTrack' },
  '../components/AtlasContinueCard': { __esModule: true, default: 'AtlasContinueCard', atlasContinueStyles: {} },
  '../hooks/useKnowledgeProfile': { useKnowledgeProfile: () => ({ profile: { level: 1, earned: 0, required: 100, remaining: 100, totalXP: 0 }, ready: true }) },
  '../components/QuestionStageFooter': { __esModule: true, default: 'QuestionStageFooter' },
  '../hooks/useQuestionStageAction': { useQuestionStageAction: () => ({
    action: null, onActionChange: () => {},
  }) },
  '../components/AppBackground': { __esModule: true, default: 'AppBackground' },
  '../state/ReaderTextSize': { readerTextSize: fontStore, READER_TEXT_SIZE_MIN: 16, READER_TEXT_SIZE_MAX: 24 },
  '../hooks/useAdaptiveQuestionScroll': { useAdaptiveQuestionScroll: () => ({
    scrollEnabled: false, onLayout: () => {}, onContentSizeChange: () => {},
  }) },
  '../state/BetaAnalytics': {useBetaAnalytics: () => ({analytics:{progress:async value => {analyticsScrollEvents.push(value);}}})}, react, './ReportContentButton': { __esModule: true, default: 'ReportContentButton' }, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' }, 'react-native': native,
  'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path' },
  'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) } };
function compile(file, imports = {}) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { module: mod, exports: mod.exports, Intl, requestAnimationFrame: fn => fn(),
    require: id => { if (id in imports) return imports[id]; if (id in common) return common[id]; throw Error(id); } });
  return mod.exports;
}
const progress = compile('src/utils/lessonProgress.ts');
const readerScrollPosition = compile('src/utils/readerScrollPosition.ts', { './lessonProgress': progress });
const { load } = require('./helpers/load-typescript.cjs');
const { lessons } = require('./helpers/historical-reading.cjs');
const data = { lessons };
const { inlineArticleMedia } = load('src/data/articleMedia.ts');
const { archivedArticleMedia } = load('content/archive/reading/articleMedia.ts');
const media = { inlineArticleMedia: { ...inlineArticleMedia, ...archivedArticleMedia } };
const theme = compile('src/theme.ts');
const stubs = Object.fromEntries(['KnowledgeProgress','ActionButton','ArticleFigure','InlineQuestionCard','QuizQuestionRenderer','NextImageWarmup','SourceLink','AppHeader','ReportContentButton'].map(name => ['../components/'+name, { __esModule: true, default: name }]));
const rewardEngine = compile('src/quiz/engine.ts');
const rewardRules = compile('src/gamification/rules.ts');
const rewardLogic = compile('src/gamification/rewards.ts', { '../quiz/engine': rewardEngine, './rules': rewardRules });
const rewardAdapters = compile('src/quiz/adapters.ts', { './engine': rewardEngine });
const nextFigureWarmup = compile('src/utils/nextFigureWarmup.ts', { '../data/articleMedia': media, './lessonProgress': progress });
const imports = { '../utils/readerScrollPosition': readerScrollPosition, '../gamification/rules': rewardRules, '../utils/nextFigureWarmup': nextFigureWarmup, '../gamification/rewards': rewardLogic, '../quiz/adapters': rewardAdapters, ...stubs, '../data/articleMedia': media, '../theme': theme, '../utils/lessonProgress': progress, '../utils/contentReports': { lessonReportTarget: (lesson, questionIndex = null) => ({ itemId: lesson.id, questionIndex }) } };
const QuestionStageProgress = compile('src/components/QuestionStageProgress.tsx', { '../theme': theme }).default;
const readerStyles = compile('src/screens/readerLessonStyles.ts', { '../theme': theme, '../utils/readerScrollPosition': readerScrollPosition });
const Reader = compile('src/screens/ReaderLessonScreen.tsx', { ...imports,
  './readerLessonStyles': readerStyles,
  '../components/QuestionStageProgress': { __esModule: true, default: 'QuestionStageProgress' },
}).default;
const Entry = compile('src/screens/LessonScreen.tsx', { ...imports, './ReaderLessonScreen': { __esModule: true, default: Reader } }).default;
const lesson = data.lessons.find(l => l.id === 'ancient-athens');
const calls = [], scrolls = [];
let props;
function reset(answers = {}) {
  states=[]; refs=[]; fontStore.size = 18;
  props = { lesson,
    isSaved:false, bookmarksLoaded:true, checkpointAnswers:answers, onToggleSaved: id => calls.push(['save',id]), onBack: () => calls.push(['back']),
    onAnswerCheckpoint: (...args) => calls.push(['answer',...args]), onFinishLesson: () => calls.push(['finish']) };
}
function render() { stateIndex=0; refIndex=0; return Reader(props); }
const nodes = t => t && typeof t === 'object' ? [t, ...[t.props?.children].flat(Infinity).flatMap(nodes)] : [];
const byId = (t,id) => nodes(t).find(n => n.props?.testID === id);
const footerAction = t => nodes(byId(t, 'reader-question-screen')).find(n =>
  n.type === 'QuestionStageFooter')?.props.action;
const press = (t,label) => nodes(t).find(n => n.type === 'Pressable' && n.props.accessibilityLabel === label).props.onPress();
const lay = (n,y) => n.props.onLayout({ nativeEvent: { layout: { y } } });
function openGate(t) {
  const gate = nodes(t).find(n => n.type === 'ActionButton' && n.props.label === 'Έτοιμος για ερωτήσεις →');
  assert.ok(gate, 'pending checkpoint offers an accessible full-screen entry');
  gate.props.onPress();
  const modalTree = render();
  assert.ok(byId(modalTree,'reader-question-screen'), 'question screen opens');
  assert.equal(nodes(modalTree).find(n => n.type === 'Modal').props.presentationStyle,'fullScreen');
  assert.ok(nodes(nodes(modalTree).find(n => n.type === 'Modal')).some(n => n.type === 'RewardToastHost'), 'XP host lives inside the native question modal');
  assert.equal(nodes(modalTree).find(n => n.type === 'ScrollView').props.scrollEnabled,false,
    'article scrolling stays disabled while answering');
  return modalTree;
}
reset();
assert.equal(Entry(props).type, Reader);
let tree = render();
assert.equal(nodes(tree).find(n => n.type === 'NextImageWarmup').props.uri, nextFigureWarmup.nextPendingFigureUrl(lesson, progress.getReadingVisibleParagraphLimit(lesson, props.checkpointAnswers)), 'reader passes only the next unrevealed figure to warmup');
const scroll = nodes(tree).find(n => n.type === 'ScrollView');
assert.equal(nodes(scroll).find(n => n.props?.accessibilityRole === 'header').props.children, lesson.sections[0].title,
  'the first reading heading is the first section title');
scroll.props.ref.current = { scrollTo: args => scrolls.push(args) };
assert.ok(byId(tree,'reader-paragraph-3')); assert.ok(!byId(tree,'reader-paragraph-4'));
assert.ok(!byId(tree,'reader-finish')); assert.ok(byId(tree,'reader-locked'));
assert.equal(nodes(tree).find(n => n.props?.accessibilityRole === 'progressbar').props.accessibilityValue.now, 0);
press(tree,'Πηγές άρθρου'); tree=render();
assert.ok(byId(tree,'reader-sources'), 'Sources are available before any answer.');
const source = nodes(byId(tree,'reader-sources')).find(n => typeof n.type === 'function');
const sourceLinks = nodes(source.type(source.props)).filter(n => n.type === 'SourceLink');
assert.equal(sourceLinks.length, lesson.sources.length + 1);
assert.equal(sourceLinks.at(-1).props.source.url, lesson.imageCreditUrl, 'the cover credit is available from Sources');
assert.equal(sourceLinks.at(-1).props.source.publisher, lesson.imageCredit);
press(tree,'Ρυθμίσεις ανάγνωσης'); tree=render();
for(let i=0;i<6;i++) { press(tree,'Μεγαλύτερο κείμενο άρθρου'); tree=render(); }
assert.equal(fontStore.getSnapshot(),24);
assert.equal(nodes(tree).find(n => n.props?.accessibilityLabel === 'Μεγαλύτερο κείμενο άρθρου').props.disabled,true);
assert.equal(nodes(tree).filter(n => n.type === 'QuizQuestionRenderer' || n.type === 'InlineQuestionCard').length,0,
  'the article has no visible question content before opening the modal');
for(let i=0;i<8;i++) { press(tree,'Μικρότερο κείμενο άρθρου'); tree=render(); }
assert.equal(fontStore.getSnapshot(),16);
press(tree,'Αποθήκευση άρθρου'); press(tree,'Επιστροφή στα άρθρα');
assert.ok(calls.some(c => c[0]==='save' && c[1]===lesson.id)); assert.ok(calls.some(c => c[0]==='back'));
props = { ...props, bookmarksLoaded:false }; tree=render();
assert.equal(nodes(tree).find(n => n.props?.accessibilityLabel === 'Αποθήκευση άρθρου').props.disabled,true);
const total = progress.getInlineQuestionCount(lesson);
for(let i=0;i<total;i++) {
  if (!byId(tree,'reader-question-screen')) tree=openGate(tree);
  const q=nodes(byId(tree,'reader-question-screen')).filter(n => n.type === 'InlineQuestionCard' || n.type === 'QuizQuestionRenderer').at(-1);
  const stageProgress = nodes(byId(tree,'reader-question-screen')).find(n => n.type === 'QuestionStageProgress');
  assert.equal(stageProgress.props.current,i+1);
  assert.equal(stageProgress.props.total,total);
  const indicator = QuestionStageProgress(stageProgress.props);
  assert.equal(indicator.props.accessibilityValue.text,`Ερώτηση ${i+1} από ${total}`);
  assert.ok(q.type === 'InlineQuestionCard' ? q.props.hideQuestionNumber : q.props.questionNumber === undefined);
  const report= q.type === 'InlineQuestionCard' ? q.props.reportTarget :
    nodes(byId(tree,'reader-question-screen')).filter(n => n.type === 'ReportContentButton').at(-1).props.target;
  assert.equal(report.itemId,lesson.id);
  assert.equal(report.questionIndex,i,'question reporting uses canonical checkpoint index');
  const canonical=lesson.questions[i];
  const choice=i===0 ? (canonical.correctIndex+1)%canonical.answers.length : canonical.correctIndex;
  const multiple = canonical.presentation?.type === 'multiple-select';
  const typedValue = multiple ? [...canonical.presentation.correctIndices] : undefined;
  if(q.type === 'QuizQuestionRenderer') q.props.onSubmit(multiple ? typedValue : 'option-'+choice);
  else q.props.onSelectAnswer(choice,canonical.correctIndex);
  assert.deepEqual(calls.at(-1),multiple
    ? ['answer',i,choice,canonical.correctIndex,typedValue]
    : ['answer',i,choice,canonical.correctIndex]);
  props={ ...props, checkpointAnswers: { ...props.checkpointAnswers,[i]:choice },
    ...(multiple ? {typedCheckpointAnswers:{
      ...(props.typedCheckpointAnswers??{}),
      [i]:{questionVersion:q.props.question.version,value:typedValue},
    }} : {}) }; tree=render();
  assert.equal(nodes(tree).find(n => n.props?.accessibilityRole === 'progressbar').props.accessibilityValue.now,i+1);
  const advance = footerAction(tree);
  assert.ok(advance && !advance.disabled, 'footer keeps Continue accessible after confirmation');
  advance.onPress(); tree=render();
  if(i<total-1) assert.ok(byId(tree,`reader-paragraph-${progress.getReadingQuestionPlacements(lesson)[i].afterParagraphNumber+1}`) ||
    progress.getReadingQuestionPlacements(lesson)[i].afterParagraphNumber === progress.getReadingQuestionPlacements(lesson)[i+1].afterParagraphNumber,
    'Any confirmed answer unlocks the next paragraph or next same-section question.');
}
assert.equal(openingCues.filter(c=>c==='question-open').length,total,
 'opening sound is emitted once for each question, never for reading or answer restoration');
assert.ok(byId(tree,'reader-finish')); assert.ok(!byId(tree,'reader-locked'));
assert.ok(!calls.some(c=>c[0]==='finish'), 'Reading/answering alone never marks completion.');
nodes(tree).find(n => n.type === 'ActionButton' && n.props.label.startsWith('Ολοκλήρωση')).props.onPress();
assert.deepEqual(calls.at(-1),['finish']);
// The original section layout/restore path remains intact after closing the modal.
const paragraph=byId(tree,'reader-paragraph-4');
lay(paragraph,66);
const section=nodes(tree).find(n => n.props?.onLayout && nodes(n).includes(paragraph) && n!==paragraph && n.type==='View');
lay(section,820);
// Resume uses the same position system, once per visit, with no new-answer auto jump.
reset({0:0}); tree=render();
nodes(tree).find(n=>n.type==='ScrollView').props.ref.current={scrollTo:args=>scrolls.push(args)};
const resumeParagraph=byId(tree,'reader-paragraph-4'); lay(resumeParagraph,45);
const resumeSection=nodes(tree).find(n=>n.props?.onLayout && nodes(n).includes(resumeParagraph) && n!==resumeParagraph && n.type==='View');
lay(resumeSection,930); assert.equal(scrolls.at(-1).y,938,
  'resume aligns the visible section marker, not the border above it');
assert.equal(scrolls.at(-1).animated,false);
const before=scrolls.length;
props={...props,checkpointAnswers:{0:0,1:0}}; tree=render();
nodes(tree).find(n=>n.type==='ScrollView').props.onContentSizeChange(); assert.equal(scrolls.length,before);
// Shared card keeps explanations visible and disables repeat answers.
const Card=compile('src/components/InlineQuestionCard.tsx',{
  './SingleChoiceQuestionCard': { __esModule:true, default:'SingleChoiceQuestionCard' },
}).default;
const feedback=Card({question:lesson.questions[0],questionNumber:1,selectedAnswer:0,readingSize:24,onSelectAnswer:()=>{}});
assert.equal(feedback.type,'SingleChoiceQuestionCard');
assert.equal(feedback.props.answer,0,'restored answer stays parent-owned');
assert.equal(feedback.props.question,lesson.questions[0].question);
assert.equal(feedback.props.readingSize,24);
assert.equal(feedback.props.correctIndex,lesson.questions[0].correctIndex);
 // The second pilot lesson also connects the new spot-the-mistake renderer to numeric persistence.
reset(); const greekWorld=data.lessons.find(l=>l.id==='greek-world-not-a-country');
props={...props,lesson:greekWorld};
tree=render();
tree=openGate(tree);
const worldSpot=nodes(byId(tree,'reader-question-screen')).find(n=>n.type==='QuizQuestionRenderer');
assert.equal(worldSpot.props.question.type,'spot-the-mistake');
worldSpot.props.onSubmit('option-1');
assert.deepEqual(calls.at(-1),['answer',0,1,greekWorld.questions[0].correctIndex]);
// A section may own two questions. Both are after the same last paragraph,
 // but only the first pending question can be answered.
const grouped=data.lessons.find(l=>l.id==='greek-science-knowledge');
assert.ok(grouped && grouped.questionPlacement==='section-end');
const display=progress.getReadingQuestionPlacements(grouped);
assert.equal(display[0].afterParagraphNumber,6);
assert.equal(display[1].afterParagraphNumber,6);
reset();
props={...props,lesson:grouped};
tree=render();
assert.ok(byId(tree,'reader-paragraph-6'));
assert.ok(!byId(tree,'reader-paragraph-7'));
assert.ok(byId(tree,'reader-checkpoint-0'));
assert.ok(!byId(tree,'reader-checkpoint-1'),'later question at the same ending stays locked');
tree=openGate(tree);
assert.ok(byId(tree,'reader-modal-question-0'));
assert.ok(!byId(tree,'reader-modal-question-1'));
assert.equal(nodes(tree).find(n=>n.type==='QuestionStageProgress').props.current,1);

props={...props,checkpointAnswers:{0:grouped.questions[0].correctIndex}};
tree=render();
assert.ok(byId(tree,'reader-modal-question-0'),'feedback stays on the first question until Continue');
const nextInGroup = footerAction(tree);
assert.equal(nextInGroup?.label, 'Επόμενη ερώτηση →');
nextInGroup.onPress(); tree=render();
assert.ok(byId(tree,'reader-modal-question-1'),'the second question replaces the first');
assert.equal(nodes(tree).find(n=>n.type==='QuestionStageProgress').props.current,2);
assert.ok(!byId(tree,'reader-paragraph-7'),'reading cannot skip the second question');
assert.equal(progress.getReadingResumeParagraphNumber(grouped,props.checkpointAnswers),6,
 'resume returns to the active question at this ending');
assert.notEqual(footerAction(tree)?.label, 'Συνέχεια ανάγνωσης →',
 'no premature continue action between questions sharing a section ending');
props={...props,checkpointAnswers:{0:grouped.questions[0].correctIndex,1:grouped.questions[1].correctIndex}};
tree=render();
assert.ok(byId(tree,'reader-paragraph-7'),'subsequent text unlocks only after both confirmations');
assert.equal(progress.getReadingResumeParagraphNumber(grouped,props.checkpointAnswers),7);

// Exercise every real article, including section headings, content notes, media,
// all checkpoint boundaries and full source lists. No catalogue fixtures are substituted.
let notes=0, figures=0;
for(const article of data.lessons) {
  reset();
  props={ ...props, lesson:article };
  const entry=Entry(props);
  assert.equal(entry.type,Reader,article.id+' uses the shared reader');
  assert.equal(entry.props.lesson.id,article.id);
  const count=progress.getInlineQuestionCount(article);
  const paragraphs=article.sections.flatMap(s=>s.paragraphs);
  const articleMedia=media.inlineArticleMedia[article.id]??[];
  const firstParagraphId=progress.getParagraphId(paragraphs[0],1);
  const authoredOpening=articleMedia.find(f=>f.afterParagraphId ? f.afterParagraphId===firstParagraphId : f.afterParagraphCount===1);
  const isAstronomy=article.subcategoryId==='space';
  const usesCoverOpening=isAstronomy && !articleMedia.some(figure=>figure.url===article.imageUrl);
  for(let answered=0;answered<=count;answered++) {
    props={...props,checkpointAnswers:Object.fromEntries(Array.from({length:answered},(_,i)=>[i,article.questions[i].correctIndex]))};
    tree=render();
    if(article.contentNote) {
      assert.ok(nodes(tree).some(n=>n.type==='Text' && n.props.children===article.contentNote));
    }
    const limit=progress.getReadingVisibleParagraphLimit(article,props.checkpointAnswers);
    if (answered === 0) {
      const headings = nodes(tree).filter(n => n.props?.accessibilityRole === 'header').map(n => n.props.children);
      let paragraphStart = 1;
      const expected = [];
      for (const section of article.sections) {
        if (paragraphStart > limit) break;
        expected.push(section.title);
        paragraphStart += section.paragraphs.length;
      }
      assert.deepEqual(headings, expected, article.id + ' starts with the visible section headings');
      if (isAstronomy) {
        const reading = nodes(tree);
        const first = byId(tree, 'reader-paragraph-1');
        const [body, image] = first.props.children.flat(Infinity);
        assert.equal(body.type, 'Text');
        assert.equal(body.props.children, progress.getParagraphText(paragraphs[0]));
        if (authoredOpening || usesCoverOpening) {
          assert.equal(image.type, 'ArticleFigure');
          assert.equal(image.props.figure.url, authoredOpening?.url ?? article.imageUrl);
          assert.equal(image.props.compact, true, 'the first illustration uses the smaller frame');
          assert.ok(reading.indexOf(body) < reading.indexOf(image));
          assert.ok(reading.indexOf(image) < reading.indexOf(byId(tree, 'reader-checkpoint-0')));
        } else {
          assert.ok(!image, 'a cover placed later in the article is not repeated at the opening');
        }
        assert.ok(!reading.some(n=>n.type==='Text' && n.props.children===article.intro), 'the selection intro stays out of the reader');
      }
    }
    for(let number=1;number<=paragraphs.length;number++) {
      assert.equal(Boolean(byId(tree,`reader-paragraph-${number}`)),number<=limit,article.id+' paragraph '+number);
      if(number<=limit) assert.ok(nodes(byId(tree,`reader-paragraph-${number}`)).some(n=>n.type==='Text' && n.props.children===progress.getParagraphText(paragraphs[number-1])));
    }
    assert.equal(Boolean(byId(tree,'reader-finish')),answered===count,article.id+' completion gate');
    const visibleMedia=nodes(tree).filter(n=>n.type==='ArticleFigure').map(n=>({ ...n.props.figure }));
    const expectedMedia=articleMedia.filter(f=>f.afterParagraphId ? paragraphs.slice(0,limit).some((p,i)=>progress.getParagraphId(p,i+1)===f.afterParagraphId) : f.afterParagraphCount<=limit);
    if (usesCoverOpening && !authoredOpening) expectedMedia.unshift({
      url: article.imageUrl, caption: article.imageCaption, credit: article.imageCredit, creditUrl: article.imageCreditUrl,
    });
    assert.deepEqual(visibleMedia,Array.from(expectedMedia,figure=>({ ...figure })),article.id+' inline figures');
  }
  figures+=(media.inlineArticleMedia[article.id]??[]).length;
  if(article.contentNote)notes++;
  const sources=nodes(tree).find(n=>typeof n.type==='function');
  const expectedSources = Array.from(article.sources, item => item.url);
  if (article.imageCreditUrl) expectedSources.push(article.imageCreditUrl);
  assert.deepEqual(nodes(sources.type(sources.props)).filter(n=>n.type==='SourceLink').map(n=>n.props.source.url), expectedSources);
}
assert.ok(data.lessons.length>=45); assert.ok(notes>0); assert.ok(figures>0);
// The eclipse figures land within their newly visible sections, before each next question.
const eclipse = data.lessons.find(article=>article.id==='AST-02');
for (const [answered, paragraph, figureIndex] of [[1,3,0],[2,5,1]]) {
  const answers = Object.fromEntries(eclipse.questions.slice(0,answered).map((q,i)=>[i,q.correctIndex]));
  reset(answers);
  props = { ...props, lesson: eclipse };
  tree = render();
  const image = nodes(byId(tree,`reader-paragraph-${paragraph}`)).find(n=>n.type==='ArticleFigure');
  assert.equal(image.props.figure.url, media.inlineArticleMedia[eclipse.id][figureIndex].url);
  assert.ok(nodes(tree).indexOf(image)<nodes(tree).indexOf(byId(tree,`reader-paragraph-${paragraph+1}`)));
  assert.equal(image.props.compact,false,'later diagrams use the full figure frame');
}
// The two approved Euthyphro questions open at their distinct argument breaks.
reset();
const philosophy = data.lessons.find(article => article.id === 'phi-16');
props = { ...props, lesson: philosophy };
tree = render();
const firstEthicsGate = byId(tree, 'reader-paragraph-4');
assert.ok(byId(firstEthicsGate, 'reader-checkpoint-0'));
assert.ok(!byId(tree, 'reader-paragraph-5'));
tree = openGate(tree);
const fill = nodes(tree).find(node => node.type === 'QuizQuestionRenderer');
assert.equal(fill.props.question.type, 'fill-in-the-blank');
fill.props.onSubmit('option-1');
assert.deepEqual(calls.at(-1), ['answer', 0, 1, 1]);
props = { ...props, checkpointAnswers: { 0: 1 } };
footerAction(render()).onPress();
tree = render();
assert.ok(byId(byId(tree, 'reader-paragraph-7'), 'reader-checkpoint-1'));
assert.ok(!byId(tree, 'reader-paragraph-8'));
tree = openGate(tree);
const choice = nodes(tree).find(node => node.type === 'InlineQuestionCard');
choice.props.onSelectAnswer(2, choice.props.question.correctIndex);
assert.deepEqual(calls.at(-1), ['answer', 1, 2, 2]);
props = { ...props, checkpointAnswers: { 0: 1, 1: 2 } };
footerAction(render()).onPress();
tree = render();
assert.ok(byId(tree, 'reader-paragraph-9'));
assert.ok(byId(tree, 'reader-finish'));

// Completion -> results -> next unlocked lesson uses the existing callback contract.
const lessonPath=compile('src/utils/lessonPath.ts', {
  '../data/lessonPaths': compile('src/data/lessonPaths.ts'),
  './devLessonAccess': compile('src/utils/devLessonAccess.ts'),
});
const nextLesson=lessonPath.getNextPathLesson(lesson,data.lessons,[lesson.id]);
const Results=compile('src/screens/ResultsScreen.tsx',{...imports,'../components/LessonResultChart':{__esModule:true,default:'LessonResultChart'}}).default;
let destination=null;
const resultTree=Results({lesson,score:total,nextLesson,onHome:()=>{},onReadAgain:()=>{},onBrowse:()=>{},onOpenLesson:id=>{destination=id;}});
const pick=byId(resultTree,'lesson-next-action'); assert.ok(pick);pick.props.onPress();
const next=data.lessons.find(l=>l.id===destination);
assert.ok(next && next.id!==lesson.id);
assert.equal(Entry({...props,lesson:next}).type,Reader);
// Last visible paragraph is observed through native scroll/layout callbacks.
reset(); tree=render();
const firstMeasuredParagraph=byId(tree,'reader-paragraph-1');
const firstMeasuredSection=nodes(tree).find(n=>n.type==='View'&&n.props?.onLayout&&n!==firstMeasuredParagraph&&nodes(n).includes(firstMeasuredParagraph));
lay(firstMeasuredSection,100);lay(firstMeasuredParagraph,20);lay(byId(tree,'reader-paragraph-2'),180);
const measuredScroll=nodes(tree).find(n=>n.type==='ScrollView');
measuredScroll.props.onScroll({nativeEvent:{contentOffset:{y:0},layoutMeasurement:{height:200}}});
measuredScroll.props.onScroll({nativeEvent:{contentOffset:{y:150},layoutMeasurement:{height:200}}});
assert.equal(analyticsScrollEvents.at(-1).last_paragraph,2);
const observedCount=analyticsScrollEvents.length;
measuredScroll.props.onScroll({nativeEvent:{contentOffset:{y:0},layoutMeasurement:{height:200}}});
assert.equal(analyticsScrollEvents.length,observedCount,'Scrolling back cannot lower the last-seen paragraph');
// The learner can finish reading, reread and scroll around the checkpoint without
// being interrupted by a question or hearing an opening cue.
reset(); tree=render();
const visibleGate=byId(tree,'reader-checkpoint-0');
const gateParagraph=byId(tree,'reader-paragraph-3');
const gateSection=nodes(tree).find(n=>n.type==='View'&&n.props?.onLayout&&n!==gateParagraph&&nodes(n).includes(gateParagraph));
assert.ok(visibleGate && gateSection);
assert.ok(nodes(visibleGate).some(n=>n.type==='Text' &&
  n.props.children==='Έτοιμος να δοκιμάσεις όσα έμαθες;'));
lay(gateSection,120); lay(gateParagraph,320);
const gateScroll=nodes(tree).find(n=>n.type==='ScrollView');
const cueBefore=openingCues.length, callsBefore=calls.length;
gateScroll.props.onScroll({nativeEvent:{contentOffset:{y:0},layoutMeasurement:{height:260}}});
gateScroll.props.onScroll({nativeEvent:{contentOffset:{y:400},layoutMeasurement:{height:300}}});
gateScroll.props.onScroll({nativeEvent:{contentOffset:{y:0},layoutMeasurement:{height:260}}});
gateScroll.props.onContentSizeChange();
tree=render();
assert.equal(byId(tree,'reader-question-screen'),undefined,'scrolling over a checkpoint must never open questions');
assert.equal(openingCues.length,cueBefore,'scrolling and layout must never play the question sound');
assert.equal(calls.length,callsBefore,'reading and scrolling must not save answers or award progress');
assert.equal(nodes(tree).find(n=>n.type==='ScrollView').props.scrollEnabled,true,
 'reader remains scrollable until the learner deliberately opens questions');
const button=nodes(visibleGate).find(n=>n.type==='ActionButton' &&
  n.props.label==='Έτοιμος για ερωτήσεις →');
assert.ok(button);
button.props.onPress();
tree=render();
assert.ok(byId(tree,'reader-question-screen'),'tapping the button opens the full-screen question');
assert.equal(openingCues.length,cueBefore+1,'the opening cue plays only after the tap');
button.props.onPress(); tree=render();
assert.equal(openingCues.length,cueBefore+1,'double tapping cannot replay the cue');
nodes(tree).find(n=>n.type==='Modal').props.onRequestClose();
assert.deepEqual(calls.at(-1),['back'],'Android hardware Back invokes the existing leave guard');
assert.ok(byId(render(),'reader-question-screen'),'declining the leave warning does not reveal the article');
// An already saved answer must restore the next pending checkpoint, without
// opening its modal or playing a cue until the learner taps the button.
reset({ 0: lesson.questions[0].correctIndex });
tree=render();
const previousCues=openingCues.length;
assert.equal(byId(tree,'reader-question-screen'),undefined,'resume does not automatically open a question');
assert.equal(openingCues.length,previousCues,'resume does not replay an old opening cue');
assert.ok(byId(tree,'reader-checkpoint-1'),'the next question is still available after resume');
tree=openGate(tree);
assert.ok(byId(tree,'reader-modal-question-1'),'manual resume enters the next pending question');
assert.equal(openingCues.length,previousCues+1,'resume plays the cue only on the new tap');
// Three-format lesson pilot on an in-memory copy, preserving published data.
const typedPilot={ ...lesson, questions: lesson.questions.map(q=>({...q})) };
assert.ok(typedPilot.questions.length>=3);
typedPilot.questions[0].presentation={type:'multiple-select',correctIndices:[0,2]};
typedPilot.questions[1].presentation={type:'ordering',items:[
  {id:'first',label:'Πρώτη'}, {id:'second',label:'Δεύτερη'}, {id:'third',label:'Τρίτη'}
],correctOrder:['first','second','third']};
typedPilot.questions[2].presentation={type:'matching',pairs:[
  {leftId:'assembly',leftLabel:'Εκκλησία',rightId:'citizens',rightLabel:'Πολίτες'},
  {leftId:'council',leftLabel:'Βουλή',rightId:'prepare',rightLabel:'Προετοιμασία'}
]};
reset();
props={...props,lesson:typedPilot,typedCheckpointAnswers:{}};
const piloted=[
  [0,'multiple-select',[0,2]],
  [1,'ordering',['third','second','first']],
  [2,'matching',{assembly:'citizens',council:'prepare'}],
];
for(const [index,type,value] of piloted){
 tree=render();
 if (!byId(tree,'reader-question-screen')) tree=openGate(tree);
 const q=nodes(byId(tree,'reader-question-screen')).find(n=>n.type==='QuizQuestionRenderer');
 assert.ok(q,'the '+type+' checkpoint appears after its paragraph');
 assert.equal(q.props.question.type,type);
 assert.equal(q.props.answer,undefined);
 const beforeCalls=calls.length;
 q.props.onSubmit(value);
 const expected=rewardAdapters.projectInteractiveLessonAnswer(typedPilot,index,value);
 assert.equal(calls.length,beforeCalls+1,'confirmed structured answer submits once');
 assert.deepEqual(JSON.parse(JSON.stringify(calls.at(-1))),['answer',index,expected,typedPilot.questions[index].correctIndex,value],
  'typed response and numeric projection reach the existing parent checkpoint callback');
 const typed=rewardAdapters.adaptInteractiveLessonQuestion(typedPilot,index);
 props={...props,
   checkpointAnswers:{...props.checkpointAnswers,[index]:expected},
   typedCheckpointAnswers:{...props.typedCheckpointAnswers,[index]:{questionVersion:typed.version,value}}
 };
 tree=render();
 const restored=nodes(byId(tree,'reader-question-screen')).find(n=>n.type==='QuizQuestionRenderer');
 assert.deepEqual(JSON.parse(JSON.stringify(restored.props.answer)),value,'same typed response restored');
 const advance = footerAction(tree);
 assert.ok(advance && !advance.disabled); advance.onPress();
}
assert.ok(byId(tree,'reader-finish'),'all structured answers unlock the original finish gate');
props={...props,enableReporting:false}; tree=render();
assert.equal(nodes(tree).filter(n=>n.type==='ReportContentButton').length,0,
  'dev pilot never offers real content reporting for synthetic questions');

console.log(`Reader checks passed for ${data.lessons.length} articles: every paragraph/checkpoint boundary, ${notes} content notes, ${figures} inline figures, source retention, text controls, resume, completion, typed-checkpoint pilot and next-lesson routing. Native views mocked.`);
