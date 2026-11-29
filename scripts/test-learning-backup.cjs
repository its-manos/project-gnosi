/* global __dirname */
// Mocked API/UI + real merge/validation logic. No live account or network writes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const root=path.join(__dirname,'..');
// Load the growing curriculum without a manually maintained import list.
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
function compile(file,imports={}) {
 const mod={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,console,Intl,require:id=>{if(id in imports)return imports[id];throw Error(id);}});
 return mod.exports;
}
const data=require(root+'/src/data/lessons.ts');
const history=require(root+'/src/data/lessonHistory.ts');
const progress=compile('src/utils/lessonProgress.ts');
// Use the actual quiz fingerprint so rewritten articles accept this current attempt.
const activity=compile('src/utils/learningActivity.ts',{'./dailyChallenge':{getAthensDateKey:()=> '2026-10-30'}});
const quizEngine=compile('src/quiz/engine.ts');
const adapters=compile('src/quiz/adapters.ts', {'./engine':quizEngine});
const util=compile('src/utils/learningBackup.ts',{'../quiz/engine':quizEngine,'../quiz/adapters':adapters,'../data/lessonHistory':history,'./lessonProgress':progress,'./learningActivity':activity});
const plain=x=>JSON.parse(JSON.stringify(x));
const a=data.lessons[0],b=data.lessons[1],c=data.lessons[2];
const empty=()=>({schemaVersion:1,completedIds:[],savedIds:[],attempts:{}});
const attempt=(n,time=100,replay=false)=>({quizKey:activity.quizFingerprint(a.questions),checkpointAnswers:Object.fromEntries(Array.from({length:n},(_,i)=>[i,a.questions[i].correctIndex])),
 ...(n>1?{typedCheckpointAnswers:{1:{questionVersion:adapters.adaptInteractiveLessonQuestion(a,1).version,value:[...a.questions[1].presentation.correctIndices]}}}:{}),
 score:999,updatedAt:time,replayOfCompletedLesson:replay});
const local={...empty(),completedIds:[b.id],savedIds:[a.id],attempts:{[a.id]:attempt(2)}};
const cloud={...empty(),completedIds:[c.id],savedIds:[b.id],attempts:{[a.id]:attempt(1,200)}};
const merged=util.mergeLearningBackups(local,cloud);
assert.deepEqual(plain(merged.completedIds),[b.id,c.id].sort());assert.deepEqual(plain(merged.savedIds),[a.id,b.id].sort());
assert.equal(merged.attempts[a.id].score,2);assert.equal(Object.keys(merged.attempts[a.id].checkpointAnswers).length,2);
assert.deepEqual(plain(util.mergeLearningBackups(merged,cloud)),plain(merged),'Retry is idempotent.');
assert.throws(()=>util.parseLearningBackup({...empty(),schemaVersion:2}));
assert.throws(()=>util.parseLearningBackup({...empty(),savedIds:'bad'}));
assert.throws(()=>util.parseLearningBackup({...empty(),attempts:{[a.id]:{...attempt(1),checkpointAnswers:{0:99}}}}));
assert.throws(()=>util.parseLearningBackup({...empty(),savedIds:['newer-catalogue-id']}));
assert.deepEqual(plain(util.parseLearningBackup({...empty(),savedIds:[a.id,a.id]}).savedIds),[a.id]);
assert.ok(!util.mergeLearningBackups(local,{...empty(),completedIds:[a.id]}).attempts[a.id]);
assert.ok(util.mergeLearningBackups({...empty(),completedIds:[a.id],attempts:{[a.id]:attempt(1,100,true)}},empty()).attempts[a.id]);
assert.ok(util.mergeLearningBackups({...empty(),completedIds:[a.id],attempts:{[a.id]:attempt(1,100,true)}},{...empty(),attempts:{[a.id]:attempt(2,200)}}).attempts[a.id].replayOfCompletedLesson);
let uid='user-a',row=null,rpcCalls=[],readCount=0,conflict=false;
const client={auth:{getSession:async()=>({data:{session:uid?{user:{id:uid}}:null}})},
 from(table){assert.equal(table,'learning_backups');return {select:()=>({eq:(field,id)=>{assert.equal(field,'user_id');assert.equal(id,'user-a');return {maybeSingle:async()=>{readCount++;return {data:row};}};}})};},
 rpc:async(name,args)=>{assert.equal(name,'save_learning_backup');rpcCalls.push(args);return conflict?{error:{code:'40001'}}:{};}};
