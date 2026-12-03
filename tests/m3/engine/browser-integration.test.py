# Browser integration test for the M3 engine (real Chromium + vendored MathLive, mocked Apps Script).
# Run from any directory: python3 tests/m3/engine/browser-integration.test.py  (needs playwright + chromium).
import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8771','-d',__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..','..'))],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
URL='http://localhost:8771/engine/preview.html'; EP='https://script.google.com/macros/s/AKfycbTEST_x/exec'; KEY='a'*64
res=[]; def_t=lambda n,c,extra='': (res.append((n,bool(c))), print(('PASS ' if c else 'FAIL ')+n+(' — '+str(extra) if extra and not c else '')))
t=def_t
server={}; calls=[]
def mock(route):
    body=json.loads(route.request.post_data); calls.append(body.get('op'))
    def reply(o): route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(o))
    if body.get('key')!=KEY: return reply({'ok':False,'code':'DENIED'})
    if body.get('version')!='m3-probe-1': return reply({'ok':False,'code':'INVALID'})
    i=body['id']
    if body['op']=='write':
        row=body['row']
        if row[11]!='=1+1': return reply({'ok':False,'code':'INVALID'})
        if i in server:
            if server[i]!=row: return reply({'ok':False,'code':'PAYLOAD_CONFLICT'})
            return reply({'ok':True,'version':'m3-probe-1','op':'write','id':i,'count':1,'duplicate':True,'literal':True})
        server[i]=row; return reply({'ok':True,'version':'m3-probe-1','op':'write','id':i,'count':1,'duplicate':False,'literal':True})
    if i in server: return reply({'ok':True,'version':'m3-probe-1','op':'read','id':i,'count':1,'duplicate':True,'literal':True})
    return reply({'ok':False,'code':'NOT_FOUND'})
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1366,'height':800},accept_downloads=True)
    ctx.route('https://script.google.com/**',mock)
    pg=ctx.new_page(); logs=[]; ext=[]
    pg.on('console',lambda m: logs.append(m.text) if m.type=='error' else None); pg.on('response',lambda r: logs.append('404 '+r.url) if r.status==404 else None); pg.on('pageerror',lambda e: logs.append(str(e)))
    pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith('http://localhost') else None)
    pg.goto(URL); pg.wait_for_function("document.getElementById('notice').textContent.includes('Engineering')")
    state=lambda: pg.evaluate("JSON.parse(localStorage.getItem('math-practice:m3:local'))")
    ans=lambda: pg.evaluate("document.getElementById('answer').value")
    def typ(s): pg.keyboard.type(s,delay=40)
    def key(*k):
        for x in k: pg.keyboard.press(x); pg.wait_for_timeout(30)
    def sym(label): pg.click(f'#symbols button[title="Insert {label}"]'); pg.wait_for_timeout(80)
    def clear(): pg.evaluate("document.getElementById('answer').value=''"); pg.click('#answer'); pg.wait_for_timeout(80)
    # ---------- familiarization ----------
    pg.click('#warm'); pg.wait_for_timeout(300)
    steps=[lambda:typ('47'),lambda:typ('-12'),lambda:typ('3.25'),lambda:typ('3/4'),
      lambda:(typ('2/5'),key('ArrowRight'),typ('+1')),lambda:typ('x^2'),lambda:(typ('x^2'),key('ArrowRight'),typ('+1')),
      lambda:(sym('√'),typ('2')),lambda:typ('3(x+2'),lambda:typ('x=5'),lambda:(typ('x'),sym('≤'),typ('3')),
      lambda:(typ('2'),sym('π')),lambda:(sym('log'),typ('2'),key('ArrowRight'),typ('8')),lambda:(sym('|x|'),typ('x-3')),
      lambda:(typ('5+3'),key('ArrowLeft','ArrowLeft','Backspace'),typ('6'))]
    famok=0; failed=[]
    for i,s in enumerate(steps):
        clear(); s(); v=ans(); key('Enter'); pg.wait_for_timeout(250)
        if state()['fam']==i+1: famok+=1
        else: failed.append((i+1,v)); pg.evaluate("v=>{const s=JSON.parse(localStorage.getItem('math-practice:m3:local'));}",0); break
    t('familiarization: all 15 tasks accepted with real keyboard and symbol panel', famok==15, failed)
    t('familiarization records nothing in a session', state()['session'] is None)
    # wrong copy is refused
    pg.click('#home-button') if pg.is_visible('#home-button') else None
    pg.wait_for_timeout(200)
    # ---------- assessment demo ----------
    pg.click('#assessment'); pg.wait_for_timeout(300)
    s=state(); c=s['session']['current']; aid=c['id']; p0=c['item']['parameters']
    t('item 0 is the addition fact', c['node']=='ARI-ADD-1D')
    pg.click('#answer'); key('Enter'); pg.wait_for_timeout(200)
    t('empty input keeps item open with incomplete message', state()['session']['index']==0 and 'incomplete' in pg.text_content('#feedback'))
    typ('3+'); key('Enter'); pg.wait_for_timeout(200)
    t('dangling operator keeps item open', state()['session']['index']==0 and state()['session']['current']['id']==aid)
    clear(); typ(str(p0['a']+p0['b'])); pg.keyboard.press('Enter'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    s=state(); t('Enter pressed twice records exactly one attempt', len(s['session']['records'])==1 and s['session']['index']==1, len(s['session']['records']))
    r0=s['session']['records'][0]; t('record 0 correct, 25 columns, same attempt id', r0[12]=='correct' and len(r0)==25 and r0[0]==aid, r0[12])
    fb=pg.text_content('#feedback').strip(); t('assessment mode shows no correctness feedback', fb=='' or 'incomplete' in fb, fb)
    # item 1: work + started_cant_finish
    pg.fill('#work','1/3 = 4/12 ... stuck'); pg.select_option('#modality','paper'); pg.click('#answer'); typ('7/')
    pg.click('text=I started but can\'t finish'); pg.wait_for_timeout(300)
    r1=state()['session']['records'][1]; t('non-answer recorded as its own category with work and modality preserved', r1[12]=='started_cant_finish' and 'stuck' in r1[11] and r1[23]=='paper', r1[12:13]+r1[23:24])
    t('partial editor entry preserved as evidence', '7' in r1[10], r1[10])
    # item 2: unsupported -> pending_review
    clear(); sym('√'); typ('4'); key('Enter'); pg.wait_for_timeout(300)
    r2=state()['session']['records'][2]; t('unsupported but complete answer → pending_review', r2[12]=='pending_review', r2[12])
    # item 3: pause / reload / resume
    c3=state()['session']['current']; pg.wait_for_timeout(1200); pg.click('#pause'); pg.wait_for_timeout(200)
    s=state(); act1=s['session']['current']['active']
    t('pause records active time and an interruption', act1>=800 and s['session']['current']['interruptions']>=1, act1)
    pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_function("document.getElementById('notice').textContent.includes('Engineering')")
    t('resume available after reload', pg.is_visible('#resume'))
    pg.click('#resume'); pg.wait_for_timeout(300)
    s=state(); t('same attempt id after reload', s['session']['current']['id']==c3['id'])
    t('paused + reload time not counted as active', s['session']['current']['active']<act1+400, (act1, s['session']['current']['active']))
    pg.click("text=I don't know how to do this"); pg.wait_for_timeout(300)
    s=state(); t('session done after 4 items, 4 records', s['session']['done'] and len(s['session']['records'])==4)
    t('no network requests during demo', not [u for u in ext if 'script.google' in u])
    ids=[r[0] for r in s['session']['records']]; t('attempt ids unique', len(set(ids))==4)
    t('active ms ≤ elapsed ms for every record', all(r[21]<=r[13] for r in s['session']['records']))
    # ---------- practice demo ----------
    pg.click('#practice'); pg.wait_for_timeout(300)
    s=state(); p=s['session']['current']['item']['parameters']; pg.click('#answer'); typ(str(p['a']+p['b']+1)); key('Enter'); pg.wait_for_timeout(300)
    s=state(); t('practice feedback shown only after record saved', len(s['session']['records'])==1 and pg.text_content('#feedback').startswith('Incorrect') and pg.is_visible('#next'))
    t('error tag off_by_one recorded', 'off_by_one' in s['session']['records'][0][16])
    pg.click('#next'); pg.wait_for_timeout(200); t('next item after feedback', state()['session']['index']==1 and not pg.is_visible('#next'))
    pg.click('#pause'); pg.wait_for_timeout(200)
    # ---------- second tab ----------
    pg2=ctx.new_page(); pg2.goto(URL); pg2.wait_for_timeout(1500)
    t('second tab refused by single-session lock', 'another tab' in pg2.text_content('#notice'), pg2.text_content('#notice')); pg2.close()
    # ---------- synthetic queue ----------
    pg.click('#setup summary'); pg.fill('#endpoint',EP); pg.fill('#key',KEY); pg.click('#remember'); pg.wait_for_timeout(300)
    pg.click('#queue'); pg.click('#sync'); pg.wait_for_timeout(600)
    t('fixed synthetic record sent and acknowledged', state()['queue']==[] and len(server)==1, pg.text_content('#notice'))
    pg.click('#verify'); pg.wait_for_timeout(1200)
    t('verify sequence (read, repeat, conflict, denied ×2, invalid) confirmed', pg.text_content('#notice').startswith('Verified'), pg.text_content('#notice'))
    t('typed demo answers never sent', all(r[11]=='=1+1' for r in server.values()))
    ctx.set_offline(True); pg.route('https://script.google.com/**', lambda r: r.abort('internetdisconnected'))
    pg.click('#queue'); pg.click('#sync'); pg.wait_for_timeout(800)
    t('offline: send fails, queue retained', len(state()['queue'])==1 and 'retained' in pg.text_content('#notice'), pg.text_content('#notice'))
    pg.unroute('https://script.google.com/**'); ctx.set_offline(False); pg.wait_for_timeout(1500)
    t('online event drains queue automatically without reload', state()['queue']==[] and len(server)==2, (state()['queue'], pg.text_content('#notice')))
    # startup drain
    pg.route('https://script.google.com/**', lambda r: r.abort()); pg.click('#queue'); pg.click('#sync'); pg.wait_for_timeout(500); pg.unroute('https://script.google.com/**')
    t('queued record survives a failed send', len(state()['queue'])==1)
    pg.reload(); pg.wait_for_timeout(2500)
    t('startup drain with remembered config', state()['queue']==[] and len(server)==3, state()['queue'])
    # mismatched ack keeps queue
    pg.route('https://script.google.com/**', lambda r: r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'ok':True,'version':'m3-probe-1','op':'write','id':'probe3-'+'f'*32,'count':1,'duplicate':False,'literal':True})))
    pg.click('#setup summary') if not pg.is_visible('#queue') else None
    pg.click('#queue'); pg.click('#sync'); pg.wait_for_timeout(600)
    t('mismatched acknowledgement keeps the queue', len(state()['queue'])==1)
    pg.unroute('https://script.google.com/**'); pg.click('#sync'); pg.wait_for_timeout(600)
    # export
    with pg.expect_download() as d: pg.click('#export')
    data=open(d.value.path()).read(); t('export contains no key or endpoint', KEY not in data and 'AKfycb' not in data)
    real=[l for l in logs if 'ERR_INTERNET_DISCONNECTED' not in l and 'ERR_FAILED' not in l]; t('no console errors (besides deliberately aborted requests)', not real, real[:3])
    t('no external requests except mocked endpoint', all('script.google.com' in u for u in ext), [u for u in ext if 'script.google' not in u][:3])
    # ---------- storage failure ----------
    ctx2=b.new_context(); pf=ctx2.new_page()
    pf.goto(URL); pf.wait_for_timeout(2000)
    pf.evaluate("()=>{Storage.prototype.setItem=function(){throw new DOMException('quota','QuotaExceededError')}; return 1}")
    pf.click('#assessment'); pf.wait_for_timeout(400)
    t('storage failure blocks start instead of losing evidence', 'could not be saved' in pf.text_content('#notice') or pf.is_hidden('#question'), pf.text_content('#notice'))
    # M2 page still works
    m2=ctx2.new_page(); m2.goto('http://localhost:8771/m2/'); m2.wait_for_timeout(500); t('M2 test page still loads', 'Logging connection test' in m2.text_content('h1'))
    b.close()
srv.terminate()
print(f"\n{sum(c for _,c in res)}/{len(res)} passed")
