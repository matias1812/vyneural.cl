"""Returning-user inline pricing regression with local synthetic billing fixtures only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
import json
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'dist'
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
current = {'monthly': {'amount': 2990, 'days': 30},
           'annual': {'amount': 19990, 'days': 365},
           'lifetime': {'amount': 49990, 'days': None}}

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True,
            args=['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage',
                  '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        def visit(lang, plans, amount=None, days=None, daily=None, experienced=True, first_quickstart=False, native=False):
            ctx = b.new_context(locale="es-CL",viewport={'width': 390, 'height': 844},
                                service_workers='block', reduced_motion='reduce')
            requests, writes, errors = [], [], []
            def route(r):
                req = r.request
                path = urlparse(req.url).path
                if '/api/' in path:
                    if req.method != 'GET':
                        writes.append(path)
                    if path.endswith('/payments/plans'):
                        requests.append(path)
                        r.fulfill(status=200, json={'plans': plans})
                    else:
                        r.fulfill(status=200, json=[])
                elif req.url.startswith(url):
                    r.continue_()
                else:
                    r.abort()
            ctx.route('**/*', route)
            ctx.add_init_script(("""
                if (!FIRST_QUICKSTART) localStorage.setItem('ob-quickstart-v1', 'true');
                localStorage.setItem('vyneural-cookie-no-reminder-v3', '1');
                sessionStorage.setItem('vyneural-cookie-prompt-visit-v5', '1');
                for (const v of [2, 3, 4, 5]) localStorage.setItem('vyneural-cookie-consent-v'+v, 'rejected');
                localStorage.setItem('vyneural-ui-language-v1', """+json.dumps(lang)+""");
            """).replace("FIRST_QUICKSTART",str(first_quickstart).lower()))
            if native:
                ctx.add_init_script("""window.AndroidBridge = {version:'test',postMessage(raw){const m=JSON.parse(raw);return JSON.stringify({status:'OK',data:m.command==='GET_AUDIO_STATE'?{serviceRunning:false}:{}});}};""")
            if experienced:
                ctx.add_init_script("localStorage.setItem('ob-history-v1',JSON.stringify([{id:'meditacion',name:'Meditación',band:'theta',min:1,seconds:60,ts:Date.now()-86400000}]));")
            page = ctx.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(url + '/index.html', wait_until='domcontentloaded')
            modal = page.locator('#welcome-premium-modal')
            if native:
                modal.wait_for(state='visible', timeout=10000)
                assert modal.locator('.welcome-premium-price strong').inner_text()==amount
                assert modal.locator('.welcome-premium-price span').inner_text().strip()==days
                assert modal.locator('.welcome-premium-daily').inner_text()==daily
                assert 'Google Play' in modal.locator('.premium-offer-terms').inner_text()
                modal.locator('.welcome-premium-free').click()
                modal.wait_for(state='detached')
                assert not writes,writes
                assert not errors,errors
                ctx.close()
                return
            page.wait_for_timeout(3000)
            assert not modal.count(), 'Web entry must never show the automatic welcome modal'
            assert page.evaluate("localStorage.getItem('vyneural-welcome-premium-v1')") is None
            card=page.locator('#idle-premium')
            if amount is not None:
                card.wait_for(state='visible', timeout=10000)
                assert amount in card.inner_text() and days in card.inner_text()
                assert 'NaN' not in card.inner_text() and 'undefined' not in card.inner_text()
                assert card.locator('a').get_attribute('href')=='/premium?via=welcome#plan-monthly'
                page.locator('#loader').wait_for(state='detached',timeout=15000)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                if os.environ.get('FUNNEL_ARTIFACT_DIR') and lang=='es':
                    page.evaluate('scrollTo(0,0)')
                    page.screenshot(path=str(Path(os.environ['FUNNEL_ARTIFACT_DIR'])/'returning-mobile.png'))
                assert card.locator('a').inner_text()==('Comparar planes →' if lang=='es' else 'Compare plans →')
            else:
                assert not card.is_visible(), 'No valid price or no effective playback: no automatic offer'
            if experienced: assert requests, 'Billing catalogue fixture was not requested'
            else:
                assert not page.locator('#idle-premium').is_visible()
                assert not requests, 'First visit should not fetch automatic offer pricing'
                if first_quickstart: assert page.locator('#quickstart:not(.hidden)').is_visible()
            assert not writes, writes
            assert not errors, errors
            ctx.close()

        visit('es', current, experienced=False, first_quickstart=True)
        visit('es', current, '$2.990', '/ 30 días', 'Menos de $100 al día')
        visit('en', current, '$2.990', '/ 30 days', 'Less than $100 a day')
        visit('en', {'monthly': {'amount': 4200, 'days': 28}},
              '$4.200', '/ 28 days', 'Equivalent to $150 a day')
        visit('es', {})
        visit('en', {'monthly': {'amount': 'unknown', 'days': 30}})
        visit('es', {'monthly': {'amount': 2990, 'days': 0}})
        visit('es', current, '$2.990', '/ 30 días', 'Menos de $100 al día', native=True)
        b.close()
    print('Inline price: 7 web cases plus native welcome regression passed (ES/EN current, changed catalogue, missing/invalid).')
finally:
    server.shutdown()
