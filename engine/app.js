import {previewGenerators as generators,familiarization} from '../content/index.js';
import {symbols} from './symbols.js';
import {store,uid,nextItem,makeRecord,fixture,enqueue,ack,transmit,verifyFixture,validEndpoint,validKey} from './model.js';
const $=id=>document.getElementById(id), KEY='math-practice:m3:local', CONF='math-practice:m3:config';
let st,screen='home',busy=false,syncing=false,reconnectPending=false,clockStart=null,ready=false,blocked=false;
const notice=s=>$('notice').textContent=s;
const feedback=s=>$('feedback').textContent=s;
function fatal(){blocked=true;stopClock();notice('Local data could not be saved or the editor failed. Stop here; reload or export existing test data.');$('submit').disabled=true;$('nonanswers').querySelectorAll('button').forEach(b=>b.disabled=true);}
function safe(fn){try{return fn()}catch(_){fatal();return false}}
function status(){if(st)$('save-status').textContent='Synthetic sync: '+(st.get().queue.length?'pending':'no queued records');}
function mutate(fn){st.commit(fn);status()}
function session(){return st.get().session}
function current(){return session()?.current}
function stopClock(){if(clockStart===null)return;const ms=Math.max(0,performance.now()-clockStart);clockStart=null;if(screen==='demo'&&current())try{mutate(s=>{s.session.current.active+=ms})}catch(_){blocked=true;notice('Local storage failed. Reload before continuing.');$('submit').disabled=true;}}
function startClock(){if(screen==='demo'&&!document.hidden&&!blocked&&!session()?.feedback&&!session()?.done&&!session()?.paused&&clockStart===null&&document.hasFocus())clockStart=performance.now()}
function persistDraft(){if(screen!=='demo'||!current()||blocked||session().feedback)return;const answer=$('answer').value,work=$('work').value,modality=$('modality').value;mutate(s=>Object.assign(s.session.current,{answer,work,modality}));}
function showHome(){stopClock();screen='home';$('home').hidden=false;$('question').hidden=true;$('pause').hidden=true;$('heading').textContent='Setup and editor practice';$('resume').hidden=!session()||(session().done&&!session().feedback);$('assessment').disabled=!!session()&&(!session().done||!!session().feedback);$('practice').disabled=$('assessment').disabled;status();}
function showQuestion(){ enableInputs();$('next').hidden=true;$('nonanswers').querySelectorAll('button').forEach(b=>b.disabled=false);$('home').hidden=true;$('question').hidden=false;$('pause').hidden=screen!=='demo';$('work-options').hidden=screen==='warm';$('nonanswers').hidden=screen==='warm';$('submit').disabled=false;feedback('');}
function showWarm(){const index=st.get().fam;if(index>=familiarization.length){showHome();notice('Editor familiarization complete. No mathematics result was recorded.');return;}screen='warm';showQuestion();$('heading').textContent='Editor familiarization';const f=familiarization[index];$('prompt').textContent=f.instruction;$('target').value=f.targetLatex;$('answer').value=f.initialLatex||'';$('answer').focus();}
function renderDemo(){if(session()?.feedback){renderPracticeFeedback();return;}if(!session()||session().done){showHome();notice('Local demonstration complete. Nothing was sent to the assessment database.');return;}screen='demo';showQuestion();$('heading').textContent=session().mode==='assessment'?'Local assessment demo':'Local practice demo';const c=current();$('prompt').textContent=c.item.prompt;$('target').value=c.item.latex||'';$('answer').value=c.answer;$('work').value=c.work;$('modality').value=c.modality;$('answer').focus();startClock();}
function begin(mode){if(!ready||blocked)return;if(session()&&(!session().done||session().feedback)){notice('Resume the existing demo first.');return;}mutate(s=>{s.session={id:uid('demo'),mode,index:0,paused:false,done:false,records:[],current:nextItem(generators[0])}});renderDemo();}
function pause(){if(screen!=='demo')return;if(session()?.feedback){showHome();return;}persistDraft();stopClock();mutate(s=>{s.session.paused=true;s.session.current.interruptions++});showHome();notice('Demo paused. Resume when ready.');}
function resume(){if(!session()||(session().done&&!session().feedback)||blocked)return;mutate(s=>{s.session.paused=false});renderDemo();}
function renderPracticeFeedback(){
 screen='demo';showQuestion();const f=session().feedback;
 $('heading').textContent='Local practice demo';$('prompt').textContent=f.prompt;$('target').value=f.latex;$('answer').value=f.answer;$('work').value=f.work;$('modality').value=f.modality;
 $('answer').readOnly=true;$('work').disabled=true;$('modality').disabled=true;$('symbols').querySelectorAll('button').forEach(b=>b.disabled=true);
 feedback(f.result==='correct'?'Correct.':f.result==='incorrect'?'Incorrect.':f.result==='pending_review'?'Would be saved for review in a live assessment.':'Response recorded locally.');
 $('submit').disabled=true;$('nonanswers').querySelectorAll('button').forEach(b=>b.disabled=true);$('next').hidden=false;
}
function enableInputs(){$('answer').readOnly=false;$('work').disabled=false;$('modality').disabled=false;$('symbols').querySelectorAll('button').forEach(b=>b.disabled=false)}
function finish(outcome){
 persistDraft();if(blocked)return;stopClock();if(blocked)return;
 const s=session(), c=current(), row=makeRecord(s,c,outcome);
 // One atomic snapshot includes the completed attempt and the next item. Never send demo answers.
 mutate(x=>{x.session.records.push(row);if(s.mode==='practice')x.session.feedback={prompt:c.item.prompt,latex:c.item.latex||'',answer:c.answer,work:c.work,modality:c.modality,result:outcome.result};x.session.index++;if(x.session.index>=generators.length){x.session.done=true;x.session.paused=true;}else{x.session.current=nextItem(generators[x.session.index]);}});
 const mode=s.mode;
 if(mode==='practice'){renderPracticeFeedback();return;}
 renderDemo();
}
function submit(){
 if(blocked||busy)return;busy=true;try{
 if(screen==='warm'){const f=familiarization[st.get().fam];if(!f.check({latex:$('answer').value,text:''})){feedback('Make the entry match the displayed expression.');return;}mutate(s=>s.fam++);showWarm();return;}
 if(screen!=='demo'||session().done||session().feedback)return;persistDraft();
 const c=current(),g=generators.find(x=>x.id===c.generatorId&&x.version===c.generatorVersion&&x.gradingRuleVersion===c.rule);
 if(!g){fatal();return;}
 const grade=g.grade(c.item,{latex:c.answer,text:''});
 if(grade.result==='invalid_input'){feedback('The editor entry is incomplete. Finish it, or use one of the response buttons.');return;}
 finish(grade);
 }catch(_){fatal()}finally{busy=false}}
