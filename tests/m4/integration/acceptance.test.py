# M4 browser acceptance checks (docs/M4_SETUP.md, "Required review", item 2) in real Chromium with a
# mocked M4 endpoint and synthetic input only. Complements placement-browser.test.py (full first pass).
# Run: python3 tests/m4/integration/acceptance.test.py   (exits nonzero on any failure)
import subprocess, sys, time, json, pathlib
from playwright.sync_api import sync_playwright
ROOT = str(pathlib.Path(__file__).resolve().parents[3])
PORT = 8781
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f'http://localhost:{PORT}/engine/placement.html'
EP = 'https://script.google.com/macros/s/AKfycbTEST_m4/exec'; KEY = 'c' * 64
SKEY = 'math-practice:m4:private'
res = []
def t(n, c, x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ') + n + ('' if c else ' — ' + str(x)[:300]))

class Mock:
    def __init__(s): s.mode = 'ok'; s.enabled = True; s.rows = {}; s.urls = []; s.writes = 0
    def __call__(s, route):
        s.urls.append(route.request.url)
        if s.mode == 'offline': return route.abort('internetdisconnected')
        b = json.loads(route.request.post_data)
        rep = lambda o: route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(o))
        if b.get('key') != KEY: return rep({'ok': False, 'code': 'DENIED'})
        if b['op'] == 'capability': return rep({'ok': True, 'version': 'm4-record-1', 'op': 'capability', 'environment': b['environment'], 'enabled': s.enabled, 'policyVersion': 'placement-3'})
        if s.mode == 'reject': return rep({'ok': False, 'code': 'INVALID_ROW'})
        if s.mode == 'malformed': return rep({'ok': True, 'op': b['op'], 'id': b['id']})
        i = b['id']; dup = i in s.rows
        if dup and s.rows[i]['row'] != b['row']: return rep({'ok': False, 'code': 'PAYLOAD_CONFLICT'})
        s.rows[i] = {'kind': b['kind'], 'env': b['environment'], 'row': b['row']}; s.writes += 1
        rep({'ok': True, 'version': 'm4-record-1', 'op': b['op'], 'environment': b['environment'], 'kind': b['kind'], 'id': i, 'count': 1, 'duplicate': dup, 'literal': True})

def open_page(p, mock, release=True, warm=True, key=KEY):
    br = p.chromium.launch(); ctx = br.new_context(viewport={'width': 1366, 'height': 900}); ctx.route('https://script.google.com/**', mock)
    if not release: ctx.route('**/engine/m4-release.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body='export const PLACEMENT_RELEASE_READY = false;'))
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1500)
    if warm:  # ungraded familiarization already covered by placement-browser.test.py; mark it complete for these checks
        pg.evaluate("""async k=>{const c=await import('/content/index.js');const v='mathlive-0.107.1:'+c.CONTENT_VERSION+':'+c.familiarization.length;
          localStorage.setItem(k,JSON.stringify({version:1,familiarization:c.familiarization.length,familiarizationVersion:v,session:null,queue:[],testBatch:null}))}""", SKEY)
        pg.reload(); pg.wait_for_timeout(1500)
    pg.click('#setup summary'); pg.fill('#endpoint', EP); pg.fill('#key', key); pg.click('#remember'); pg.wait_for_timeout(300)
    return br, ctx, pg, errs

st = lambda pg: pg.evaluate(f"JSON.parse(localStorage.getItem('{SKEY}'))")
note = lambda pg: pg.text_content('#notice')
def check(pg): pg.click('#check'); pg.wait_for_timeout(1200)
def wait_drain(pg, ms=4000):
    end = time.time() + ms / 1000
    while time.time() < end and st(pg)['queue']: pg.wait_for_timeout(200)
def answer_canonical(pg):
    c = st(pg)['session']['current']
    if c['responseKind'] == 'text': pg.fill('#text-answer', 'synthetic text answer'); pg.wait_for_timeout(150); pg.click('#submit')
    else:
        pg.evaluate("v=>{const m=document.getElementById('answer');m.value=v;m.dispatchEvent(new Event('input',{bubbles:true}))}", c['item']['expected']['answer']); pg.wait_for_timeout(350); pg.click('#submit')
    pg.wait_for_timeout(300)
