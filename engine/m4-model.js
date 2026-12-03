// Pure M4 record/session mechanics. No data from the M3 demo is migrated.
import {uid,iso,validEndpoint,validKey,RESULTS} from './model.js';
export const RECORD_VERSION='m4-record-1', ENGINE_VERSION='engine-m4-1', POLICY_VERSION='placement-3';
export const MAX_QUEUE=100, MODALITIES=['unaided','paper','other_assistance'];
const copy=x=>JSON.parse(JSON.stringify(x)), has=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const prefixes={test:{attempt:'probe4',session:'testsession4',event:'testevent4'},production:{attempt:'attempt4',session:'session4',event:'event4'}};
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/.test(x);
const idOK=(id,p)=>typeof id==='string'&&id.startsWith(p+'-')&&/^[a-f0-9]{32}$/.test(id.slice(p.length+1));
const textOK=(s,n)=>typeof s==='string'&&s.length<=n&&!s.includes('\0');
const json=(v,max)=>{const s=JSON.stringify(v);if(!textOK(s,max))throw Error('Record field exceeds supported size');return s;};
const record=(environment,kind,row)=>({environment,kind,row});
export const empty4=()=>({version:1,familiarization:0,familiarizationVersion:null,session:null,queue:[],testBatch:null});
export function validateEnvelope(e){
 if(!e||!prefixes[e.environment]||!has(prefixes[e.environment],e.kind)||!Array.isArray(e.row)||e.row.length!==({attempt:25,event:6,session:5})[e.kind]||!idOK(e.row[0],prefixes[e.environment][e.kind]))throw Error('Invalid queue envelope');
 if(!idOK(e.row[e.kind==='session'?0:2],prefixes[e.environment].session))throw Error('Invalid session identity');
 if(e.kind==='attempt'&&e.row[3]!=='assessment')throw Error('Not an assessment record');
 return e;
}
export function validate4(s){
 if(!s||s.version!==1||!Number.isInteger(s.familiarization)||s.familiarization<0||!Array.isArray(s.queue)||s.queue.length>MAX_QUEUE)throw Error('Local data format unavailable');
 s.queue.forEach(validateEnvelope);if(new Set(s.queue.map(e=>e.row[0])).size!==s.queue.length)throw Error('Duplicate queue identity');
 if(s.testBatch!==null){if(!Array.isArray(s.testBatch)||!s.testBatch.every(e=>e.environment==='test'))throw Error('Invalid test batch');s.testBatch.forEach(validateEnvelope);}
 if(s.session&&(!idOK(s.session.id,prefixes.production.session)||typeof s.session.policyVersion!=='string'||!s.session.planner||typeof s.session.contentVersion!=='string'||!token(s.session.plannerBuild)))throw Error('Local session incompatible');
 return s;
}
export function store4(storage,key,initial=empty4()){
 let s=validate4(storage.getItem(key)===null?copy(initial):JSON.parse(storage.getItem(key)));
 return {get:()=>s,commit(fn){const next=copy(s);fn(next);validate4(next);storage.setItem(key,JSON.stringify(next));s=next;return s;}};
}
export function addQueue(s,...records){
 if(s.queue.length+records.length>MAX_QUEUE)throw Error('Queue full; synchronize before continuing');
 const ids=new Set(s.queue.map(e=>e.row[0]));
 for(const e of records){validateEnvelope(e);if(ids.has(e.row[0]))throw Error('Duplicate queue identity');ids.add(e.row[0]);}
 s.queue.push(...copy(records));
}
export function checkAck(e,r,op='write'){
 if(!r||r.ok!==true||r.version!==RECORD_VERSION||r.op!==op||r.environment!==e.environment||r.kind!==e.kind||r.id!==e.row[0]||r.count!==1||r.literal!==true||typeof r.duplicate!=='boolean'||(op==='verify'&&!r.duplicate))throw Error('Unconfirmed record');
 return true;
}
export function acceptAck(store,e,r){
 checkAck(e,r);store.commit(s=>{const i=s.queue.findIndex(x=>x.row[0]===e.row[0]);if(i<0||JSON.stringify(s.queue[i])!==JSON.stringify(e))throw Error('Queue changed');s.queue.splice(i,1)});
}
export async function request4(config,payload,fetcher=fetch){
 if(!validEndpoint(config.endpoint)||!validKey(config.key))throw Error('Connection not configured');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);
 try{
  const body=JSON.stringify({...payload,version:RECORD_VERSION,key:config.key});
  if(body.length>128000)throw Error('Record too large');
  const r=await fetcher(config.endpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body,signal:ctl.signal});
  if(!r.ok||r.type==='opaque')throw Error('Unreadable response');return await r.json();
 }finally{clearTimeout(timer)}
}
export async function capability(config,environment,fetcher=fetch){
 const r=await request4(config,{op:'capability',environment},fetcher);
 if(!r||r.ok!==true||r.version!==RECORD_VERSION||r.op!=='capability'||r.environment!==environment||r.policyVersion!==POLICY_VERSION||typeof r.enabled!=='boolean')throw Error('Capability not verified');
 return r.enabled;
}
export async function send4(config,e,op='write',fetcher=fetch){
 validateEnvelope(e);const r=await request4(config,{op,environment:e.environment,kind:e.kind,id:e.row[0],row:e.row},fetcher);
 checkAck(e,r,op);return r;
}
export function eventRow(session,type,attemptId='',details={},now=Date.now(),environment='production'){
 return record(environment,'event',[uid(prefixes[environment].event),iso(now),session.id,type,attemptId,json({...details,policyVersion:POLICY_VERSION},24000)]);
}
export function beginSession(planner,contentVersion,now=Date.now(),plannerBuild){
 if(planner.version!==POLICY_VERSION||!token(contentVersion)||!token(plannerBuild))throw Error('Version mismatch');
 const session={id:uid('session4'),mode:'assessment',started:now,policyVersion:POLICY_VERSION,plannerBuild,contentVersion,planner,current:null,paused:false,done:false,sittingActive:0,breakSuggested:false};
 return {session,record:record('production','session',[session.id,'assessment',iso(now),'','started'])};
}
// A full RFC-style CSV parser for quoted fields, CRLF, escaped quotes and embedded line breaks.
export function parseNodes(csv){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<csv.length;i++){const c=csv[i];if(quoted){if(c==='"'){if(csv[i+1]==='"'){field+='"';i++}else quoted=false;}else field+=c;}else if(c==='"'&&field===''){quoted=true;}else if(c===','){row.push(field);field='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&csv[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field='';}else field+=c;}
 if(quoted)throw Error('Unclosed CSV quote');if(row.length||field){row.push(field);rows.push(row);}
 const header=rows.shift();if(!header||!['node_id','strand','level','response_kind'].every(k=>header.includes(k)))throw Error('Map header mismatch');
 const out=rows.filter(r=>r.some(Boolean)).map(r=>{if(r.length!==header.length)throw Error('Map row mismatch');const n=Object.fromEntries(header.map((k,i)=>[k,r[i]]));n.level=Number(n.level);if(!token(n.node_id)||!token(n.strand)||!Number.isFinite(n.level)||!['math','text'].includes(n.response_kind))throw Error('Invalid map node');return n;});
 if(!out.length||new Set(out.map(n=>n.node_id)).size!==out.length)throw Error('Invalid map IDs');return out;
}
export function buildRegistry(nodes,generators){
 const ids=new Set(nodes.map(n=>n.node_id)),registry={},seen=new Set();
 for(const g of generators){
  if(!ids.has(g.nodeId)||!token(g.id)||seen.has(g.id)||!token(g.version)||!token(g.gradingRuleVersion)||!Array.isArray(g.families)||!g.families.length||!g.families.every(token)||new Set(g.families).size!==g.families.length||typeof g.generate!=='function'||typeof g.grade!=='function')throw Error('Invalid generator registry');
  const required=g.requiredFamilies||[];if(!Array.isArray(required)||!required.every(f=>g.families.includes(f)))throw Error('Invalid required facets');
  seen.add(g.id);(registry[g.nodeId]||=[]).push({generatorId:g.id,families:[...g.families],requiredFamilies:[...required]});
 }
 return registry;
}
export function presentSelection(session,planner,generators,nodes,rng=Math.random,now=Date.now()){
 if(session.done||session.current||session.policyVersion!==POLICY_VERSION)throw Error('Cannot replace current item');
 const {state,next}=planner.selectNext(session.planner);if(state.version!==session.policyVersion)throw Error('Planner version mismatch');
 if(next.kind==='complete')return {planner:state,current:null,complete:next.classifications};
 if(next.kind!=='item')throw Error('Unknown planner selection');
 const g=generators.find(x=>x.id===next.generatorId&&x.nodeId===next.nodeId),n=nodes.find(x=>x.node_id===next.nodeId);
 if(!g||!n||!g.families.includes(next.family))throw Error('Selection unavailable');
 const item=copy(g.generate(rng,{family:next.family}));
 if(!item||item.family!==next.family||!item.parameters||typeof item.parameters!=='object'||Array.isArray(item.parameters)||!has(item,'expected')||!textOK(item.prompt,8000)||!textOK(item.latex||'',8000))throw Error('Generated item violates contract');
 const responseKind=item.responseKind||n.response_kind||'math';
 if(!['math','text'].includes(responseKind)||responseKind!==n.response_kind)throw Error('Response kind mismatch');
 // No arbitrary HTML. Non-null visual objects need a separately reviewed renderer before release.
 if(item.visual!=null)throw Error('Visual renderer not yet approved');
 json(item.parameters,16000);json(item.expected,16000);
 return {planner:state,complete:null,current:{id:uid('attempt4'),selection:copy(next),generatorId:g.id,generatorVersion:g.version,rule:g.gradingRuleVersion,item,responseKind,presented:now,active:0,interruptions:0,answer:'',text:'',work:'',modality:'unaided',confidence:null}};
}
export function attemptRecord(session,c,outcome,now=Date.now()){
 if(!RESULTS.includes(outcome.result)||!MODALITIES.includes(c.modality)||!textOK(c.answer,8000)||!textOK(c.text,8000)||!textOK(c.work,8000)||!Number.isSafeInteger(now)||now<c.presented)throw Error('Cannot record response');
 const next=c.selection,elapsed=now-c.presented;
 const display={prompt:c.item.prompt,latex:c.item.latex||'',responseKind:c.responseKind,policyVersion:session.policyVersion,plannerBuild:session.plannerBuild,contentVersion:session.contentVersion,selectionReason:next.selectionReason,strand:next.strand,followupOf:next.followupOf||null,confidenceRequested:!!next.confidenceRequested,confidence:next.confidenceRequested?c.confidence:null,visual:c.item.visual??null};
 const row=[c.id,iso(now),session.id,'assessment',next.nodeId,c.generatorId,c.generatorVersion,json(c.item.parameters,16000),json(display,24000),json(c.item.expected,16000),json({latex:c.responseKind==='math'?c.answer:'',text:c.responseKind==='text'?c.text:''},24000),c.work,outcome.result,elapsed,0,1,json(outcome.errorTags||[],8000),ENGINE_VERSION,c.rule,iso(c.presented),iso(now),Math.min(elapsed,Math.max(0,Math.round(c.active))),c.interruptions,c.modality,c.item.family];
 return record('production','attempt',row);
}
export function commitAttempt(store,planner,outcome,now=Date.now()){
 const s=store.get().session,c=s?.current;if(!c||s.done||s.paused||s.policyVersion!==POLICY_VERSION)throw Error('No active item');
 const e=attemptRecord(s,c,outcome,now);
 const nextState=planner.recordEvidence(s.planner,{attemptId:c.id,nodeId:c.selection.nodeId,generatorId:c.generatorId,family:c.item.family,parameters:c.item.parameters,result:outcome.result,modality:c.modality,confidence:c.selection.confidenceRequested?c.confidence:null,strand:c.selection.strand,followupOf:c.selection.followupOf||null});
 // Commit evidence, immutable queue row and cleared current item together; selection of the next item is a second durable step.
 store.commit(x=>{addQueue(x,e);x.session.planner=nextState;x.session.current=null;});
 return e;
}
export function syntheticBatch(now=Date.now()){
 const session={id:uid('testsession4')},start=iso(now-1000),end=iso(now);
 const mk=(kind,latex,text,work)=>{const id=uid('probe4');const d={prompt:"Synthetic only: = + - @ ' π √\nline two",latex:kind==='math'?'2+2':'',responseKind:kind,policyVersion:POLICY_VERSION,plannerBuild:'synthetic-test',contentVersion:'content-m4-test',selectionReason:'synthetic:verification',strand:'synthetic',followupOf:null,confidenceRequested:true,confidence:'low',visual:null};return record('test','attempt',[id,end,session.id,'assessment','SYNTHETIC','fixture.m4','1',json({fixture:kind},16000),json(d,24000),json({value:'4'},16000),json({latex,text},24000),work,kind==='math'?'correct':'pending_review',1000,0,1,'[]',ENGINE_VERSION,'fixture-1',start,end,800,1,'paper','synthetic']);};
 const a=mk('math','4','',"'=1+1\n+SUM(1,2)\nπ"),b=mk('text','',"=not a formula\n'quoted' 日本語\n007\n1/2\n1e3\n2026-12-03\n0.10",'0012');
 return [record('test','session',[session.id,'assessment',start,'','started']),a,b,eventRow(session,'paused',a.row[0],{reason:'synthetic test'},now,'test')];
}
export async function verifyBatch(config,batch,fetcher=fetch){
 if(!Array.isArray(batch)||!batch.length||batch.some(e=>e.environment!=='test'))throw Error('No synthetic batch');
 for(const e of batch){await send4(config,e,'verify',fetcher);const replay=await send4(config,e,'write',fetcher);if(!replay.duplicate)throw Error('Unexpected new write');}
 const e=batch.find(x=>x.kind==='attempt'),payload={op:'write',environment:'test',kind:e.kind,id:e.row[0],row:e.row};
 const wrong={...config,key:(config.key[0]==='a'?'b':'a')+config.key.slice(1)};
 if((await request4(wrong,payload,fetcher)).code!=='DENIED'||(await request4(wrong,{...payload,op:'verify'},fetcher)).code!=='DENIED')throw Error('Denied check failed');
 const conflict=[...e.row];conflict[11]='different synthetic work';
 if((await request4(config,{...payload,row:conflict},fetcher)).code!=='PAYLOAD_CONFLICT')throw Error('Conflict check failed');
 const invalid=[...e.row];invalid[13]=-1;
 if((await request4(config,{...payload,row:invalid},fetcher)).code!=='INVALID')throw Error('Invalid check failed');
 return true;
}
