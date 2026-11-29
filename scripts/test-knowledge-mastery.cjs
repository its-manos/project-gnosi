const {Buffer}=require('node:buffer'),assert=require('node:assert/strict'),{load}=require('./helpers/load-typescript.cjs');
const {buildKnowledgeModel,countRecalledConcepts,scheduleConcept,knowledgeCatalogue,knowledgeById}=load('src/knowledge/model.ts');
const {masteryConcepts}=load('src/knowledge/concepts.ts');
const {parseKnowledgeReviews,mergeKnowledgeReviews,parseKnowledgeSession}=load('src/knowledge/records.ts');
const {emptyDailyDocument}=load('src/utils/dailySyncDocument.ts'),{shiftDateKey,quizFingerprint}=load('src/utils/learningActivity.ts');
const {lessons}=require('./helpers/historical-reading.cjs'),{getAthensDateKey}=load('src/utils/dailyChallenge.ts');
const bank=masteryConcepts.flatMap(c=>c.variants);assert.equal(load('src/quiz/engine.ts').createQuizSession('transfer-bank','review',bank).questions.length,96);
for(const concept of masteryConcepts)for(const id of concept.sourceQuestionIds)assert.ok(knowledgeById.has(id),'known source mapping '+id);
const c=masteryConcepts[0],q=c.variants[0],baseline={date:'2026-10-20'},reviews={};
function add(index,date,correct=true,mode='scheduled',target=reviews){const question=c.variants[index];(target[question.id]??={})[date]={version:question.version,answerIndex:correct?question.content.correctIndex:(question.content.correctIndex+1)%4,at:Date.parse(date+'T12:00:00Z'),mode};}
assert.equal(scheduleConcept(c,undefined,{},'2026-10-31').state,'new');
add(0,'2026-10-21');let state=scheduleConcept(c,baseline,reviews,'2026-10-21');assert.equal(state.successes,1);assert.equal(state.due,'2026-10-24');
add(0,'2026-10-24');add(0,'2026-10-31');state=scheduleConcept(c,baseline,reviews,'2026-10-31');assert.equal(state.successes,1,'same scenario never supplies fresh evidence even on later dates');
add(1,'2026-10-24');add(2,'2026-10-31');state=scheduleConcept(c,baseline,reviews,'2026-10-31');assert.equal(state.state,'mastered');assert.equal(state.due,null,'mastered concept retires from routine reviews');
assert.ok(state.novelIds.includes(c.variants[3].id),'retirement does not require exhausting every question');
const sameDay={};add(0,'2026-10-21',false,'scheduled',sameDay);add(1,'2026-10-21',true,'scheduled',sameDay);state=scheduleConcept(c,baseline,sameDay,'2026-10-21');assert.equal(state.successes,0,'same-concept same-day conflict picks earliest fixed tie, never best answer');assert.equal(state.due,'2026-10-22');
const early={};add(0,'2026-10-21',true,'scheduled',early);add(1,'2026-10-22',true,'scheduled',early);assert.equal(scheduleConcept(c,baseline,early,'2026-10-22').successes,1);add(2,'2026-10-23',false,'scheduled',early);assert.equal(scheduleConcept(c,baseline,early,'2026-10-23').due,'2026-10-24');
const practice={};for(let i=0;i<4;i++)add(i,shiftDateKey('2026-10-21',i*4),true,'practice',practice);assert.equal(scheduleConcept(c,baseline,practice,'2026-11-30').successes,0,'practice never awards mastery');
const weak={};add(0,'2026-10-21',true,'scheduled',weak);assert.equal(scheduleConcept(c,{date:null},weak,'2026-10-21').successes,0,'undated completion needs a dated baseline');
const exhausted={};for(let i=0;i<4;i++)add(i,shiftDateKey('2026-10-21',i*4),false,'scheduled',exhausted);state=scheduleConcept(c,baseline,exhausted,'2026-11-30');assert.equal(state.evidenceStatus,'needs-evidence');assert.equal(state.due,null,'exhaustion waits for editorial evidence, never loops known answers');
const revised=JSON.parse(JSON.stringify(reviews));revised[q.id]['2026-10-21'].version='obsolete';assert.equal(scheduleConcept(c,baseline,revised,'2026-10-31').successes,2,'revised/unknown content is never regraded');
const hard={...c,variants:c.variants.map(q=>({...q,difficulty:'hard'}))},one={};add(0,'2026-10-21',true,'scheduled',one);assert.equal(scheduleConcept(hard,baseline,one,'2026-10-21').due,'2026-10-23');
const lesson=lessons.find(l=>l.id===c.lessonIds[0]),input={completedIds:[lesson.id],activity:{a:{lessonId:lesson.id,at:Date.parse('2026-10-20T12:00:00Z'),wasCompleted:false,correctCount:lesson.questions.length,questionCount:lesson.questions.length,quizKey:quizFingerprint(lesson.questions),missedQuestionIndices:[]}},weeklyReviews:{},knowledgeReviews:{}};
let model=buildKnowledgeModel(input,emptyDailyDocument(),'2026-10-31');assert.equal(model.due.length,1);assert.ok(model.due[0].isAssessment);assert.ok(!lesson.questions.some(q=>q.question===model.due[0].question.prompt));assert.equal(model.recalled,0);
model=buildKnowledgeModel({...input,knowledgeReviews:reviews},emptyDailyDocument(),'2026-10-31');assert.ok(!model.due.some(i=>i.conceptId===c.id));assert.equal(model.concepts.find(x=>x.definition.id===c.id).state,'mastered');
assert.equal(countRecalledConcepts({...input,knowledgeReviews:reviews},emptyDailyDocument(),'2026-10-31'),model.recalled,'Profile and review use the same concept evidence');
const legacyQuestion=knowledgeCatalogue.find(i=>i.topicId==='unit:'+lesson.id&&!i.isAssessment).question;
const oldFacts={[legacyQuestion.id]:Object.fromEntries(['2026-10-21','2026-10-24','2026-10-31'].map(date=>[date,{version:legacyQuestion.version,answerIndex:legacyQuestion.content.correctIndex,at:Date.parse(date+'T12:00:00Z'),mode:'scheduled'}]))};
model=buildKnowledgeModel({...input,knowledgeReviews:oldFacts},emptyDailyDocument(),'2026-10-31');assert.equal(model.recalled,0,'old repeated-answer mastery is archived, not renamed to transfer evidence');
assert.equal(countRecalledConcepts({...input,knowledgeReviews:oldFacts},emptyDailyDocument(),'2026-10-31'),0);
const uncovered=lessons.find(l=>!masteryConcepts.some(c=>c.lessonIds.includes(l.id)));model=buildKnowledgeModel({completedIds:[uncovered.id],activity:{},weeklyReviews:{}},emptyDailyDocument(),'2026-10-31');assert.equal(model.due.length,0);assert.ok(model.topics.find(t=>t.id==='unit:'+uncovered.id).status.includes('χρειάζονται νέες δοκιμές'));
assert.ok(model.practice.length>0,'optional familiar practice remains available');
model=buildKnowledgeModel({...input,activity:{a:{...input.activity.a,quizKey:'obsolete'}}},emptyDailyDocument(),'2026-10-31');assert.equal(model.due.length,0,'obsolete lesson evidence is not silently reseeded');
model=buildKnowledgeModel({completedIds:lessons.map(l=>l.id),activity:{},weeklyReviews:{}},emptyDailyDocument(),'2026-10-31');assert.equal(model.due.length,24);assert.equal(new Set(model.due.map(i=>i.conceptId)).size,24);
assert.equal(new Set(knowledgeCatalogue.map(i=>i.question.id)).size,knowledgeCatalogue.length);assert.equal(masteryConcepts.length,24);assert.equal(masteryConcepts.reduce((n,c)=>n+c.variants.length,0),96);
for(const c of masteryConcepts){const l=lessons.find(l=>l.id===c.lessonIds[0]);assert.equal(c.variants.length,4);assert.equal(new Set(c.variants.map(q=>q.prompt)).size,4);for(const [i,q] of c.variants.entries()){if(l.sections)assert.ok(l.sections[c.teachingSections[i]]);assert.equal(q.conceptIds[0],c.id);assert.equal(q.content.answers.length,4);assert.equal(new Set(q.content.answers).size,4);assert.ok(q.sources.every(s=>s.url.startsWith('https://')));assert.ok(!lessons.some(l=>l.questions.some(old=>old.question===q.prompt)),'scenario is not a copied lesson prompt');}}
const f=date=>({version:q.version,answerIndex:q.content.correctIndex,at:Date.parse(date+'T12:00:00Z'),mode:'scheduled'});let history={};for(let i=0;i<60;i++){const date=shiftDateKey('2026-08-01',i);history=mergeKnowledgeReviews(history,{[q.id]:{[date]:f(date)}});}assert.equal(Object.keys(history[q.id]).length,32);
const a={[q.id]:{'2026-10-30':f('2026-10-30')}},b={[q.id]:{'2026-10-31':f('2026-10-31')}};assert.deepEqual(mergeKnowledgeReviews(a,b),mergeKnowledgeReviews(b,a));assert.deepEqual(mergeKnowledgeReviews(mergeKnowledgeReviews(a,b),history),mergeKnowledgeReviews(a,mergeKnowledgeReviews(b,history)));
assert.throws(()=>parseKnowledgeReviews({[q.id]:{'2026-10-31':f('2026-10-30')}}));assert.throws(()=>parseKnowledgeReviews(JSON.parse('{"__proto__":{}}')));assert.throws(()=>parseKnowledgeSession({}));
assert.equal(getAthensDateKey(new Date('2026-10-24T21:30:00Z')),'2026-10-25');assert.equal(getAthensDateKey(new Date('2026-10-25T21:30:00Z')),'2026-10-25');assert.equal(shiftDateKey('2026-10-25',1),'2026-10-26');
// Server-side save_learning_sync rejects a complete payload over 2 MiB.
// Do NOT replace that bound with the catalogue-wide 32-record worst case:
// 32 historical facts for every lesson and daily question is syntactically
// valid but can exceed the server cap as the curriculum expands.
const SYNC_PAYLOAD_LIMIT = 2 * 1024 * 1024;
function reviewHistoryFor(question, count) {
  return Object.fromEntries(Array.from({ length: count }, (_, i) => {
    const date = shiftDateKey('2026-09-01', i);
    return [date, {
      version: question.version,
      answerIndex: question.content.correctIndex,
      at: Date.parse(`${date}T12:00:00Z`),
      mode: 'scheduled',
    }];
  }));
}
// A generous mixed-history stress case: 32 dates on every authored transfer
// scenario and four dates on every ordinary lesson/daily question. Enforce
// headroom for the rest of a user's sync document, not merely < 2 MiB.
const mixed = Object.fromEntries(knowledgeCatalogue.map(({ question, isAssessment }) =>
  [question.id, reviewHistoryFor(question, isAssessment ? 32 : 4)]));
