import test from 'node:test';
import assert from 'node:assert/strict';
import {generators} from '../../../content/index.js';
import {store,nextItem,makeRecord,fixture,enqueue,ack,transmit,verifyFixture,HEADERS,API_VERSION,RESULTS} from '../../../engine/model.js';
function memory(){const data=new Map();return{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v)}}
const id='probe3-'+'a'.repeat(32), row=fixture(1700000000000,id);
const response={ok:true,version:API_VERSION,op:'write',id,count:1,duplicate:false,literal:true};
const config={endpoint:'https://script.google.com/macros/s/SYNTHETIC/exec',key:'a'.repeat(64)};
test('25-field schema and synthetic fixture',()=>{assert.equal(row.length,HEADERS.length);assert.equal(row[11],'=1+1');assert.equal(row[12],'correct');assert.equal(row[21],800);assert.equal(row[0],id)});
test('records capture all outcomes and exact raw evidence',()=>{
 const current=nextItem(generators[0],1700000000000);Object.assign(current,{answer:'15',work:'raw work',active:450,interruptions:2,modality:'paper'});
 const session={id:'demo-synthetic',mode:'assessment'};
 for(const result of RESULTS){const r=makeRecord(session,current,{result,errorTags:[]},1700000001000);assert.equal(r.length,25);assert.equal(r[0],current.id);assert.equal(r[12],result);assert.equal(r[11],'raw work');assert.equal(r[13],1000);assert.equal(r[21],450);assert.equal(r[22],2);assert.equal(r[23],'paper');assert.equal(JSON.parse(r[10]).latex,'15');}
});
test('stable queue survives reload, duplicate local enqueue rejected',()=>{
 const storage=memory(),s=store(storage,'test');enqueue(s,row);assert.throws(()=>enqueue(s,row));const reopened=store(storage,'test');assert.deepEqual(reopened.get().queue,[row]);
});
test('wrong or missing acknowledgement preserves queue; valid ack removes exactly one',()=>{
 const s=store(memory(),'test');enqueue(s,row);const other=fixture(1700000000001,'probe3-'+'b'.repeat(32));enqueue(s,other);
 for(const patch of [{ok:false},{version:'m2'},{op:'read'},{id:'wrong'},{count:2},{literal:false},{duplicate:undefined}])assert.throws(()=>ack(s,row,{...response,...patch}));
 assert.equal(s.get().queue.length,2);ack(s,row,response);assert.deepEqual(s.get().queue,[other]);assert.deepEqual(s.get().lastAck,row);
});
test('failed storage commit never advances memory state',()=>{
 const m=memory(),s=store(m,'test');m.setItem=()=>{throw Error('quota')};assert.throws(()=>enqueue(s,row));assert.equal(s.get().queue.length,0);
});
test('connection sends authenticated POST; no opaque acknowledgement',async()=>{
 let seen;const mock=async(url,opts)=>{seen={url,opts};return {ok:true,type:'cors',json:async()=>response}};assert.deepEqual(await transmit(config,row,mock),response);
 assert.equal(seen.opts.method,'POST');assert.equal(seen.opts.credentials,'omit');assert.equal(JSON.parse(seen.opts.body).id,id);assert.equal(JSON.parse(seen.opts.body).key,config.key);
 await assert.rejects(()=>transmit(config,row,async()=>({ok:true,type:'opaque'})));await assert.rejects(()=>transmit({...config,endpoint:'https://example.com'},row,mock));
});
test('verification checks read/replay/conflict/denied/invalid',async()=>{
 const requests=[];const mock=async(_,opts)=>{const p=JSON.parse(opts.body);requests.push(p);let r={...response,duplicate:true,op:p.op};if(p.key!==config.key)r={ok:false,code:'DENIED'};else if(p.row&&p.row[11]!==row[11])r={ok:false,code:'INVALID'};else if(p.row&&p.row[1]!==row[1])r={ok:false,code:'PAYLOAD_CONFLICT'};return{ok:true,type:'cors',json:async()=>r}};
 assert.equal(await verifyFixture(config,row,mock),true);assert.equal(requests.length,6);
});

test('non-synthetic payload is rejected before network or durable queue',async()=>{
 const altered=[...row];altered[11]='not a fixture';const st=store(memory(),'test');
 assert.throws(()=>enqueue(st,altered));assert.equal(st.get().queue.length,0);
 let called=false;await assert.rejects(()=>transmit(config,altered,async()=>{called=true}));assert.equal(called,false);
});