function connect(){const endpoint=$('endpoint').value.trim(),key=$('key').value.trim();if(!validEndpoint(endpoint)||!validKey(key))throw Error('Enter the existing deployment URL and key.');return {endpoint,key}}
async function drain(){
 if(syncing||!st||blocked)return;let config;try{config=connect()}catch(_){return;}
 syncing=true;try{while(st.get().queue.length){const latest=connect();if(latest.endpoint!==config.endpoint||latest.key!==config.key)throw Error('Connection changed');const row=st.get().queue[0];const response=await transmit(config,row);ack(st,row,response);status();}notice('Synthetic queue synchronized.');}catch(_){notice('Synthetic send not confirmed. Queue retained; retry when connected.');}finally{syncing=false;status();if(reconnectPending){reconnectPending=false;drain()}}
}
function exportData(){const data=JSON.stringify(st.get(),null,2);const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='math-practice-m3-local-test.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function wire(){
 for(const [label,latex] of symbols){const b=document.createElement('button');b.type='button';b.textContent=label;b.title='Insert '+label;b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>safe(()=>{$('answer').focus();$('answer').insert(latex,{insertionMode:'replaceSelection',selectionMode:'placeholder'});persistDraft()}));$('symbols').append(b);}
 for(const [label,result] of [["I don't know how to do this",'dont_know_how'],["I don't understand what is being asked",'dont_understand_question'],["I don't recognise the notation",'dont_recognise_notation'],["I started but can't finish",'started_cant_finish']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',e=>{if(e.detail<=1&&!busy&&!blocked&&screen==='demo'&&!session().done&&!session().feedback){busy=true;try{finish({result,errorTags:[]})}catch(_){fatal()}finally{busy=false}}});$('nonanswers').append(b);}
 const next=document.createElement('button');next.id='next';next.textContent='Next';next.hidden=true;$('submit').after(next);next.addEventListener('click',()=>safe(()=>{mutate(s=>{delete s.session.feedback;if(!s.session.done)s.session.current.presented=Date.now()});next.hidden=true;renderDemo()}));
 $('warm').onclick=()=>safe(()=>{if(st.get().fam>=familiarization.length)mutate(s=>s.fam=0);showWarm()});
 $('assessment').onclick=()=>safe(()=>begin('assessment'));$('practice').onclick=()=>safe(()=>begin('practice'));$('resume').onclick=()=>safe(resume);
 $('pause').onclick=()=>safe(pause);$('home-button').onclick=()=>safe(()=>{if(screen==='demo'&&!session().done&&!session().feedback)pause();else showHome()});$('submit').onclick=e=>{if(e.detail<=1)submit()};
 $('answer').addEventListener('input',()=>safe(persistDraft));$('work').addEventListener('input',()=>safe(persistDraft));$('modality').addEventListener('change',()=>safe(persistDraft));
 $('answer').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!e.repeat)submit()}});
 $('remember').onclick=()=>{try{sessionStorage.setItem(CONF,JSON.stringify(connect()));notice('Connection remembered in this tab.');drain()}catch(_){notice('Enter valid connection settings.')}};
 $('forget').onclick=()=>{sessionStorage.removeItem(CONF);sessionStorage.removeItem('math-practice:m2:config');$('key').value='';$('endpoint').value='';notice('Connection forgotten.')};
 $('queue').onclick=()=>safe(()=>{enqueue(st,fixture());status();notice('Fixed synthetic record queued.');});
 $('sync').onclick=()=>{try{connect();drain()}catch(_){notice('Enter valid connection settings.')}};$('export').onclick=()=>safe(exportData);
 $('verify').onclick=async()=>{if(syncing)return;syncing=true;try{const row=st.get().lastAck;if(!row)throw Error('Send a fixed synthetic record first.');await verifyFixture(connect(),row);notice('Verified: readback, repeat, conflicting ID, denied read/write and invalid request.');}catch(_){notice('Verification not confirmed. Check connection and send a synthetic record first.');}finally{syncing=false;if(reconnectPending){reconnectPending=false;drain()}}};
 window.addEventListener('online',()=>{if(syncing)reconnectPending=true;else drain()});
 window.addEventListener('blur',()=>safe(()=>{if(clockStart!==null){stopClock();mutate(s=>s.session.current.interruptions++)}}));window.addEventListener('focus',startClock);
 setInterval(()=>{if(clockStart!==null){stopClock();startClock()}},5000);
 document.addEventListener('visibilitychange',()=>safe(()=>{if(screen==='demo'&&!session()?.feedback&&!session()?.done){if(document.hidden){persistDraft();const wasActive=clockStart!==null;stopClock();if(wasActive)mutate(s=>s.session.current.interruptions++);}else startClock()}}));
 window.addEventListener('pagehide',()=>{if(screen==='demo'&&!session()?.feedback&&!session()?.done)safe(()=>{persistDraft();const wasActive=clockStart!==null;stopClock();mutate(s=>{s.session.paused=true;if(wasActive)s.session.current.interruptions++})});});
}
async function init(){
 if(!navigator.locks){notice('This browser does not support the single-session lock. Use a current desktop Chrome or Brave.');return;}
 // Exclusive lifetime lock prevents simultaneous writers in two tabs.
 navigator.locks.request('math-practice-m3-session',{ifAvailable:true},async lock=>{
 if(!lock){notice('Math Practice is open in another tab. Close it and reload here.');return;}
 try{st=store(localStorage,KEY);if(session()&&!session().done&&!session().paused)mutate(s=>{s.session.paused=true;s.session.current.interruptions++});
 const config=JSON.parse(sessionStorage.getItem(CONF)||sessionStorage.getItem('math-practice:m2:config')||'null');if(config&&validEndpoint(config.endpoint)&&validKey(config.key)){$('endpoint').value=config.endpoint;$('key').value=config.key;}
 // Fail closed: no alternative plain-text math editor or external CDN fallback.
 await Promise.race([customElements.whenDefined('math-field'),new Promise((_,reject)=>setTimeout(()=>reject(Error('Editor unavailable')),5000))]);
 if(typeof $('answer').insert!=='function')throw Error('Editor unavailable');if(window.MathfieldElement){MathfieldElement.soundsDirectory=null;MathfieldElement.plonkSound=null;MathfieldElement.keypressSound=null;}ready=true;wire();showHome();notice('Engineering preview — local demonstrations only.');if(st.get().queue.length)drain();
 }catch(_){notice('Editor or local storage unavailable. This preview cannot run.');}
 await new Promise(()=>{});
 });
}
init();
