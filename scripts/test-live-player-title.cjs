const assert=require('node:assert/strict'),{load}=require('./helpers/load-typescript.cjs');
const {LearningStore}=load('src/state/LearningStore.ts'),{DailyStore}=load('src/state/DailyStore.ts');
const {lessons}=load('src/data/lessons.ts'),{questions}=load('src/data/questions.ts');
const disk=()=>{const map=new Map();return{getItem:async k=>map.get(k)??null,setItem:async(k,v)=>map.set(k,v)};};
const storage=disk(),learning=new LearningStore('fresh-account',storage),daily=new DailyStore('fresh-account',storage);
let memoIndex=0,memos=[],latest,renderCount=0;
const useKnowledgeProfile=load('src/hooks/useKnowledgeProfile.ts',{
 react:{useMemo:(calculate,deps)=>{const i=memoIndex++;if(!memos[i]||deps.some((v,j)=>v!==memos[i].deps[j]))memos[i]={deps,value:calculate()};return memos[i].value;}},
 '../state/LearningSession':{useLearningDataSnapshot:()=>learning.getDataSnapshot(),useDailyDataSnapshot:()=>daily.getDataSnapshot()},
 './useAthensDate':{useAthensDate:()=> '2026-10-31'}
}).useKnowledgeProfile;
const {playerTitle}=load('src/gamification/rules.ts');
// Probe the same hook the Profile, Home and Results screens use.
const render=()=>{memoIndex=0;renderCount++;const {profile,ready}=useKnowledgeProfile();latest=ready?playerTitle(profile.level):undefined;};
const title=()=>latest;
const unsubscribe=[learning.subscribe(render),daily.subscribe(render)];
(async()=>{
 render();assert.equal(title(),undefined,'no stale title before hydration');
 await learning.start();await daily.start();
 assert.equal(title(),'Αρχάριος');
 const lesson=lessons[0],answers=Object.fromEntries(lesson.questions.map((q,i)=>[i,q.correctIndex]));
 learning.complete(lesson.id,{id:'first',answers});
 assert.equal(title(),'Αρχάριος');
 const before=renderCount,selected=questions.slice(0,7);
 daily.commitRecord({dateKey:'2026-10-31',started:true,completed:true,currentIndex:6,questionIds:selected.map(q=>q.id),answers:Object.fromEntries(selected.map((q,i)=>[i,q.correctIndex]))},undefined);
 assert.ok(renderCount>before,'local daily reward synchronously notifies subscribers');
 assert.equal(title(),'Μαθητευόμενος','title updates before storage flush or app restart');
 // Existing credits arriving from another device/import update the same mounted hook.
 const credits=Object.fromEntries(Array.from({length:10},(_,i)=>[`day:2026-10-${String(i+1).padStart(2,'0')}`,220]));
 await daily.importGuest({schemaVersion:1,clock:0,preferences:null,days:{},rewards:credits});
 assert.equal(title(),'Εξερευνητής');
 const total=learning.getSnapshot().rewards;learning.complete(lesson.id,{id:'replay',answers});
 assert.equal(title(),'Εξερευνητής');assert.deepEqual(learning.getSnapshot().rewards,total);
 console.log('Live title passed: fresh-account hydration, real learning/daily store notifications, level 1→2 and 5 title transitions without restart, import updates and replay stability.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{unsubscribe.forEach(fn=>fn());learning.stop();daily.stop();});
