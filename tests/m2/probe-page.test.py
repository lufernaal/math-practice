import json, subprocess, time, sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8765','-d','/home/claude/math-practice'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
EP='https://script.google.com/macros/s/AKfycbTEST_abc-123/exec'; KEY='a'*64
mode={'m':'ok'}; seen=set(); res=[]
def handle(route):
    body=json.loads(route.request.post_data)
    if mode['m']=='down': return route.abort()
    if mode['m']=='badack': return route.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':True,'version':'m2-probe-1','id':'probe-'+'f'*32,'op':body['op'],'count':1,'literal':True,'duplicate':False}))
    if body['key']!=KEY: return route.fulfill(status=200,content_type='application/json',body='{"ok":false,"code":"DENIED"}')
    if body['id']=='invalid': return route.fulfill(status=200,content_type='application/json',body='{"ok":false,"code":"INVALID"}')
    dup=body['id'] in seen; seen.add(body['id'])
    route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'ok':True,'version':'m2-probe-1','id':body['id'],'op':body['op'],'count':1,'literal':True,'duplicate':dup}))
def t(n,c): res.append(c); print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(); pg=ctx.new_page(); errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.route('https://script.google.com/**',handle)
    pg.goto('http://localhost:8765/m2/index.html')
    q=lambda: pg.text_content('#queue'); out=lambda: pg.text_content('#result')
    click=lambda i: (pg.click('#'+i), pg.wait_for_timeout(300))
    pg.fill('#endpoint',EP); pg.fill('#key',KEY); click('save')
    click('new'); t('queued 1', 'Queued: 1' in q())
    mode['m']='down'; click('send'); t('network failure keeps queue','Queued: 1' in q() and 'retained' in out())
    pg.reload(); pg.wait_for_timeout(300); t('queue survives reload','Queued: 1' in q()); t('config restored in tab', pg.input_value('#endpoint')==EP)
    mode['m']='badack'; click('send'); t('mismatched ack keeps queue','Queued: 1' in q())
    mode['m']='ok'; click('send'); t('matching ack clears queue','Queued: 0' in q() and 'duplicate=false' in out())
    click('repeat'); t('repeat reports duplicate','exactly one' in out())
    click('read'); t('read confirmed','readback confirmed' in out())
    click('denied'); t('wrong key rejection confirmed','DENIED confirmed' in out())
    click('invalid'); t('invalid rejection confirmed','INVALID confirmed' in out())
    click('concurrent'); t('concurrent duplicate check', 'passed' in out())
    with pg.expect_download() as d: pg.click('#export')
    data=open(d.value.path()).read(); t('export has no key', KEY not in data)
    t('no console errors (CSP etc.)', not errs); print(errs)
    b.close()
srv.terminate(); print(f"{sum(res)}/{len(res)} passed")
