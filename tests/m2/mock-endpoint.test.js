// Mock Apps Script runtime and exercise apps-script/Code.gs doPost/initializeM2.
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(process.argv[2],'utf8');
function makeSheet(name){const rows=[];return{name,rows,
 getLastRow:()=>rows.length,getLastColumn:()=>rows[0]?rows[0].length:0,getMaxColumns:()=>26,insertColumnsAfter(){},setFrozenRows(){},
 appendRow(r){rows.push(r.map(v=>typeof v==='string'&&v.startsWith("'")?{v:v.slice(1),f:''}:typeof v==='string'&&v.startsWith('=')?{v:'2',f:v}:{v,f:''}));},
 getRange(r,c,nr=1,nc=1){const self=this;return{
  setValues(vals){vals.forEach((row,i)=>{rows[r-1+i]=row.map(v=>({v,f:''}))});return{setFontWeight(){}}},
  getValues(){const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const cell=(rows[r-1+i]||[])[c-1+j];row.push(cell?cell.v:'')}out.push(row)}return out},
  getValue(){return((rows[r-1]||[])[c-1]||{v:''}).v},getFormula(){return((rows[r-1]||[])[c-1]||{f:''}).f},getRow:()=>r,
  createTextFinder(t){return{matchEntireCell(){return this},matchCase(){return this},findAll(){const hits=[];for(let i=0;i<nr;i++){const cell=(rows[r-1+i]||[])[c-1];if(cell&&cell.v===t)hits.push(self.getRange(r+i,c))}return hits}}}
 }}}}
const sheets={};const ss={getId:()=>'SHEET1',getSheetByName:n=>sheets[n]||null,insertSheet:n=>(sheets[n]=makeSheet(n))};
const props={};const ctx={
 SpreadsheetApp:{getActiveSpreadsheet:()=>ss,openById:id=>id==='SHEET1'?ss:null,flush(){}},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v}})},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
 ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType(){return{body:JSON.parse(s)}}})},
 JSON,Object,Array,Date,Error};
vm.createContext(ctx);vm.runInContext(src,ctx);
const KEY='a'.repeat(64),post=o=>ctx.doPost({postData:{contents:typeof o==='string'?o:JSON.stringify(o)}}).body;
const id='probe-'+'0123456789abcdef'.repeat(2);let pass=0,fail=0;
const t=(name,cond)=>{cond?pass++:fail++;console.log((cond?'PASS ':'FAIL ')+name)};
t('not configured before init/key',post({version:'m2-probe-1',op:'write',id,key:KEY}).code==='DENIED');
ctx.initializeM2();props.MP_ACCESS_KEY=KEY;
t('12 tabs created',Object.keys(sheets).length===12);
t('init idempotent',(()=>{try{ctx.initializeM2();return true}catch(e){return false}})());
t('wrong key denied',post({version:'m2-probe-1',op:'write',id,key:'b'+KEY.slice(1)}).code==='DENIED');
t('short key denied',post({version:'m2-probe-1',op:'write',id,key:'abc'}).code==='DENIED');
t('malformed json invalid',post('{nope').code==='INVALID');
t('extra key invalid',post({version:'m2-probe-1',op:'write',id,key:KEY,x:1}).code==='INVALID');
t('bad id invalid',post({version:'m2-probe-1',op:'write',id:'probe-zz',key:KEY}).code==='INVALID');
t('bad op invalid',post({version:'m2-probe-1',op:'delete',id,key:KEY}).code==='INVALID');
t('oversize invalid',post('x'.repeat(3000)).code==='INVALID');
t('read before write not found',post({version:'m2-probe-1',op:'read',id,key:KEY}).code==='NOT_FOUND');
t('no rows after rejected calls',sheets.M2_Test.rows.length===1);
const w1=post({version:'m2-probe-1',op:'write',id,key:KEY});t('first write ok, duplicate=false',w1.ok&&w1.duplicate===false);
const w2=post({version:'m2-probe-1',op:'write',id,key:KEY});t('repeat write ok, duplicate=true',w2.ok&&w2.duplicate===true);
t('exactly one data row',sheets.M2_Test.rows.length===2);
t('fixture stored literal, no formula',sheets.M2_Test.rows[1][2].f===''&&sheets.M2_Test.rows[1][2].v==='=1+1');
const r=post({version:'m2-probe-1',op:'read',id,key:KEY});t('read ok',r.ok&&r.count===1);
t('Attempts untouched',sheets.Attempts.rows.length===1);
props.MP_ACCESS_KEY='c'.repeat(64);t('rotated: old key denied',post({version:'m2-probe-1',op:'read',id,key:KEY}).code==='DENIED');
t('rotated: new key works',post({version:'m2-probe-1',op:'read',id,key:'c'.repeat(64)}).ok===true);
t('GET rejected',ctx.doGet().body.code==='POST_REQUIRED');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
