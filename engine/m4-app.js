import {generators,familiarization,CONTENT_VERSION} from '../content/index.js';
import {symbols} from './symbols.js';
import {validEndpoint,validKey} from './model.js';
import {PLACEMENT_RELEASE_READY} from './m4-release.js';
import {POLICY_VERSION,MAX_QUEUE,store4,addQueue,acceptAck,capability,send4,verifyBatch,syntheticBatch,eventRow,beginSession,parseNodes,buildRegistry,presentSelection,commitAttempt} from './m4-model.js';
const $=id=>document.getElementById(id);
const KEY='math-practice:m4:private',CONF='math-practice:m3:config';
// A new content version or task set requires the current familiarization.
const FAM_VERSION='mathlive-0.107.1:'+CONTENT_VERSION+':'+familiarization.length;
let store,planner,nodes,registry,screen='home',blocked=false,busy=false,syncing=false,reconnect=false,clock=null,enterAfter=0,productionAvailable=false;
const notice=t=>$('notice').textContent=t;
const feedback=t=>$('feedback').textContent=t;
const current=()=>store?.get().session?.current;
const session=()=>store?.get().session;
const readyWarm=()=>store.get().familiarizationVersion===FAM_VERSION&&store.get().familiarization>=familiarization.length;
const config=()=>{const endpoint=$('endpoint').value.trim(),key=$('key').value.trim();if(!validEndpoint(endpoint)||!validKey(key))throw Error('Connection required');return {endpoint,key};};
const status=()=>{if(!store)return;$('save-status').textContent=store.get().queue.length?'Saved locally · synchronization pending':'No unsent records';};
function update(fn){const x=store.commit(fn);status();return x;}
function fail(message='Unable to save or continue. Keep this page open and export private recovery data. No answer was marked wrong.'){
 blocked=true;clock=null;notice(message);$('submit').disabled=true;$('exclude').disabled=true;$('nonanswers').querySelectorAll('button').forEach(b=>b.disabled=true);$('emergency-export').hidden=false;
}
function safe(fn){try{return fn()}catch(_){fail();return false;}}
function gate(){return PLACEMENT_RELEASE_READY&&productionAvailable&&!!planner&&readyWarm()&&!blocked;}
function showHome(){
 screen='home';clock=null;$('home').hidden=false;$('question').hidden=true;$('pause').hidden=true;$('heading').textContent='Placement assessment';$('start').disabled=!gate()||!!session();$('resume').hidden=!session()||session().done;$('resume').disabled=!gate();$('warm').disabled=!!session()&&!session().done;status();
}
function showQuestion(warm=false){
 $('home').hidden=true;$('question').hidden=false;$('pause').hidden=warm;$('work-options').hidden=warm;$('nonanswers').hidden=warm;$('issue-box').hidden=warm;$('emergency-export').hidden=true;
 $('submit').disabled=false;$('exclude').disabled=false;$('nonanswers').querySelectorAll('button').forEach(b=>b.disabled=false);feedback('');
}
function setAnswerKind(kind){
 const math=kind==='math';$('answer').hidden=!math;$('text-answer').hidden=math;$('answer-label').htmlFor=math?'answer':'text-answer';
 // Same panel, same order for all items; disabled when a plain text answer is required.
 $('symbols').querySelectorAll('button').forEach(b=>b.disabled=!math);
}
function warmup(){
 if(session()&&!session().done)return;
 if(store.get().familiarizationVersion!==FAM_VERSION||readyWarm())update(x=>{x.familiarization=0;x.familiarizationVersion=FAM_VERSION;});
 renderWarm();
}
function renderWarm(){
 if(readyWarm()){showHome();notice('Editor familiarization complete. No mathematical response recorded.');return;}
 screen='warm';showQuestion(true);setAnswerKind('math');$('heading').textContent='Editor familiarization';
 const f=familiarization[store.get().familiarization];$('prompt').textContent=f.instruction;$('target').hidden=false;$('target').value=f.targetLatex;$('answer').value=f.initialLatex||'';$('text-answer').value='';$('answer').focus();enterAfter=performance.now()+300;
}
function draft(){
 const c=current();if(screen!=='assessment'||!c)return null;
 return {answer:c.responseKind==='math'?$('answer').value:'',text:c.responseKind==='text'?$('text-answer').value:'',work:$('work').value,modality:$('modality').value,confidence:$('confidence').value||null};
}
function checkpoint(interrupt=false){
 if(screen!=='assessment'||!current()||blocked)return;
 const data=draft(),elapsed=clock===null?0:Math.max(0,performance.now()-clock);clock=null;
 update(s=>{Object.assign(s.session.current,data);s.session.current.active+=elapsed;s.session.sittingActive+=elapsed;if(interrupt)s.session.current.interruptions++;});
}
function startClock(){if(screen==='assessment'&&current()&&!session().paused&&!blocked&&!document.hidden&&document.hasFocus()&&clock===null)clock=performance.now();}
function persistDraft(){if(screen==='assessment'&&!blocked){checkpoint();startClock();}}
function renderItem(){
 const c=current();if(!c||session().done)throw Error('Missing item');
 screen='assessment';showQuestion();setAnswerKind(c.responseKind);$('heading').textContent='Placement assessment';$('prompt').textContent=c.item.prompt;
 $('target').hidden=!c.item.latex;$('target').value=c.item.latex||'';$('answer').value=c.answer;$('text-answer').value=c.text;$('work').value=c.work;$('modality').value=c.modality;$('confidence-box').hidden=!c.selection.confidenceRequested;$('confidence').value=c.confidence||'';
 if(session().sittingActive>=45*60*1000&&!session().breakSuggested){update(x=>{x.session.breakSuggested=true});notice('Consider taking a break after this question. Your work is saved.');}else notice('');
 enterAfter=performance.now()+300;(c.responseKind==='math'?$('answer'):$('text-answer')).focus();startClock();
}
function selectAndRender(){
 if(session().done){showHome();notice('First assessment pass finished. Unresolved skills and answers awaiting review are retained for further assessment.');return;}
 if(current()){renderItem();return;}
 const step=presentSelection(session(),planner,generators,nodes);
 update(s=>{s.session.planner=step.planner;s.session.current=step.current;if(step.complete){s.session.done=true;s.session.paused=true;s.session.report=step.complete;addQueue(s,eventRow(s.session,'first_pass_finished','',{contentVersion:s.session.contentVersion,outstandingReview:step.complete.outstandingReview??0,firstPassOnly:true}));}});
 if(step.complete){showHome();notice('First assessment pass finished. Further review may be required.');drain();}else renderItem();
}
async function loadPlanner(){
 if(planner)return;
 const p=await import('../placement/index.js');if(p.PLACEMENT_VERSION!==POLICY_VERSION||typeof p.PLANNER_BUILD!=='string'||!p.PLANNER_BUILD)throw Error('Planner version mismatch');
 const r=await fetch('../curriculum/skills.csv',{credentials:'omit',cache:'no-store'});if(!r.ok)throw Error('Map unavailable');
 const map=parseNodes(await r.text()),reg=buildRegistry(map,generators);
 if(new Set(map.map(n=>n.strand)).size<17||map.some(n=>!reg[n.node_id]?.length))throw Error('Incomplete placement coverage');
 planner=p;nodes=map;registry=reg;
}
async function checkAvailability(){
 if(!store||busy)return false;busy=true;productionAvailable=false;
 try{
  const available=await capability(config(),'production');
  if(!available){notice('Real assessment collection is disabled. Synthetic tests are still available.');return false;}
  if(!PLACEMENT_RELEASE_READY){notice('The assessment is not released. No real answers can be collected.');return false;}
  await loadPlanner();productionAvailable=true;
  notice(readyWarm()?'Assessment connection verified.':'Complete the ungraded editor familiarization before starting.');
  return true;
 }catch(_){notice('Assessment availability could not be verified. Check connection or wait for the reviewed release.');return false;}
 finally{busy=false;if(screen==='home')showHome();}
}
async function begin(){
 if(busy||session()||blocked||!readyWarm())return;
 if(!await checkAvailability()||!gate())return;
 safe(()=>{const x=beginSession(planner.createPlacement({nodes,registry}),CONTENT_VERSION,Date.now(),planner.PLANNER_BUILD);
 update(s=>{s.session=x.session;addQueue(s,x.record)});selectAndRender();drain();});
}
async function resume(){
 if(busy||!session()||session().done||blocked)return;
 if(!await checkAvailability()||!gate())return;
 safe(()=>{if(session().policyVersion!==POLICY_VERSION||session().contentVersion!==CONTENT_VERSION||session().plannerBuild!==planner.PLANNER_BUILD)throw Error('Stored session version requires recovery review');
 update(s=>{addQueue(s,eventRow(s.session,'resumed',s.session.current?.id||'',{contentVersion:s.session.contentVersion}));s.session.paused=false;s.session.sittingActive=0;s.session.breakSuggested=false;});
 selectAndRender();drain();});
}
function pause(){
 if(screen!=='assessment'){showHome();return;}
 checkpoint(true);update(s=>{addQueue(s,eventRow(s.session,'paused',s.session.current?.id||'',{contentVersion:s.session.contentVersion}));s.session.paused=true;});showHome();notice('Assessment paused. The same item will be available when you resume.');drain();
}
function submit(result=null){
 if(busy||blocked||performance.now()<enterAfter)return;busy=true;
 try{
  if(screen==='warm'){
   if(result)return;const f=familiarization[store.get().familiarization];if(!f.check({latex:$('answer').value,text:''})){feedback('Make the entry match the displayed expression.');return;}
   update(s=>s.familiarization++);renderWarm();return;
  }
  if(screen!=='assessment'||!current()||session().paused)return;
  checkpoint();const s=session(),c=current();
  if(store.get().queue.length>=MAX_QUEUE-2){feedback('Your response is saved locally. Synchronize the pending records before submitting.');drain();return;}
  let outcome;
  if(result)outcome={result,errorTags:result==='invalid'?['reported_technical_failure']:[]};
  else{
   if(c.responseKind==='text'&&!c.text.trim()){feedback('Enter a response, or use one of the non-answer buttons.');startClock();return;}
   const g=generators.find(x=>x.id===c.generatorId&&x.version===c.generatorVersion&&x.gradingRuleVersion===c.rule);
   if(!g||s.contentVersion!==CONTENT_VERSION||s.plannerBuild!==planner.PLANNER_BUILD)throw Error('Generator version mismatch');
   outcome=g.grade(c.item,{latex:c.answer,text:c.text});
   if(outcome.result==='invalid_input'){feedback('Finish the editor entry, or use one of the non-answer buttons.');startClock();return;}
  }
  // A durable append happens before any next item is generated; failures cannot erase this response.
  commitAttempt(store,planner,outcome);
  if(result==='invalid')update(x=>{addQueue(x,eventRow(x.session,'item_excluded',c.id,{reason:'reported technical failure'}));});
  enterAfter=performance.now()+300;selectAndRender();drain();
 }catch(_){fail()}finally{busy=false;}
}
async function drain(){
 if(syncing||!store)return;
 let c;try{c=config()}catch(_){return;}
 syncing=true;try{
  while(store.get().queue.length){const latest=config();if(latest.endpoint!==c.endpoint||latest.key!==c.key)throw Error('Connection changed');
   const e=store.get().queue[0],r=await send4(c,e);acceptAck(store,e,r);status();}
  if(screen==='home')notice('All queued records synchronized.');
 }catch(_){if(screen==='home')notice('Send not confirmed. Local queue retained.');}
 finally{syncing=false;status();if(reconnect){reconnect=false;drain();}}
}
async function testVerify(){
 if(syncing||!store)return;syncing=true;
 try{await verifyBatch(config(),store.get().testBatch);notice('Synthetic verification passed: exact readback, replay, conflicting ID, denied read/write and invalid request.');}
 catch(_){notice('Synthetic verification not confirmed. Send the batch first and retry.');}
 finally{syncing=false;if(reconnect){reconnect=false;drain();}}
}
function exportPrivate(){
 const raw=localStorage.getItem(KEY);if(!raw&&!store)return;
 // Include a separate unsaved editor snapshot if local storage failed. Never export connection settings.
 let saved;try{saved=JSON.parse(raw||'null')}catch(_){saved=raw;}
 const data={format:'math-practice-m4-recovery',saved,unsavedDraft:screen==='assessment'?draft():null,exportedAt:new Date().toISOString()};
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='math-practice-private-recovery.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function wire(){
 const emergency=document.createElement('button');emergency.id='emergency-export';emergency.textContent='Export private recovery data';emergency.hidden=true;$('feedback').after(emergency);emergency.onclick=exportPrivate;
 for(const [label,latex] of symbols){const b=document.createElement('button');b.type='button';b.textContent=label;b.title='Insert '+label;b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>safe(()=>{$('answer').focus();$('answer').insert(latex,{insertionMode:'replaceSelection',selectionMode:'placeholder'});enterAfter=0;persistDraft();});$('symbols').append(b);}
 for(const [label,result] of [["I don't know how to do this",'dont_know_how'],["I don't understand what is being asked",'dont_understand_question'],["I don't recognise the notation",'dont_recognise_notation'],["I started but can't finish",'started_cant_finish']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=e=>{if(e.detail<=1)submit(result)};$('nonanswers').append(b);}
 $('warm').onclick=()=>safe(warmup);$('start').onclick=begin;$('resume').onclick=resume;$('pause').onclick=()=>safe(pause);$('home-button').onclick=()=>safe(pause);
 $('submit').onclick=e=>{if(e.detail<=1)submit()};$('exclude').onclick=e=>{if(e.detail<=1)submit('invalid')};
 $('answer').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!e.repeat)submit();}});
 for(const id of ['answer','text-answer','work','modality','confidence'])$(id).addEventListener(id==='modality'||id==='confidence'?'change':'input',()=>safe(()=>{enterAfter=0;persistDraft();}));
 $('remember').onclick=()=>{try{sessionStorage.setItem(CONF,JSON.stringify(config()));productionAvailable=false;showHome();notice('Connection remembered in this tab.');drain();}catch(_){notice('Enter valid connection settings.')}};
 $('forget').onclick=()=>{sessionStorage.removeItem(CONF);sessionStorage.removeItem('math-practice:m2:config');$('endpoint').value='';$('key').value='';productionAvailable=false;showHome();notice('Connection forgotten.');};
 for(const id of ['endpoint','key'])$(id).addEventListener('input',()=>{productionAvailable=false;$('start').disabled=true;$('resume').disabled=true;});
 $('check').onclick=checkAvailability;
 $('test-queue').onclick=()=>safe(()=>{const batch=syntheticBatch();update(s=>{addQueue(s,...batch);s.testBatch=batch});notice('Fixed synthetic batch queued.');});
 $('sync').onclick=drain;$('verify').onclick=testVerify;$('export').onclick=exportPrivate;
 window.addEventListener('online',()=>{if(syncing)reconnect=true;else drain();});
 window.addEventListener('blur',()=>safe(()=>{if(clock!==null)checkpoint(true);}));
 window.addEventListener('focus',startClock);
 document.addEventListener('visibilitychange',()=>safe(()=>{if(screen==='assessment'){if(document.hidden){if(clock!==null)checkpoint(true);}else startClock();}}));
 setInterval(()=>safe(()=>{if(clock!==null){checkpoint();startClock();}}),5000);
 window.addEventListener('pagehide',()=>{if(screen==='assessment'&&!blocked)safe(()=>{checkpoint(clock!==null);update(s=>{addQueue(s,eventRow(s.session,'paused',s.session.current?.id||'',{reason:'page hidden or closed'}));s.session.paused=true;});});});
}
async function init(){
 if(!navigator.locks){notice('Use a current desktop browser that supports session locking.');return;}
 navigator.locks.request('math-practice-m3-session',{ifAvailable:true},async lock=>{
  if(!lock){notice('Math Practice is open in another tab. Close it and reload.');return;}
  try{
   store=store4(localStorage,KEY);
   // M3 markers do not establish completion of the current M4 task set.
   if(session()&&!session().done&&!session().paused)update(s=>{s.session.paused=true;if(s.session.current)s.session.current.interruptions++;if(s.queue.length<MAX_QUEUE)addQueue(s,eventRow(s.session,'paused',s.session.current?.id||'',{reason:'recovered interrupted session'}));});
   const c=JSON.parse(sessionStorage.getItem(CONF)||sessionStorage.getItem('math-practice:m2:config')||'null');if(c&&validEndpoint(c.endpoint)&&validKey(c.key)){$('endpoint').value=c.endpoint;$('key').value=c.key;}
   await Promise.race([customElements.whenDefined('math-field'),new Promise((_,reject)=>setTimeout(()=>reject(Error('Editor unavailable')),5000))]);
   if(typeof $('answer').insert!=='function')throw Error('Editor unavailable');$('answer').smartSuperscript=false;
   if(window.MathfieldElement){MathfieldElement.soundsDirectory=null;MathfieldElement.plonkSound=null;MathfieldElement.keypressSound=null;}
   wire();showHome();notice('Assessment release and connection must be verified before collecting answers.');if(store.get().queue.length)drain();
  }catch(_){notice('Editor or saved state unavailable. No assessment can start.');$('home').hidden=false;$('start').disabled=true;$('warm').disabled=true;$('test-queue').disabled=true;$('sync').disabled=true;$('verify').disabled=true;$('check').disabled=true;$('export').onclick=exportPrivate;}
  await new Promise(()=>{});
 });
}
init();
