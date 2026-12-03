// Run after the reviewed planner/map has been integrated into this branch.
// Uses synthetic generators for every map node, not evidence about actual generator quality.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as planner from '../../../placement/index.js';
import {parseNodes,buildRegistry,beginSession,store4,addQueue,acceptAck,presentSelection,commitAttempt,RECORD_VERSION} from '../../../engine/m4-model.js';
const nodes=parseNodes(fs.readFileSync(new URL('../../../curriculum/skills.csv',import.meta.url),'utf8'));
const byStrand=new Map();
for(const n of nodes){if(!byStrand.has(n.strand))byStrand.set(n.strand,[]);byStrand.get(n.strand).push(n)}
const tops=new Set([...byStrand.values()].map(arr=>arr.reduce((a,b)=>a.level>b.level?a:b).node_id));
let serial=0;
const gens=nodes.map(n=>({id:'g.'+n.node_id,nodeId:n.node_id,version:'1',gradingRuleVersion:'1',families:['f1','f2'],requiredFamilies:['f1','f2'],generate:(_,o)=>({family:o.family,parameters:{serial:++serial},prompt:'Synthetic integration prompt',latex:n.response_kind==='math'?'2+2':'',expected:{v:'4'},responseKind:n.response_kind}),grade:()=>({result:'correct'})}));
const registry=buildRegistry(nodes,gens);
function run(profile){
 let raw=null;const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v}};let st=store4(storage,'synthetic');
 const init=beginSession(planner.createPlacement({nodes,registry}),'content-m4-test',1700000000000,planner.PLANNER_BUILD);
 st.commit(s=>{s.session=init.session;addQueue(s,init.record)});
 const ack=()=>{while(st.get().queue.length){const e=st.get().queue[0];acceptAck(st,e,{ok:true,version:RECORD_VERSION,environment:e.environment,kind:e.kind,id:e.row[0],op:'write',count:1,duplicate:false,literal:true})}};
 ack();let count=0;const visited=new Set(),ids=new Set();
 while(count<220){
  const step=presentSelection(st.get().session,planner,gens,nodes,()=>0.5,1700000000000+count*1000);
  if(step.complete){assert.equal(visited.size,byStrand.size);assert.equal(ids.size,count);assert.equal(step.complete.firstPassOnly,true);assert.ok([...tops].every(x=>step.planner.nodes[x].evidence.length>0));assert.ok(Object.values(step.planner.strands).every(s=>s.items<=12));assert.ok(Object.values(step.planner.nodes).every(s=>s.evidence.length<=4));return step.complete}
  st.commit(x=>{x.session.current=step.current;x.session.planner=step.planner});
  const c=st.get().session.current;visited.add(c.selection.strand);ids.add(c.id);
  st.commit(x=>{x.session.current.answer=c.responseKind==='math'?'4':'';x.session.current.text=c.responseKind==='text'?'Synthetic answer':'';x.session.current.work='Synthetic';x.session.current.modality=profile==='aided'?'other_assistance':'paper'});
  if(count%11===0){st=store4(storage,'synthetic');assert.equal(st.get().session.current.id,c.id)}
  const result=profile==='all correct'||profile==='aided'?'correct':profile==='all nonanswer'?'dont_know_how':profile==='all pending'?'pending_review':profile==='all invalid'?'invalid':profile==='interpretation'?'dont_recognise_notation':tops.has(c.selection.nodeId)?'correct':'incorrect';
  const e=commitAttempt(st,planner,{result,errorTags:[]},c.presented+750);
  assert.equal(e.row[0],c.id);assert.equal(e.row.length,25);assert.equal(JSON.parse(e.row[8]).strand,c.selection.strand);count++;ack();
 }
 throw Error('Planner did not terminate');
}
for(const name of ['all correct','all nonanswer','all pending','all invalid','interpretation','isolated top strength','aided'])test('M4 synthetic planner integration: '+name,()=>{
 const report=run(name),v=Object.values(report.nodes);
 if(name==='all pending')assert.ok(report.outstandingReview>0&&v.every(n=>['unverified','not_assessed'].includes(n.classification)));
 if(name==='all invalid'||name==='aided')assert.ok(v.every(n=>n.classification==='not_assessed'));
 if(name==='isolated top strength')assert.ok([...tops].every(x=>report.nodes[x].classification==='demonstrated'));
 if(name==='all nonanswer'||name==='interpretation')assert.ok(v.every(n=>n.classification!=='demonstrated'));
});
