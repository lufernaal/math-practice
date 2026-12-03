# Full placement pass in Chromium: engine + real content + real planner, mocked M4 endpoint.
# Run: python3 tests/m4/integration/placement-browser.test.py ; then validate rows:
#      node tests/m4/integration/validate-rows.cjs apps-script/Code.gs /tmp/m4-rows.json
import subprocess, sys, time, json, os
from playwright.sync_api import sync_playwright
import pathlib
ROOT=str(pathlib.Path(__file__).resolve().parents[3])
srv=subprocess.Popen([sys.executable,'-m','http.server','8780','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
EP='https://script.google.com/macros/s/AKfycbTEST_m4/exec'; KEY='c'*64
rows={}; calls=[]; res=[]
def t(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n+('' if c else ' — '+str(x)[:300]))
def mock(route):
    b=json.loads(route.request.post_data); calls.append((b.get('op'),b.get('kind')))
    rep=lambda o: route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(o))
    if b.get('key')!=KEY: return rep({'ok':False,'code':'DENIED'})
    if b['op']=='capability': return rep({'ok':True,'version':'m4-record-1','op':'capability','environment':b['environment'],'enabled':True,'policyVersion':'placement-3'})
    i=b['id']; dup=i in rows
    if dup and rows[i]['row']!=b['row']: return rep({'ok':False,'code':'PAYLOAD_CONFLICT'})
    rows[i]={'kind':b['kind'],'env':b['environment'],'row':b['row']}
    rep({'ok':True,'version':'m4-record-1','op':b['op'],'environment':b['environment'],'kind':b['kind'],'id':i,'count':1,'duplicate':dup,'literal':True})
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1366,'height':900}); ctx.route('https://script.google.com/**',mock)
    # Release flag is overridden in the browser only; the repository file stays false.
    ctx.route('**/engine/m4-release.js',lambda r: r.fulfill(status=200,content_type='text/javascript',body='export const PLACEMENT_RELEASE_READY = true;'))
    pg=ctx.new_page(); errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
    pg.goto('http://localhost:8780/engine/placement.html'); pg.wait_for_timeout(2500)
    st=lambda: pg.evaluate("JSON.parse(localStorage.getItem('math-practice:m4:private'))")
    pg.click('#setup summary'); pg.fill('#endpoint',EP); pg.fill('#key',KEY); pg.click('#remember'); pg.wait_for_timeout(300)
    pg.click('#check'); pg.wait_for_timeout(1500)
    t('availability check requires familiarization first', 'familiarization' in pg.text_content('#notice'), pg.text_content('#notice'))
    t('start disabled before familiarization', pg.is_disabled('#start'))
    # ---- familiarization with real keyboard/panel ----
    pg.click('#warm'); pg.wait_for_timeout(400)
    assert pg.evaluate("document.getElementById('answer').smartSuperscript")==False, 'engine must disable smartSuperscript'  # set by engine since aa77997
    def sym(title): pg.click(f'#symbols button[title="Insert {title}"]'); pg.wait_for_timeout(80)
    def typ(s): pg.keyboard.type(s,delay=35)
    def key(*k):
        for x in k: pg.keyboard.press(x); pg.wait_for_timeout(30)
    steps=[lambda:typ('47'),lambda:typ('-12'),lambda:typ('3.25'),lambda:typ('3/4'),lambda:(typ('2/5'),key('ArrowRight'),typ('+1')),
      lambda:(typ('x^2'),key('ArrowRight')),lambda:(typ('x^2'),key('ArrowRight'),typ('+1')),lambda:(sym('√'),typ('2')),lambda:typ('3(x+2'),
      lambda:typ('x=5'),lambda:(typ('x'),sym('≤'),typ('3')),lambda:(typ('2'),sym('π')),lambda:(sym('log'),typ('2'),key('ArrowRight'),typ('8')),
      lambda:(sym('|x|'),typ('x-3')),lambda:(typ('5+3'),key('ArrowLeft','ArrowLeft','Backspace'),typ('6')),
      lambda:(typ('3e^2x'),key('ArrowRight')),lambda:(typ('1+-'),sym('√'),typ('2')),lambda:typ('x=2,x=-3'),lambda:typ('x>=2'),lambda:typ('(2,-3'),
      lambda:(sym('matrix'),typ('1'),key('Tab'),typ('2'),key('Tab'),typ('3'),key('Tab'),typ('4'))]
    done=0; stuck=None
    for k,s in enumerate(steps):
        pg.click('#answer'); key('Control+a','Backspace'); pg.wait_for_timeout(350); s(); pg.wait_for_timeout(120)
        v=pg.evaluate("document.getElementById('answer').value"); key('Enter'); pg.wait_for_timeout(400)
        if st()['familiarization']==k+1: done+=1
        else: stuck=(k+1,v); break
    t(f'familiarization: all {len(steps)} tasks accepted via real keyboard and panel', done==len(steps), stuck)
    # ---- start ----
    pg.click('#check'); pg.wait_for_timeout(1500)
    t('availability verified', 'verified' in pg.text_content('#notice'), pg.text_content('#notice'))
    pg.click('#start'); pg.wait_for_timeout(1500)
    s0=st(); t('session started with current item', s0['session'] and s0['session']['current'], s0.get('session'))
    LEVEL_OK=3; n=0; reloaded=False; first_id=None; feedback_seen=[]
    while n<400:
        s=st()['session']
        if s['done']: break
        c=s['current']
        if not c: pg.wait_for_timeout(300); continue
        n+=1
        if n==12 and not reloaded:
            first_id=c['id']; pg.click('#pause'); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(2500); pg.click('#setup summary'); pg.wait_for_timeout(200)
            pg.click('#check'); pg.wait_for_timeout(1200); pg.click('#resume'); pg.wait_for_timeout(1200); reloaded=True
            t('same item after pause + reload + resume', st()['session']['current']['id']==first_id); continue
        node=c['selection']['nodeId']; level=int(next(l for l in open(ROOT+'/curriculum/skills.csv') if l.startswith(node+',')).split(',')[3]) if False else None
        sel=c['selection']; item=c['item']
        lvl=[r for r in open(ROOT+'/curriculum/skills.csv').read().splitlines()[1:] if r.startswith(sel['nodeId']+',')][0]
        import csv, io; row=next(csv.reader(io.StringIO(lvl))); level=int(row[3])
        if n%7==0: pg.select_option('#modality','paper')
        if c['responseKind']=='text':
            pg.fill('#text-answer', item['expected']['answer'] if level<=LEVEL_OK else 'not sure'); pg.wait_for_timeout(100); pg.click('#submit')
        elif level<=LEVEL_OK:
            pg.evaluate("v=>{const m=document.getElementById('answer');m.value=v;m.dispatchEvent(new Event('input',{bubbles:true}))}", item['expected']['answer']); pg.wait_for_timeout(350); pg.click('#submit')
        else:
            pg.wait_for_timeout(350); pg.click("text=I don't know how to do this")
        pg.wait_for_timeout(250)
        fb=pg.text_content('#feedback').strip()
        if fb and 'Finish' not in fb and 'Enter a response' not in fb: feedback_seen.append(fb)
    s=st()['session']
    t('first pass completes', s['done'], n)
    rep=s.get('report') or {}
    t('report: firstPassOnly and 17 strands', rep.get('firstPassOnly') is True and len(rep.get('strands',{}))==17, list(rep.keys()))
    demo=sum(len(v['demonstrated']) for v in rep.get('strands',{}).values()); na=sum(len(v['notAcquired']) for v in rep.get('strands',{}).values())
    t('profile reflected: some demonstrated and some not acquired', demo>0 and na>0, (demo,na))
    t('no correctness feedback during assessment', not feedback_seen, feedback_seen[:3])
    pg.wait_for_timeout(2500)
    t('queue drained to mock endpoint', st()['queue']==[], len(st()['queue']))
    att=[v['row'] for v in rows.values() if v['kind']=='attempt']; ev=[v['row'] for v in rows.values() if v['kind']=='event']; ses=[v['row'] for v in rows.values() if v['kind']=='session']
    t('attempt rows written, 25 fields each', len(att)>=n-1 and all(len(r)==25 for r in att), (len(att),n))
    t('one session row, lifecycle events present', len(ses)==1 and any(r[3]=='first_pass_finished' for r in ev) and any(r[3]=='paused' for r in ev), [r[3] for r in ev])
    t('no console errors', not errs, errs[:3])
    json.dump({'attempts':att,'events':ev,'sessions':ses},open(os.environ.get('ROWS_OUT','/tmp/m4-rows.json'),'w'))
    print('items answered', n, 'attempt rows', len(att))
    br.close()
srv.terminate()
print(f"\n{sum(res)}/{len(res)} passed")
sys.exit(0 if all(res) else 1)
