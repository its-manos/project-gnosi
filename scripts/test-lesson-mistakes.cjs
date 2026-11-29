/* global __dirname */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const cache=new Map(),stores=[];
function compile(file,overrides={}){
 if(!Object.keys(overrides).length&&cache.has(file))return cache.get(file);
 const m={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText;
 vm.runInNewContext(code,{module:m,exports:m.exports,console,Intl,Date,setTimeout,clearTimeout,__DEV__:true,require:id=>{
  if(id in overrides)return overrides[id];
  if(id.startsWith('.')){const target=path.normalize(path.join(path.dirname(file),id));return compile(fs.existsSync(path.join(__dirname,'..',target+'.ts'))?target+'.ts':target+'.tsx');}
  throw Error(id);
 }});
 if(!Object.keys(overrides).length)cache.set(file,m.exports);return m.exports;
}
const data=compile('src/data/lessons.ts'),activity=compile('src/utils/learningActivity.ts'),reviewUtil=compile('src/utils/lessonReview.ts'),{LearningStore}=compile('src/state/LearningStore.ts');
const lesson=data.lessons.find(l=>l.id==='astronomy-introduction');
assert.equal(lesson.questions.length,4,'unlocked 4-question mistakes fixture');
const plain=x=>JSON.parse(JSON.stringify(x));
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};
function disk(){const map=new Map([['@gnosi/sync-device-id','phone']]);return{map,getItem:async k=>map.get(k)??null,setItem:async(k,v)=>{map.set(k,v);}};}
function harness(store){
 let slots=[],cursor=0,deps=[],effects=[];
 const react={useMemo:fn=>fn(),useRef:init=>{const i=cursor++;if(!(i in slots))slots[i]={current:init};return slots[i];},useState:init=>{const i=cursor++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return[slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},useEffect:(fn,d)=>{const i=cursor++;if(!deps[i]||d.some((v,j)=>v!==deps[i][j])){deps[i]=d;effects.push(fn);}}};
 const hook=compile('src/hooks/useLearningApp.ts',{react,'../data/lessons':data,'../state/LearningSession':{useLearningSession:()=>({store}),useLearningSnapshot:()=>store.getSnapshot()}}).useLearningApp;
 return()=>{cursor=0;const result=hook();const next=effects;effects=[];next.forEach(fn=>fn());return result;};
}
(async()=>{
 const storage=disk(),store=new LearningStore(null,storage);stores.push(store);await store.start();
 const render=harness(store);let app=render();app.setScreen('saved');app=render();app.openLesson(lesson.id);app=render();assert.equal(app.screen,'lesson');assert.equal(app.lessonBackScreen,'saved','reader remembers entry from saved lessons');
 for(let i=0;i<4;i++){const correct=lesson.questions[i].correctIndex;app.answerCheckpoint(i,[1,3].includes(i)?(correct+1)%4:correct,correct);app=render();}
 app.finishInlineLesson();await flush();app=render();assert.equal(app.screen,'results');assert.equal(app.score,2);assert.equal(app.review.status,'available');assert.deepEqual(plain(app.review.indices),[1,3]);
 const original=plain(store.getSnapshot().activity);assert.deepEqual(Object.values(original)[0].missedQuestionIndices,[1,3]);
 app.startMistakeReview();app=render();assert.equal(app.screen,'review');assert.deepEqual(plain(app.reviewIndices),[1,3]);
 app.answerReview((lesson.questions[1].correctIndex+1)%4);app=render();app.nextReviewQuestion();app=render();assert.equal(app.reviewIndex,0,'wrong answer cannot advance');
 app.retryReviewQuestion();app=render();assert.equal(app.reviewAnswer,null);
 app.answerReview(lesson.questions[1].correctIndex);app=render();const staleNext=app.nextReviewQuestion;staleNext();staleNext();app=render();assert.equal(app.reviewIndex,1,'duplicate Next must not skip a question');
 app.answerReview(lesson.questions[3].correctIndex);app=render();app.nextReviewQuestion();app=render();assert.equal(app.reviewIndex,2);app.endMistakeReview();app=render();assert.equal(app.screen,'results');assert.equal(app.practiceComplete,true);assert.equal(app.score,2);
 assert.deepEqual(plain(store.getSnapshot().activity),original,'focused practice never changes history or replay counts');
 assert.equal(activity.activitySummary(store.getSnapshot().activity,[lesson.id],[],'2100-01-01').questions,4,'review answers must not inflate accuracy denominator');
 const restart=new LearningStore(null,storage);stores.push(restart);await restart.start();const reopen=harness(restart);let returned=reopen();returned.openLesson(lesson.id);returned=reopen();assert.equal(returned.screen,'results');assert.equal(returned.resultMode,'returning');assert.deepEqual(plain(returned.review.indices),[1,3]);
 returned.startMistakeReview();returned=reopen();returned.endMistakeReview();returned=reopen();assert.equal(returned.practiceComplete,false,'leaving an incomplete drill must not claim mastery');
 returned.restartLesson();returned=reopen();assert.equal(returned.screen,'lesson');assert.equal(Object.keys(returned.checkpointAnswers).length,0,'full replay still starts all checkpoints');

 const key=Object.keys(original)[0],old={...original[key]};delete old.missedQuestionIndices;
 assert.equal(reviewUtil.lessonReview(lesson,{[key]:old}).status,'missing-details');
 assert.equal(reviewUtil.lessonReview(lesson,{}).status,'no-result');
 const changed={...original[key],quizKey:'q_changed'};assert.equal(reviewUtil.lessonReview(lesson,{[key]:changed}).status,'changed');
 const perfect={...original[key],correctCount:4,missedQuestionIndices:[]};assert.equal(reviewUtil.lessonReview(lesson,{[key]:perfect}).status,'perfect');
 assert.deepEqual(plain(activity.mergeCompletionEvents({[key]:old},original)),original);
 assert.deepEqual(plain(activity.mergeCompletionEvents(original,{[key]:old})),original,'old writer cannot strip details on merge');
 assert.throws(()=>activity.parseCompletionEvents({[key]:{...original[key],missedQuestionIndices:[3,1]}}));
 assert.throws(()=>activity.parseCompletionEvents({[key]:{...original[key],missedQuestionIndices:[1,1]}}));
 assert.throws(()=>activity.parseCompletionEvents({[key]:{...original[key],missedQuestionIndices:[1]}}));

 // The real screens expose separate actions and branch correctly on feedback.
 const jsx=(type,props)=>({type,props});
 const components=['AppBackground','ProgressTrack','ReportContentButton','ActionButton','AppHeader','AnswerOption','QuizQuestionRenderer'];
 const natives={
  'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'Fragment'},
  'react-native':{Pressable:'Pressable',ScrollView:'ScrollView',View:'View',Text:'Text',
   StyleSheet:{create:x=>x},useWindowDimensions:()=>({height:852,fontScale:1})},
  '../components/HomeMotion':{MotionView:'MotionView'},
  '../components/ProgressMotion':{ProgressBarFill:'ProgressBarFill'},
  '../components/ProfileSectionHeader':{__esModule:true,default:'ProfileSectionHeader',profileSectionLayout:{horizontal:18,top:8,below:13}},
  '../components/AtlasContinueCard':{__esModule:true,default:'AtlasContinueCard',atlasContinueStyles:{}},
  '../hooks/useKnowledgeProfile':{useKnowledgeProfile:()=>({profile:{level:1,required:200,earned:0,totalXP:0},ready:true})},
  ...Object.fromEntries(components.map(name=>['../components/'+name,{__esModule:true,default:name}])),
 };
 const Results=compile('src/screens/ResultsScreen.tsx',natives).default,Drill=compile('src/screens/ReviewMistakesScreen.tsx',natives).default;
 const nodes=t=>t&&typeof t==='object'?[t,...[t.props?.children].flat(Infinity).flatMap(nodes)]:[];
 const props={lesson,score:2,review:reviewUtil.lessonReview(lesson,original),onReviewMistakes(){},onReadAgain(){},onHome(){},onOpenLesson(){},onBrowse(){}};
 const action=(tree,id)=>nodes(tree).find(node=>node.props?.testID===id);
 let tree=Results(props);
 assert.equal(action(tree,'lesson-practice-action').props.accessibilityLabel,'Εξάσκηση στα λάθη (2)');
 assert.equal(action(tree,'lesson-practice-action').props.onPress,props.onReviewMistakes);
 assert.equal(action(tree,'lesson-replay-action').props.onPress,props.onReadAgain);
 tree=Results({...props,review:reviewUtil.lessonReview(lesson,{[key]:perfect})});
 assert.equal(action(tree,'lesson-practice-action'),undefined);
 assert.ok(action(tree,'lesson-replay-action'));
 const drillProps={lesson,indices:[1,3],index:0,selected:null,onChoose(){},onRetry(){},onNext(){},onBack(){}};
 tree=Drill(drillProps);assert.equal(nodes(tree).filter(n=>n.type==='AnswerOption').length,4);
 tree=Drill({...drillProps,selected:(lesson.questions[1].correctIndex+1)%4});assert.equal(nodes(tree).find(n=>n.props?.label==='Δοκίμασε ξανά').props.onPress,drillProps.onRetry);
 tree=Drill({...drillProps,selected:lesson.questions[1].correctIndex});assert.equal(nodes(tree).find(n=>n.props?.label==='Επόμενη ερώτηση').props.onPress,drillProps.onNext);
 tree=Drill({...drillProps,index:2});assert.equal(nodes(tree).filter(n=>n.type==='AnswerOption').length,0);

 const typedLesson=data.lessons.find(l=>l.id==='ancient-athens');
 const typedIndex=typedLesson.questions.findIndex(q=>q.presentation?.type==='multiple-select');
 const authored=typedLesson.questions[typedIndex], correctSet=[...authored.presentation.correctIndices].reverse();
 assert.ok(correctSet.length>1);
 const partial=correctSet.slice(1);
 const typedStore=new LearningStore(null,disk());stores.push(typedStore);await typedStore.start();
 const answers=Object.fromEntries(typedLesson.questions.map((q,i)=>[i,i===typedIndex?(q.correctIndex+1)%q.answers.length:q.correctIndex]));
 typedStore.complete(typedLesson.id,{id:'typed_mistake',answers});
 const renderTyped=harness(typedStore);
 let typedApp=renderTyped();
 typedApp.openLesson(typedLesson.id);typedApp=renderTyped();
 assert.equal(typedApp.screen,'results');
 typedApp.startMistakeReview();typedApp=renderTyped();
 assert.deepEqual(plain(typedApp.reviewIndices),[typedIndex]);
 const renderTypedDrill=()=>Drill({...drillProps,lesson:typedLesson,indices:typedApp.reviewIndices,
   index:typedApp.reviewIndex,selected:typedApp.reviewAnswer,onChoose:typedApp.answerReview,onRetry:typedApp.retryReviewQuestion,onNext:typedApp.nextReviewQuestion});
 let card=nodes(renderTypedDrill()).find(n=>n.type==='QuizQuestionRenderer');
 assert.equal(card.props.question.type,'multiple-select');
 card.props.onSubmit(authored.correctIndex);typedApp=renderTyped();
 assert.equal(typedApp.reviewAnswer,null,'a compatibility slot cannot answer a typed drill');
 card.props.onSubmit(partial);typedApp=renderTyped();
 assert.deepEqual(plain(typedApp.reviewAnswer),partial);
 assert.ok(nodes(renderTypedDrill()).some(n=>n.props?.label==='Δοκίμασε ξανά'));
 typedApp.nextReviewQuestion();typedApp=renderTyped();
 assert.equal(typedApp.reviewIndex,0,'a partial set cannot advance');
 typedApp.retryReviewQuestion();typedApp=renderTyped();
 card=nodes(renderTypedDrill()).find(n=>n.type==='QuizQuestionRenderer');
 assert.equal(card.props.answer,undefined);
 card.props.onSubmit(correctSet);typedApp=renderTyped();
 assert.ok(nodes(renderTypedDrill()).some(n=>n.props?.label==='Ολοκλήρωση εξάσκησης'));
 typedApp.nextReviewQuestion();typedApp=renderTyped();
 assert.equal(typedApp.reviewIndex,1);
 const typedRecord=Object.values(typedStore.getSnapshot().mistakes)[0];
 assert.deepEqual(plain(typedRecord.wrong.value),partial);
 assert.ok(typedRecord.correctAt>typedRecord.wrong.at);
 console.log('Lesson mistake checks passed: missed-only drill, correct-before-advance, duplicate Next guard, unchanged original score/activity, restart/reopen persistence, full-replay choice, legacy/changed-quiz handling, richer-record sync merge and actual results/drill screen controls. Native views mocked.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>stores.forEach(s=>s.stop()));