const api=compile('src/lib/learningBackup.ts',{'../utils/learningBackup':util});
let slots=[],cursor=0,effect;
const react={useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},useRef:initial=>{const i=cursor++;return slots[i]??={current:initial};},useEffect:fn=>{effect??=fn;}};
const jsx=(type,props)=>({type,props});
const native={Text:'Text',View:'View',ActivityIndicator:'Spinner',StyleSheet:{create:s=>s}};
const Panel=compile('src/components/CloudBackupPanel.tsx',{react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-native':native,'./ActionButton':{__esModule:true,default:'Button'},'../lib/supabase':{supabase:client},'../lib/learningBackup':api,'../utils/learningBackup':util,'../theme':{colors:{}}}).default;
let restored=[],busy=[];
const render=()=>{cursor=0;return Panel({userId:'user-a',deviceBackup:local,onRestoreBackup:async p=>restored.push(p),onBusyChange:v=>busy.push(v)});};
const nodes=t=>t&&typeof t==='object'?[t,...[t.props?.children].flat(Infinity).flatMap(nodes)]:[];
const button=(t,label)=>{const n=nodes(t).find(n=>n.type==='Button'&&n.props.label===label);assert.ok(n,label);return n;};
const flush=async()=>{for(let i=0;i<40;i++)await Promise.resolve();};
(async()=>{
 assert.equal(await api.readAccountBackup(client,'user-a'),null);
 uid='user-b';await assert.rejects(api.saveAccountBackup(client,'user-a',local,0));assert.equal(rpcCalls.length,0);uid='user-a';
 row={user_id:'wrong-user',payload:cloud,revision:1,updated_at:'2026-10-30T12:00:00Z'};await assert.rejects(api.readAccountBackup(client,'user-a'));
 row=null;let tree=render();const cleanup=effect();const before=readCount;await flush();assert.equal(readCount,before,'No automatic transfer on mount.');
 button(tree,'Προεπισκόπηση αποθήκευσης στον λογαριασμό').props.onPress();await flush();tree=render();assert.equal(rpcCalls.length,0,'Preview does not save.');
 const confirm=button(tree,'Επιβεβαίωση αποθήκευσης');confirm.props.onPress();confirm.props.onPress();await flush();tree=render();assert.equal(rpcCalls.length,1);assert.equal(rpcCalls[0].p_user_id,'user-a');assert.equal(rpcCalls[0].p_expected_revision,0);
 row={user_id:'user-a',payload:cloud,revision:3,updated_at:'2026-10-30T12:00:00Z'};
 button(tree,'Προεπισκόπηση επαναφοράς στη συσκευή').props.onPress();await flush();tree=render();assert.equal(restored.length,0);
 button(tree,'Ακύρωση μεταφοράς').props.onPress();tree=render();assert.equal(restored.length,0);
 button(tree,'Προεπισκόπηση επαναφοράς στη συσκευή').props.onPress();await flush();tree=render();button(tree,'Επιβεβαίωση επαναφοράς').props.onPress();await flush();tree=render();assert.deepEqual(plain(restored[0]),plain(merged));
 button(tree,'Προεπισκόπηση αποθήκευσης στον λογαριασμό').props.onPress();await flush();tree=render();conflict=true;button(tree,'Επιβεβαίωση αποθήκευσης').props.onPress();await flush();tree=render();assert.ok(JSON.stringify(tree).includes('άλλη συσκευή'));conflict=false;
 button(tree,'Προεπισκόπηση επαναφοράς στη συσκευή').props.onPress();await flush();tree=render();uid='user-b';button(tree,'Επιβεβαίωση επαναφοράς').props.onPress();await flush();tree=render();assert.equal(restored.length,1,'Account change cannot apply previous account data.');uid='user-a';
 row={...row,payload:{schemaVersion:99}};button(tree,'Προεπισκόπηση επαναφοράς στη συσκευή').props.onPress();await flush();tree=render();assert.ok(JSON.stringify(tree).includes('μη έγκυρα'));assert.equal(restored.length,1);
 cleanup();assert.equal(busy.at(-1),false);
 console.log('Learning backup checks passed: schema validation, additive/idempotent merge, whole-attempt selection, score recomputation, replay, explicit previews/cancel, double taps, account changes, revision conflicts, malformed data. Local persistence is covered by test-automatic-sync.cjs. API/native views mocked.');
})().catch(error=>{console.error(error);process.exitCode=1;});
