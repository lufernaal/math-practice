import test from 'node:test';
import assert from 'node:assert/strict';
import {empty4,store4,addQueue,acceptAck,checkAck,capability,send4,syntheticBatch,verifyBatch,parseNodes,buildRegistry,beginSession,presentSelection,commitAttempt,eventRow,RECORD_VERSION,POLICY_VERSION,MAX_QUEUE} from '../../../engine/m4-model.js';
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)}};
const config={endpoint:'https://script.google.com/macros/s/SYNTHETIC/exec',key:'a'.repeat(64)};
const now=1700000001000;
const nodes=[{node_id:'A',strand:'arithmetic',level:1,response_kind:'math'},{node_id:'B',strand:'reasoning',level:1,response_kind:'text'}];
const gen=(id,nodeId,responseKind)=>({id,nodeId,version:'1',gradingRuleVersion:'1',families:['f1','f2'],requiredFamilies:['f1'],generate:(rng,{family})=>({family,parameters:{n:3},prompt:'Synthetic prompt',latex:responseKind==='math'?'2+2':'',responseKind,expected:{v:'4'}}),grade:()=>({result:'correct',errorTags:[]})});
const gens=[gen('g.a','A','math'),gen('g.b','B','text')];
// Contract stub deliberately independent of not-yet-merged planner. Run real planner/browser in integration.
const fakePlanner={createPlacement:()=>({version:POLICY_VERSION,step:0,evidence:[]}),selectNext(s){if(s.step>=2)return{state:s,next:{kind:'complete',classifications:{firstPassOnly:true,outstandingReview:1}}};const n=nodes[s.step];return{state:{...s,selection:n.node_id},next:{kind:'item',nodeId:n.node_id,generatorId:gens[s.step].id,family:'f1',strand:n.strand,selectionReason:n.strand+':survey-middle',followupOf:null,confidenceRequested:s.step===1}}},recordEvidence(s,e){if(s.selection!==e.nodeId)throw Error('wrong selection');return {...s,step:s.step+1,evidence:[...s.evidence,e]}}};
function ackFor(e,op='write'){return{ok:true,version:RECORD_VERSION,op,environment:e.environment,kind:e.kind,id:e.row[0],count:1,duplicate:op==='verify',literal:true};}
function started(){const storage=mem(),st=store4(storage,'test');const x=beginSession(fakePlanner.createPlacement(),'content-test',now,'test-build');st.commit(s=>{s.session=x.session;addQueue(s,x.record)});return{storage,st};}
function present(st){const x=presentSelection(st.get().session,fakePlanner,gens,nodes,()=>0.5,now);st.commit(s=>{s.session.planner=x.planner;s.session.current=x.current});return x;}
test('CSV quoted fields, registry and required facets',()=>{
 const a=parseNodes('node_id,strand,level,response_kind,objective\r\nA,arithmetic,1,math,"a,b and ""quote"""\r\nB,reasoning,2,text,"two\nlines"\r\n');
 assert.equal(a[0].objective,'a,b and "quote"');assert.equal(a[1].objective,'two\nlines');assert.equal(a[1].level,2);
 assert.deepEqual(buildRegistry(a,gens).A,[{generatorId:'g.a',families:['f1','f2'],requiredFamilies:['f1']}]);
 assert.throws(()=>buildRegistry(a,[{...gens[0],requiredFamilies:['not-registered']}]));
 assert.throws(()=>buildRegistry(a,[gens[0],gens[0]]));
});
test('M4 synthetic batch isolated by environment and IDs; all types present',()=>{
 const batch=syntheticBatch(now);assert.equal(batch.length,4);assert.deepEqual(batch.map(e=>e.kind),['session','attempt','attempt','event']);assert.ok(batch.every(e=>e.environment==='test'));assert.ok(batch[1].row[0].startsWith('probe4-'));assert.ok(batch[2].row[10].includes('日本語'));
 const s=empty4();addQueue(s,...batch);assert.equal(s.queue.length,4);assert.throws(()=>addQueue(s,batch[0]));
});
test('queue atomic persistence, reload and acknowledgement binding',()=>{
 const storage=mem(),st=store4(storage,'test'),batch=syntheticBatch(now);st.commit(s=>addQueue(s,...batch));const reopened=store4(storage,'test');assert.deepEqual(reopened.get().queue,batch);
 const e=batch[0];for(const patch of [{ok:false},{environment:'production'},{kind:'event'},{id:'other'},{version:'bad'},{op:'verify'},{literal:false},{duplicate:null}])assert.throws(()=>acceptAck(reopened,e,{...ackFor(e),...patch}));assert.equal(reopened.get().queue.length,4);
 acceptAck(reopened,e,ackFor(e));assert.equal(reopened.get().queue.length,3);
});
test('queue limit rejects additions without partial local persistence',()=>{
 const st=store4(mem(),'test');for(let i=0;i<MAX_QUEUE/4;i++)st.commit(s=>addQueue(s,...syntheticBatch(now+i)));assert.equal(st.get().queue.length,MAX_QUEUE);assert.throws(()=>st.commit(s=>addQueue(s,...syntheticBatch(now))));assert.equal(st.get().queue.length,MAX_QUEUE);
});
test('selected item and draft survive JSON round-trip; family contract enforced',()=>{
 const {st,storage}=started();const x=present(st);st.commit(s=>Object.assign(s.session.current,{answer:'4',work:'partial',confidence:null,modality:'paper',active:300,interruptions:2}));
 const reopened=store4(storage,'test');assert.equal(reopened.get().session.current.id,x.current.id);assert.equal(reopened.get().session.current.work,'partial');assert.throws(()=>presentSelection(reopened.get().session,fakePlanner,gens,nodes));
 const clean=started().st;assert.throws(()=>presentSelection(clean.get().session,fakePlanner,[{...gens[0],generate:()=>({...x.current.item,family:'wrong'})},gens[1]],nodes));
});
test('atomic evidence and immutable row before next selection, both answer kinds',()=>{
 const {st,storage}=started();present(st);st.commit(s=>Object.assign(s.session.current,{answer:'4',work:"'=1+1",modality:'paper',active:750,interruptions:1}));const e=commitAttempt(st,fakePlanner,{result:'correct',errorTags:[]},now+1000);
 assert.equal(e.row.length,25);assert.equal(JSON.parse(e.row[8]).plannerBuild,'test-build');assert.equal(e.row[11],"'=1+1");assert.equal(e.row[21],750);assert.equal(e.row[23],'paper');assert.equal(st.get().session.current,null);assert.equal(st.get().session.planner.evidence.length,1);
 const reopened=store4(storage,'test');assert.deepEqual(reopened.get().queue[1],e);assert.throws(()=>commitAttempt(reopened,fakePlanner,{result:'correct'},now+1000));
 present(reopened);reopened.commit(s=>Object.assign(s.session.current,{text:'Written answer',confidence:'low'}));const b=commitAttempt(reopened,fakePlanner,{result:'pending_review'},now+500);assert.deepEqual(JSON.parse(b.row[10]),{latex:'',text:'Written answer'});assert.equal(JSON.parse(b.row[8]).confidence,'low');assert.equal(b.row[12],'pending_review');assert.equal(presentSelection(reopened.get().session,fakePlanner,gens,nodes).complete.firstPassOnly,true);
});
test('storage failure on submission preserves item and evidence state',()=>{
 const {st,storage}=started();present(st);const before=JSON.stringify(st.get());storage.setItem=()=>{throw Error('quota')};assert.throws(()=>commitAttempt(st,fakePlanner,{result:'correct'},now+1000));assert.equal(JSON.stringify(st.get()),before);
});
test('all four nonanswer categories preserve raw response and work',()=>{
 for(const result of ['dont_know_how','dont_understand_question','dont_recognise_notation','started_cant_finish']){
 const {st}=started();present(st);st.commit(s=>Object.assign(s.session.current,{answer:'2+',work:'not finished'}));const e=commitAttempt(st,fakePlanner,{result},now+1000);assert.equal(e.row[12],result);assert.equal(JSON.parse(e.row[10]).latex,'2+');assert.equal(e.row[11],'not finished');}
});
test('synthetic capability, request body, unreadable responses and verification',async()=>{
 const batch=syntheticBatch(now),calls=[];const fetcher=async(_,opts)=>{const p=JSON.parse(opts.body);calls.push(p);let response;if(p.op==='capability')response={ok:true,version:RECORD_VERSION,op:'capability',environment:p.environment,policyVersion:POLICY_VERSION,enabled:false};else if(p.key!==config.key)response={ok:false,code:'DENIED'};else if(p.row[13]===-1)response={ok:false,code:'INVALID'};else if(p.row[11]==='different synthetic work')response={ok:false,code:'PAYLOAD_CONFLICT'};else response={...ackFor({environment:p.environment,kind:p.kind,row:p.row},p.op),duplicate:true};return{ok:true,type:'cors',json:async()=>response};};
 assert.equal(await capability(config,'production',fetcher),false);assert.equal(await verifyBatch(config,batch,fetcher),true);assert.ok(calls.every(p=>p.version===RECORD_VERSION));assert.ok(calls.filter(p=>p.row).every(p=>p.environment==='test'));
 await assert.rejects(()=>send4(config,batch[0],'write',async()=>({ok:true,type:'opaque'})));
 await assert.rejects(()=>send4({...config,endpoint:'https://example.com'},batch[0],'write',fetcher));
});