const mixedBytes = Buffer.byteLength(JSON.stringify(mixed));
assert.ok(mixedBytes < SYNC_PAYLOAD_LIMIT / 2,
  `mixed review history leaves insufficient sync headroom: ${mixedBytes} bytes`);
assert.equal(Object.keys(parseKnowledgeReviews(mixed)).length, knowledgeCatalogue.length);

// Explicitly monitor the real edge case rather than hiding it by increasing
// the limit or loosening the retention policy. Production still needs a
// separate compaction/sync-size strategy before this maximum is supportable.
const maximum = Object.fromEntries(knowledgeCatalogue.map(({ question }) =>
  [question.id, reviewHistoryFor(question, 32)]));
const maximumBytes = Buffer.byteLength(JSON.stringify(maximum));
assert.ok(maximumBytes >= mixedBytes);
assert.equal(Object.keys(parseKnowledgeReviews(maximum)).length, knowledgeCatalogue.length);
assert.ok(knowledgeById.size > 500);
console.log(`Knowledge review sizes: mixed ${mixedBytes} B; catalogue-wide 32/date maximum ${maximumBytes} B; server payload cap ${SYNC_PAYLOAD_LIMIT} B.`);
if (maximumBytes >= SYNC_PAYLOAD_LIMIT) console.warn('KNOWN LIMITATION: maximum review history exceeds the server sync cap; do not treat this synthetic scenario as supported.');
console.log('Concept mastery passed: 96 distinct sourced scenarios / 24 concepts, spaced diverse evidence, one concept/day, no repeated/practice credit, retirement, wrong/early/exhausted/legacy/version-safe states, curriculum links, bounded mixed-history budget, worst-case size reporting and Athens DST.');
