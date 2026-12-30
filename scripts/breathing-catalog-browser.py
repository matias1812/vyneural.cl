"""14 bilingual breathing recipes rendered in the real generator, local fixture only."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

# Exact order, labels, phase durations from the product contract. Keeping the
# historical eight first protects shared links, UX order and old selection IDs.
options = [
    ("steady-3", "Pulso suave", "Gentle pulse", "3–3"),
    ("steady-4", "Equilibrio", "Balance", "4–4"),
    ("steady-5", "Serenidad", "Serenity", "5–5"),
    ("long-exhale", "Calma sostenida", "Steady calm", "4–6"),
    ("gentle-exhale", "Ola serena", "Gentle wave", "3–5"),
    ("brief-hold", "Pausa tranquila", "Quiet pause", "4–2–6"),
    ("gentle-box", "Cadencia", "Cadence", "3–1–4–1"),
    ("box-4", "Cuadrada clásica", "Classic box", "4–4–4–4"),
    ("breeze-2-4", "Brisa", "Breeze", "2–4"),
    ("flow-3-4", "Flujo", "Flow", "3–4"),
    ("tide-4-5", "Marea", "Tide", "4–5"),
    ("horizon-5-6", "Horizonte", "Horizon", "5–6"),
    ("descent-3-6", "Descenso", "Descent", "3–6"),
    ("soft-box-3", "Cuadrada suave", "Gentle box", "3–3–3–3"),
]
root = Path(__file__).resolve().parents[1] / 'dist'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True,
        args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    ctx = browser.new_context(locale="es-CL",viewport={'width': 1024,'height': 800}, service_workers='block', reduced_motion='reduce')
    writes, errors = [], []
    def route(r):
        req=r.request
        path=urlparse(req.url).path
        if '/api/' in path:
            if req.method != 'GET':
                writes.append((path,req.method))
            if path.endswith('/payments/plans'):
                r.fulfill(status=200,json={'plans': {'monthly':{'amount':4990,'days':30},'annual':{'amount':29990,'days':365},'lifetime':{'amount':59990,'days':None}}})
            else:
                r.fulfill(status=404,json={})
        elif path == '/health':
            r.fulfill(status=200,json={'status':'ok'})
        elif req.url.startswith(origin+'/'):
            r.continue_()
        else:
            r.abort()
    ctx.route('**/*',route)
    ctx.add_init_script("""
      localStorage.setItem('ob-quickstart-v1','true');
      localStorage.setItem('vyneural-welcome-premium-v1','1');
      localStorage.setItem('vyneural-cookie-no-reminder-v3','1');
      sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
      for(const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
      if(!localStorage.getItem('vyneural-ui-language-v1')) localStorage.setItem('vyneural-ui-language-v1','es');
    """)
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    def ready():
        page.wait_for_function(f'window.__vyneural && document.querySelector("#breathing-protocol").options.length === {len(options)}')
        page.locator('#loader').wait_for(state='hidden',timeout=20000)
    page.goto(origin+'/',wait_until='domcontentloaded')
    ready()
    initial=page.evaluate('window.__vyneural.state()')
    if not page.locator('#breathing-toggle').is_visible():
        page.locator('#settings-toggle').click()
    page.locator('#breathing-toggle').check()
    select=page.locator('#breathing-protocol')
    def assert_options(language_index):
        assert select.locator('option').evaluate_all('els=>els.map(el=>el.value)')==[o[0] for o in options]
        assert select.locator('option').all_text_contents()==[f'{o[language_index]} · {o[3]} s' for o in options]
    assert_options(1)
    for id_,es,en,timings in options:
        select.select_option(id_)
        assert page.locator('#breathing-title').text_content()==es
        assert page.evaluate("JSON.parse(localStorage.getItem('ob-session-v1')).breathing")==id_
        assert page.evaluate('window.__vyneural.state()')==initial
    page.locator('.vy-language-toggle').select_option('en')
    page.wait_for_function("document.documentElement.dataset.uiLanguage==='en'")
    assert_options(2)
    assert select.input_value()=='soft-box-3'
    assert page.locator('#breathing-title').text_content()=='Gentle box'
    assert page.locator('#breathing-pace').text_content()=='12 s per cycle'
    page.locator('#session-share-btn').click()
    message=parse_qs(urlparse(page.locator('.session-dialog-whatsapp').get_attribute('href')).query)['text'][0]
    link=message.split('https://www.vyneural.cl/',1)[1]
    data=json.loads(parse_qs(urlparse(link).query)['session'][0])
    assert data['v']==1 and data['breathing']=='soft-box-3'
    assert data['base']==initial['base'] and data['beat']==initial['beat']
    assert 'autostart' not in parse_qs(urlparse(link).query)
    page.goto(origin+'/'+link,wait_until='domcontentloaded')
    ready()
    assert page.locator('#breathing-protocol').input_value()=='soft-box-3'
    assert page.locator('#breathing-title').text_content()=='Gentle box'
    assert not page.evaluate('window.__vyneural.state().playing')
    assert not [x for x in writes if 'engagement' in x[0] or 'payment' in x[0]],writes
    assert not errors,errors
    print('14 exact options (ES/EN), real selector & persistence, unchanged audio parameters, shared link restored paused: PASS',flush=True)
    ctx.close()
    browser.close()
server.shutdown()