def attempts(mock): return [v['row'] for v in mock.rows.values() if v['kind'] == 'attempt']

with sync_playwright() as p:
    # 0. root page directs to the placement and exposes no demonstrations
    br = p.chromium.launch(); hp = br.new_page(); hp.goto(f'http://localhost:{PORT}/'); hp.wait_for_timeout(500)
    links = hp.eval_on_selector_all('a', 'as=>as.map(a=>a.getAttribute("href"))')
    t('home page: one link, to the placement; no demo buttons', links == ['engine/placement.html'] and hp.locator('button').count() == 0, links)
    import re as _re; t('repository release flag is true', 'PLACEMENT_RELEASE_READY = true' in open(ROOT + '/engine/m4-release.js').read()); br.close()
    # 1. release flag false blocks collection even with an enabled server
    m = Mock(); br, ctx, pg, errs = open_page(p, m, release=False); check(pg)
    t('release flag false: not released, start disabled', 'not released' in note(pg) and pg.is_disabled('#start'), note(pg)); br.close()
    # 2. wrong credentials
    m = Mock(); br, ctx, pg, errs = open_page(p, m, key='d' * 64); check(pg)
    t('wrong key: availability not verified, start disabled', 'could not be verified' in note(pg) and pg.is_disabled('#start'), note(pg)); br.close()
    # 3. server gate off
    m = Mock(); m.enabled = False; br, ctx, pg, errs = open_page(p, m); check(pg)
    t('MP_M4_ENABLED off: collection disabled, start disabled', 'disabled' in note(pg) and pg.is_disabled('#start'), note(pg)); br.close()
    # 4. familiarization required
    m = Mock(); br, ctx, pg, errs = open_page(p, m, warm=False); check(pg)
    t('familiarization incomplete: start disabled', pg.is_disabled('#start') and 'familiarization' in note(pg), note(pg)); br.close()

    # 5. main session checks
    m = Mock(); br, ctx, pg, errs = open_page(p, m); check(pg)
    t('verified availability enables start', not pg.is_disabled('#start'), note(pg))
    pg.click('#start'); pg.wait_for_timeout(1000)
    t('session row written', any(v['kind'] == 'session' for v in m.rows.values()))
    # invalid / empty input keeps the item open
    cid = st(pg)['session']['current']['id']
    if st(pg)['session']['current']['responseKind'] == 'math':
        pg.click('#answer'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
        t('empty entry keeps item open, no record', st(pg)['session']['current']['id'] == cid and not attempts(m), pg.text_content('#feedback'))
    # double Enter records once
    c = st(pg)['session']['current']
    if c['responseKind'] == 'math':
        pg.evaluate("v=>{const m=document.getElementById('answer');m.value=v;m.dispatchEvent(new Event('input',{bubbles:true}))}", c['item']['expected']['answer']); pg.wait_for_timeout(400)
        pg.focus('#answer'); pg.keyboard.press('Enter'); pg.keyboard.press('Enter'); pg.wait_for_timeout(600); wait_drain(pg)
        t('double Enter records exactly one attempt', len(attempts(m)) == 1, len(attempts(m)))
    # four non-answers, with work and modality preserved
    labels = [("I don't know how to do this", 'dont_know_how'), ("I don't understand what is being asked", 'dont_understand_question'), ("I don't recognise the notation", 'dont_recognise_notation'), ("I started but can't finish", 'started_cant_finish')]
    for lab, code in labels:
        cur = st(pg)['session']['current']['id']; pg.fill('#work', f'synthetic work for {code}'); pg.select_option('#modality', 'paper'); pg.wait_for_timeout(150)
        pg.click(f'text={lab}'); pg.wait_for_timeout(500); wait_drain(pg)
        row = next((r for r in attempts(m) if r[0] == cur), None)
        t(f'non-answer {code}: own category, work and modality kept', row and row[12] == code and code in row[11] and row[23] == 'paper', row and row[11:13])
    # technical issue exclusion
    cur = st(pg)['session']['current']['id']; pg.click('#issue-box summary'); pg.wait_for_timeout(150); pg.click('#exclude'); pg.wait_for_timeout(500); wait_drain(pg)
    row = next((r for r in attempts(m) if r[0] == cur), None); ev = [v['row'] for v in m.rows.values() if v['kind'] == 'event']
    t('reported technical failure: invalid attempt + item_excluded event', row and row[12] == 'invalid' and any(e[3] == 'item_excluded' and e[4] == cur for e in ev), row and row[12])
    # answer items until a text item and a confidence item have been seen
    seen_text = seen_conf = False; feedback_seen = []
    for _ in range(140):
        s = st(pg)['session']
        if s['done']: break
        c = s['current']
        if c['responseKind'] == 'text' and not seen_text:
            t('text item: symbol panel disabled, textarea shown', all(pg.eval_on_selector_all('#symbols button', 'bs=>bs.map(b=>b.disabled)')) and pg.is_visible('#text-answer')); seen_text = True
        if c['selection'].get('confidenceRequested') and not seen_conf:
            t('confidence control shown when requested', pg.is_visible('#confidence-box'))
            pg.select_option('#confidence', 'high'); pg.wait_for_timeout(150); cid = c['id']; answer_canonical(pg); wait_drain(pg)
            row = next((r for r in attempts(m) if r[0] == cid), None); d = json.loads(row[8]) if row else {}
            t('confidence recorded in displayed_item', d.get('confidenceRequested') is True and d.get('confidence') == 'high', d); seen_conf = True; continue
        if seen_text and seen_conf: break
        if c['responseKind'] == 'math' and not c['selection'].get('confidenceRequested') and len(attempts(m)) % 3 == 0: pg.click("text=I don't know how to do this"); pg.wait_for_timeout(300)
        else: answer_canonical(pg)
        fb = pg.text_content('#feedback').strip()
        if fb: feedback_seen.append(fb)
    t('a text item was presented', seen_text); t('a confidence item was presented', seen_conf)
    t('no correctness feedback', not [f for f in feedback_seen if 'correct' in f.lower() or 'wrong' in f.lower()], feedback_seen[:3])
    # offline: queue retained; reconnect without reload drains
    wait_drain(pg); ctx.set_offline(True); m.mode = 'offline'
    cur = st(pg)['session']['current']['id']; pg.click("text=I don't know how to do this"); pg.wait_for_timeout(800)
    t('offline: response kept in local queue', any(e['row'][0] == cur for e in st(pg)['queue']))
    m.mode = 'ok'; ctx.set_offline(False); pg.wait_for_timeout(300); wait_drain(pg, 6000)
    t('reconnect without reload: queue drained', st(pg)['queue'] == [] and cur in m.rows, len(st(pg)['queue']))
    # malformed acknowledgement and server rejection keep the record queued
    for mode in ['malformed', 'reject']:
        m.mode = mode; cur = st(pg)['session']['current']['id']; pg.click("text=I don't know how to do this"); pg.wait_for_timeout(1200)
        t(f'{mode} acknowledgement: record stays queued', any(e['row'][0] == cur for e in st(pg)['queue']), len(st(pg)['queue']))
        m.mode = 'ok'; pg.click('#pause'); pg.wait_for_timeout(300); pg.click('#sync'); wait_drain(pg, 6000)
        t(f'after {mode}: retry drains, no duplicate rows', st(pg)['queue'] == [] and m.writes == len(m.rows), (len(st(pg)['queue']), m.writes, len(m.rows)))
        check(pg); pg.click('#resume'); pg.wait_for_timeout(600)
    # second tab
    pg2 = ctx.new_page(); pg2.goto(URL); pg2.wait_for_timeout(1500)
    t('second tab refused by session lock', 'another tab' in pg2.text_content('#notice'), pg2.text_content('#notice')); pg2.close()
    # startup drain: queue while offline, reload online with remembered connection
    ctx.set_offline(True); m.mode = 'offline'; cur = st(pg)['session']['current']['id']; pg.click("text=I don't know how to do this"); pg.wait_for_timeout(800)
    t('offline record queued before reload', any(e['row'][0] == cur for e in st(pg)['queue']))
    m.mode = 'ok'; ctx.set_offline(False); pg.reload(); pg.wait_for_timeout(2500); wait_drain(pg, 6000)
    t('startup drain after reload', st(pg)['queue'] == [] and cur in m.rows, len(st(pg)['queue']))
    t('interrupted session recovered as paused', st(pg)['session']['paused'] is True)
    # planner build mismatch on resume
    pg.evaluate(f"k=>{{const s=JSON.parse(localStorage.getItem(k));s.session.plannerBuild='placement-3.0-old';localStorage.setItem(k,JSON.stringify(s))}}", SKEY)
    pg.reload(); pg.wait_for_timeout(2000); pg.click('#setup summary'); check(pg); pg.click('#resume'); pg.wait_for_timeout(600)
    t('changed planner build: resume refused, session kept, collection blocked', st(pg)['session']['paused'] is True and st(pg)['session']['plannerBuild'] == 'placement-3.0-old' and pg.is_hidden('#question') and 'Unable' in note(pg), note(pg))
    pg.evaluate(f"k=>{{const s=JSON.parse(localStorage.getItem(k));s.session.plannerBuild=undefined;localStorage.setItem(k,JSON.stringify(s))}}", SKEY)
    # credentials never in URLs
    t('key never appears in any request URL', all(KEY not in u for u in m.urls))
    t('no page errors', not errs, errs[:3]); br.close()

    # 6. storage failure during a session blocks advancement and offers export
    m = Mock(); br, ctx, pg, errs = open_page(p, m); check(pg); pg.click('#start'); pg.wait_for_timeout(1000)
    before = len(st(pg)['queue']) + len(m.rows); cur = st(pg)['session']['current']['id']
    pg.evaluate("()=>{const f=function(){throw new DOMException('quota','QuotaExceededError')};Object.defineProperty(Storage.prototype,'setItem',{value:f,configurable:true});return true}")
    pg.click("text=I don't know how to do this"); pg.wait_for_timeout(600)
    t('storage failure: submission blocked, recovery export offered', pg.is_disabled('#submit') and pg.is_visible('#emergency-export'), note(pg))
    t('storage failure: stored item unchanged (no silent advance)', st(pg)['session']['current']['id'] == cur)
    with pg.expect_download() as dl: pg.click('#emergency-export')
    data = json.loads(open(dl.value.path()).read())
    t('recovery export has saved state, no connection settings', data.get('format') == 'math-practice-m4-recovery' and KEY not in json.dumps(data) and EP not in json.dumps(data))
    br.close()

    # 7. queue cap while offline
    m = Mock(); br, ctx, pg, errs = open_page(p, m); check(pg); pg.click('#start'); pg.wait_for_timeout(1000); wait_drain(pg)
    ctx.set_offline(True); m.mode = 'offline'; capped = False
    for _ in range(130):
        n = len(st(pg)['queue']); pg.click("text=I don't know how to do this"); pg.wait_for_timeout(420)
        if 'Synchronize' in pg.text_content('#feedback'): capped = True; break
        if st(pg)['session']['done']: break
    q = st(pg)['queue']
    t('queue cap: submission refused near the limit, nothing lost', capped and len(q) <= 100 and len(set(e['row'][0] for e in q)) == len(q), (capped, len(q)))
    m.mode = 'ok'; ctx.set_offline(False); pg.wait_for_timeout(300); wait_drain(pg, 30000)
    t('queue cap: all records drain after reconnect', st(pg)['queue'] == [], len(st(pg)['queue']))
    br.close()

srv.terminate()
print(f'\n{sum(res)}/{len(res)} passed'); sys.exit(0 if all(res) else 1)
