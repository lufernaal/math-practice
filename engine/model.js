// M3 engineering demo: no real assessment records leave the browser.
export const ENGINE_VERSION='engine-m3-1', API_VERSION='m3-probe-1';
export const RESULTS=['correct','incorrect','pending_review','invalid','dont_know_how','dont_understand_question','dont_recognise_notation','started_cant_finish'];
export const HEADERS='attempt_id,timestamp,session_id,mode,node_id,generator_id,generator_version,generated_parameters,displayed_item,expected_answer,submitted_answer,work_area,result,response_ms,hints_used,attempt_number,error_tags,engine_version,grading_rule_version,presented_at,submitted_at,active_ms,interruptions,response_modality,item_family'.split(',');
export const EMPTY=()=>({version:1,fam:0,session:null,queue:[]});
export const uid=(prefix)=>prefix+'-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
export const iso=ms=>new Date(ms).toISOString();
export function nextItem(generator,now=Date.now()){
 return {id:uid('attempt'),generatorId:generator.id,generatorVersion:generator.version,rule:generator.gradingRuleVersion,node:generator.nodeId,item:JSON.parse(JSON.stringify(generator.generate(Math.random))),presented:now,active:0,interruptions:0,answer:'',work:'',modality:'unaided'};
}
export function makeRecord(session,current,outcome,now=Date.now()){
 if(!RESULTS.includes(outcome.result))throw Error('Unknown outcome');
 const elapsed=Math.max(0,now-current.presented);
 return [current.id,iso(now),session.id,session.mode,current.node,current.generatorId,current.generatorVersion,JSON.stringify(current.item.parameters),JSON.stringify({prompt:current.item.prompt,latex:current.item.latex||''}),JSON.stringify(current.item.expected),JSON.stringify({latex:current.answer,text:''}),current.work,outcome.result,elapsed,0,1,JSON.stringify(outcome.errorTags||[]),ENGINE_VERSION,current.rule,iso(current.presented),iso(now),Math.min(elapsed,Math.max(0,Math.round(current.active))),current.interruptions,current.modality,current.item.family];
}
// Separate fixed fixture. No learner/editor input is copied into this record.
export function fixture(now=Date.now(),id=uid('probe3')){
 return [id,iso(now),'synthetic-m3','assessment','SYNTHETIC','fixture.m3','1', '{"a":2,"b":2}','{"prompt":"Synthetic","latex":"2+2"}','{"value":"4"}','{"latex":"4","text":""}','=1+1','correct',1000,0,1,'[]',ENGINE_VERSION,'fixture-1',iso(now-1000),iso(now),800,1,'unaided','synthetic'];
}
export function isFixture(r){try{return Array.isArray(r)&&r.length===25&&/^probe3-[a-f0-9]{32}$/.test(r[0])&&JSON.stringify(r)===JSON.stringify(fixture(Date.parse(r[1]),r[0]));}catch(_){return false}}
export function validateState(s){
 if(!s||s.version!==1||!Number.isInteger(s.fam)||s.fam<0||!Array.isArray(s.queue)||s.queue.length>100||!s.queue.every(isFixture)||(s.lastAck&&!isFixture(s.lastAck)))throw Error('Local state incompatible');
 if(s.session&&(!s.session.current||!Array.isArray(s.session.records)||!['assessment','practice'].includes(s.session.mode)))throw Error('Local session incompatible');
 return s;
}
export function store(storage,key,initial=EMPTY()){
 let state=validateState(storage.getItem(key)===null?initial:JSON.parse(storage.getItem(key)));
 return {get:()=>state,commit(fn){const next=JSON.parse(JSON.stringify(state));fn(next);validateState(next);storage.setItem(key,JSON.stringify(next));state=next;return state;}};
}
export function enqueue(st,row){st.commit(s=>{if(s.queue.some(r=>r[0]===row[0]))throw Error('Duplicate local ID');s.queue.push(row)});}
export function ack(st,row,response){
 if(!response||response.ok!==true||response.version!==API_VERSION||response.op!=='write'||response.id!==row[0]||response.count!==1||typeof response.duplicate!=='boolean'||response.literal!==true)throw Error('Unconfirmed write');
 st.commit(s=>{const i=s.queue.findIndex(r=>r[0]===row[0]);if(i<0||JSON.stringify(s.queue[i])!==JSON.stringify(row))throw Error('Queue changed');s.lastAck=JSON.parse(JSON.stringify(row));s.queue.splice(i,1)});
}
export const validEndpoint=url=>/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url);
export const validKey=key=>/^[a-f0-9]{64}$/.test(key);
export async function request(config,payload,fetcher=fetch){
 if(!validEndpoint(config.endpoint)||!validKey(config.key))throw Error('Connection not configured');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);
 try{
  const response=await fetcher(config.endpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...payload,version:API_VERSION,key:config.key}),signal:ctl.signal});
  if(!response.ok||response.type==='opaque')throw Error('Unreadable response');
  return await response.json();
 }finally{clearTimeout(timer)}
}

export async function transmit(config,row,fetcher=fetch){
 if(!isFixture(row))throw Error('Only fixed synthetic fixtures can be sent');
 const data=await request(config,{op:'write',id:row[0],row},fetcher);
 if(data.ok!==true)throw Error('Server did not accept record');return data;
}
export async function verifyFixture(config,row,fetcher=fetch){
 if(!isFixture(row))throw Error('Only fixed synthetic fixtures can be verified');
 const id=row[0],base={id},check=(r,op)=>r.ok===true&&r.id===id&&r.version===API_VERSION&&r.op===op&&r.count===1&&r.literal===true&&r.duplicate===true;
 if(!check(await request(config,{...base,op:'read'},fetcher),'read'))throw Error('Readback failed');
 if(!check(await request(config,{...base,op:'write',row},fetcher),'write'))throw Error('Repeat failed');
 const conflict=fixture(Date.parse(row[1])+1,id);
 if((await request(config,{...base,op:'write',row:conflict},fetcher)).code!=='PAYLOAD_CONFLICT')throw Error('Conflict check failed');
 const wrong={...config,key:(config.key[0]==='a'?'b':'a')+config.key.slice(1)};
 if((await request(wrong,{...base,op:'read'},fetcher)).code!=='DENIED')throw Error('Denied read check failed');
 if((await request(wrong,{...base,op:'write',row},fetcher)).code!=='DENIED')throw Error('Denied write check failed');
 const invalid=[...row];invalid[11]='not the fixed fixture';
 if((await request(config,{...base,op:'write',row:invalid},fetcher)).code!=='INVALID')throw Error('Invalid check failed');
 return true;
}
