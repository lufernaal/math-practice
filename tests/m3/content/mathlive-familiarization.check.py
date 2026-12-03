# Real-editor check (optional, needs network for npm): see header in docs/HANDOFF.md M3 notes.
# Setup: mkdir ml && cd ml && npm i mathlive@0.107.1 && cp -r <repo>/content . && create page.html loading ./node_modules/mathlive/mathlive.min.mjs with <math-field id=mf>.
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8766'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
cases=[('fam-01-number','47',[]),('fam-02-negative','-12',[]),('fam-03-decimal','3.25',[]),
('fam-04-fraction','3/4',[]),('fam-05-fraction-exit','2/5',['ArrowRight'],'+1'),('fam-06-power','x^2',[]),
('fam-07-power-exit','x^2',['ArrowRight'],'+1'),('fam-09-parentheses','3(x+2',[]),('fam-10-equation','x=5',[]),
('fam-15-edit','5+3',['ArrowLeft','ArrowLeft'],'')]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); pg.goto('http://localhost:8766/page.html'); pg.wait_for_function("!!customElements.get('math-field')")
    out={}
    for c in cases:
        fid,typed,keys=c[0],c[1],c[2]; after=c[3] if len(c)>3 else ''
        pg.evaluate("document.getElementById('mf').value=''"); pg.click('#mf')
        pg.wait_for_timeout(150); pg.keyboard.type(typed, delay=60)
        for k in keys: pg.keyboard.press(k)
        if fid=='fam-15-edit': pg.keyboard.press('Backspace'); pg.keyboard.type('6')
        if after: pg.keyboard.type(after, delay=60)
        out[fid]=pg.evaluate("document.getElementById('mf').value")
    # symbol-panel style inserts
    for fid,ins in [('fam-08-sqrt','\\sqrt{2}'),('fam-11-inequality','x\\le 3'),('fam-12-pi','2\\pi'),('fam-13-log','\\log_{2}8'),('fam-14-abs','\\left|x-3\\right|')]:
        pg.evaluate("v=>{const m=document.getElementById('mf');m.value='';m.insert(v)}",ins); out[fid]=pg.evaluate("document.getElementById('mf').value")
    res=pg.evaluate("""async (out)=>{const {familiarization}=await import('./content/familiarization.js');
      return familiarization.map(f=>[f.id, out[f.id], out[f.id]!==undefined? f.check({latex:out[f.id]}):null])}""", out)
    for r in res: print(r)
    b.close()
srv.terminate()
