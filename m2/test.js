'use strict';
const VERSION='m2-probe-1', PREFIX='math-practice:m2:', $=id=>document.getElementById(id);
const pendingKey=PREFIX+'pending', lastKey=PREFIX+'last', configKey=PREFIX+'config';
let busy=false;
const validId=id=>typeof id==='string' && /^probe-[a-f0-9]{32}$/.test(id);
const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
const newId=()=> 'probe-'+hex(16);
const validEndpoint=url=>/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url);
const validKey=key=>/^[a-f0-9]{64}$/.test(key);
function state(){return {pending:localStorage.getItem(pendingKey),last:localStorage.getItem(lastKey)}}
function display(){const s=state();$('queue').textContent='Queued: '+(validId(s.pending)?'1':'0')+' · acknowledged: '+(validId(s.last)?'available':'none')}
function output(message){$('result').textContent=message}
function config(){const endpoint=$('endpoint').value.trim(),key=$('key').value.trim();if(!validEndpoint(endpoint)||!validKey(key))throw Error('Enter a valid deployment URL and local key.');return{endpoint,key}}
async function call(op,id,variant='normal'){
  const {endpoint,key}=config();
  const sentKey=variant==='denied'?(key[0]==='a'?'b':'a')+key.slice(1):key;
  const body=JSON.stringify({version:VERSION,op,id,key:sentKey});
  const ctl=new AbortController();const timeout=setTimeout(()=>ctl.abort(),20000);
  try {
    const response=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body,signal:ctl.signal});
    if(!response.ok || response.type==='opaque')throw Error('No readable HTTP acknowledgement.');
    const result=await response.json();
    if(variant==='denied'||variant==='invalid'){
      const code=variant==='denied'?'DENIED':'INVALID';
      if(result.ok!==false||result.code!==code)throw Error('Expected rejection not confirmed.');
      return code+' confirmed.';
    }
    if(result.ok!==true||result.version!==VERSION||result.id!==id||result.op!==op||result.count!==1||result.literal!==true||typeof result.duplicate!=='boolean')throw Error('Matching acknowledgement not received.');
    return result;
  } catch(e) { throw Error(e.name==='AbortError'?'Request timed out. Queue retained.':'Transport or acknowledgement failed. Queue retained.'); }
  finally{clearTimeout(timeout)}
}
function idFrom(name){const id=state()[name];if(!validId(id))throw Error('No valid '+name+' record.');return id}
function queue(){if(state().pending)throw Error('A queued record already exists. Retry it first.');const id=newId();localStorage.setItem(pendingKey,id);return id}
async function send(){const id=idFrom('pending');const r=await call('write',id);localStorage.setItem(lastKey,id);if(localStorage.getItem(pendingKey)===id)localStorage.removeItem(pendingKey);return 'Acknowledged one literal synthetic row; duplicate='+r.duplicate;}
function run(id,fn){$(id).addEventListener('click',async()=>{if(busy)return;busy=true;try{output(await fn());}catch(e){output(e.message||'Test failed.');}finally{busy=false;try{display()}catch(_){output('Browser storage unavailable. No data should be collected.')}}})}
run('generate',()=>{$('key').value=hex(32);return 'Key generated locally; show and copy it into script properties.'});
run('show',()=>{$('key').type=$('key').type==='password'?'text':'password';return 'Key visibility toggled.'});
run('save',()=>{sessionStorage.setItem(configKey,JSON.stringify(config()));return 'Connection remembered for this tab.'});
run('forget',()=>{sessionStorage.removeItem(configKey);$('key').value='';$('key').type='password';$('endpoint').value='';return 'Connection forgotten.'});
run('new',()=>{queue();return 'Synthetic record queued locally.'});
run('send',send);
run('repeat',async()=>{const r=await call('write',idFrom('last'));if(!r.duplicate)throw Error('Duplicate not confirmed.');return 'Repeat acknowledged; exactly one row remains.'});
run('read',async()=>{await call('read',idFrom('last'));return 'Authenticated readback confirmed one literal row.'});
run('denied',()=>call('read',idFrom('last'),'denied'));
run('invalid',()=>call('write','invalid','invalid'));
run('concurrent',async()=>{const id=queue();const rs=await Promise.all([call('write',id),call('write',id)]);if(rs.filter(r=>r.duplicate===false).length!==1)throw Error('Expected exactly one new row. Queue retained.');localStorage.setItem(lastKey,id);if(localStorage.getItem(pendingKey)===id)localStorage.removeItem(pendingKey);return 'Concurrent duplicate check passed.'});
run('export',()=>{const blob=new Blob([JSON.stringify({version:VERSION,pending:state().pending,last:state().last})],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='math-practice-synthetic-queue.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return 'Synthetic queue export requested. No key included.'});
window.addEventListener('online',()=>{if(!busy&&validId(state().pending)&&validEndpoint($('endpoint').value.trim())&&validKey($('key').value.trim()))$('send').click()});
try{const saved=JSON.parse(sessionStorage.getItem(configKey)||'null');if(saved&&validEndpoint(saved.endpoint)&&validKey(saved.key)){$('endpoint').value=saved.endpoint;$('key').value=saved.key}display()}catch(_){output('Browser storage unavailable or invalid. Test cannot resume.')}
