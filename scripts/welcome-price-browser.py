"""First-entry welcome pricing regression with local synthetic billing fixtures only."""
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
        def visit(lang, plans, amount=None, days=None, daily=None):
            ctx = b.new_context(viewport={'width': 390, 'height': 844},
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
            ctx.add_init_script("""
                localStorage.setItem('ob-quickstart-v1', 'true');
                localStorage.setItem('vyneural-cookie-no-reminder-v3', '1');
                sessionStorage.setItem('vyneural-cookie-prompt-visit-v4', '1');
                for (const v of [2, 3, 4]) localStorage.setItem('vyneural-cookie-consent-v'+v, 'rejected');
                localStorage.setItem('vyneural-ui-language-v1', """+json.dumps(lang)+""");
            """)
            page = ctx.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(url + '/index.html', wait_until='domcontentloaded')
            modal = page.locator('#welcome-premium-modal')
            if amount is not None:
                modal.wait_for(state='visible', timeout=10000)
                assert modal.locator('.welcome-premium-price strong').inner_text() == amount
                assert modal.locator('.welcome-premium-price span').inner_text().strip() == days
                assert modal.locator('.welcome-premium-daily').inner_text() == daily
                assert modal.locator('.welcome-premium-reference, s, del').count() == 0
                assert 'NaN' not in modal.inner_text() and 'undefined' not in modal.inner_text()
                assert modal.locator('.price-celebration-label').text_content() == ('Precio actual del plan mensual' if lang == 'es' else 'Current monthly plan price')
                assert ('Renovación cada' if lang == 'es' else 'Renews every') in modal.inner_text()
                assert page.evaluate("localStorage.getItem('vyneural-welcome-premium-v1')") == '1'
                modal.locator('.welcome-premium-free').click()
                modal.wait_for(state='detached')
            else:
                page.wait_for_timeout(3000)
                assert not modal.count(), 'Invalid or absent plan must not show a welcome offer'
                assert page.evaluate("localStorage.getItem('vyneural-welcome-premium-v1')") is None
            assert requests, 'Billing catalogue fixture was not requested'
            assert not writes, writes
            assert not errors, errors
            ctx.close()

        visit('es', current, '$2.990', '/ 30 días', 'Menos de $100 al día')
        visit('en', current, '$2.990', '/ 30 days', 'Less than $100 a day')
        visit('en', {'monthly': {'amount': 4200, 'days': 28}},
              '$4.200', '/ 28 days', 'Equivalent to $150 a day')
        visit('es', {})
        visit('en', {'monthly': {'amount': 'unknown', 'days': 30}})
        visit('es', {'monthly': {'amount': 2990, 'days': 0}})
        b.close()
    print('Welcome price: 6 first-entry cases passed (ES/EN current, changed catalogue, missing/invalid).')
finally:
    server.shutdown()
