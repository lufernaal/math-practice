const fs=require('fs'),vm=require('vm');
const ctx={SpreadsheetApp:{},PropertiesService:{},LockService:{},ContentService:{MimeType:{}},JSON,Object,Array,Date,Error,Number,Math,String};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
const d=JSON.parse(fs.readFileSync(process.argv[3],'utf8')); let bad=0;
for (const [kind,list] of [['attempt',d.attempts],['event',d.events],['session',d.sessions]]) for (const r of list) if(!ctx.m4ValidRow_(kind,'production',r)){bad++; if(bad<4) console.log('INVALID',kind,JSON.stringify(r).slice(0,300));}
console.log('rows',d.attempts.length+d.events.length+d.sessions.length,'invalid',bad);
const res={}; for (const r of d.attempts) res[r[12]]=(res[r[12]]||0)+1; console.log('results',res);
const strands={}; for (const r of d.attempts){const s=JSON.parse(r[8]).strand; strands[s]=(strands[s]||0)+1;} console.log('items per strand',strands);
