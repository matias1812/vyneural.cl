"""Real generator UI: saving the fixed 3737 Hz preset and reloading it from
'Mis sesiones guardadas' goes through the SAME Premium gate as the catalog
card, never the free portable-snapshot shortcut. Local static build and
explicitly mocked API only."""
import base64
import json
import os
import uuid
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
account = str(uuid.uuid4())
token = 'fixture.' + base64.urlsafe_b64encode(json.dumps({'sub': account}).encode()).decode().rstrip('=') + '.fixture'
saved = []
posts = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True, args=['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])

    def open_page(premium):
        context = browser.new_context(locale="es-CL", viewport={'width': 1280, 'height': 900}, service_workers='block')
        errors = []
        def route(r):
            req = r.request
            path = urlparse(req.url).path
            if not req.url.startswith(url + '/'):
                r.abort(); return
            if path == '/api/v1/frequencies':
                if req.method == 'POST':
                    item = dict(req.post_data_json, id=str(uuid.uuid4()), user_id=account)
                    saved.append(item); posts.append(item)
                    r.fulfill(status=201, json=item)
                else:
                    r.fulfill(status=200, json=saved)
            elif path.endswith('/auth/me'):
                r.fulfill(status=200, json={'id': account, 'email': 'fixture@example.invalid', 'display_name': 'Fixture', 'email_verified': True})
            elif path.endswith('/payments/status'):
                r.fulfill(status=200, json={'is_premium': premium})
            elif '/api/' in path:
                r.fulfill(status=404, json={})
            else:
                r.continue_()
        context.route('**/*', route)
        context.add_init_script("""
            localStorage.setItem('ob-quickstart-v1','true');
            sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
            for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
            localStorage.setItem('vyneural_access_token', %s);
        """ % json.dumps(token))
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url + '/', wait_until='domcontentloaded')
        page.wait_for_function('window.__vyneural')
        return context, page, errors

    # --- Premium account: select the fixed preset, save it, reload, pick it
    # from the saved-sessions dropdown. ---
    ctx, page, errors = open_page(premium=True)
    page.locator('[data-goal="especiales"].band-chip').click()
    page.locator('.card[data-id="especial-3737"]').click()
    page.wait_for_function('window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4')
    assert not page.locator('#session-save-btn').is_disabled()
    page.locator('#session-save-btn').click()
    page.locator('input[name="session-name"]').fill('Mi quietud 3737')
    page.get_by_role('button', name='Guardar en mi cuenta').click()
    page.wait_for_function('args => args[0].length > 0', arg=[posts])
    assert len(posts) == 1, posts
    body = posts[0]
    assert body['carrier_frequency'] == 3737 and body['beat_frequency'] == 4, body
    assert body['config']['source'] == 'session' and body['config']['session']['state'] == 'especial-3737', body
    assert not errors, errors
    ctx.close()
    print('Saving the fixed 3737 preset posts a real session with state=especial-3737, no silent block', flush=True)

    ctx, page, errors = open_page(premium=True)
    page.locator('[data-goal="especiales"].band-chip').click()
    page.locator('.card[data-id="personalizado"]').click()
    page.wait_for_function("document.getElementById('custom-load-freq') && document.getElementById('custom-load-freq').options.length > 1 && !document.getElementById('custom-load-wrap').classList.contains('hidden')")
    page.locator('#custom-load-freq').select_option(label='Mi quietud 3737 · 3737 Hz')
    page.wait_for_function('window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4')
    assert 'Sesión preparada' in page.locator('#toast').inner_text()
    assert not errors, errors
    ctx.close()
    print('Reloading the saved 3737 session from the picker re-enters the gated catalog preset (Premium account)', flush=True)

    # --- Non-Premium account: a non-Premium account can't even reach the
    # custom panel that hosts the picker (Personalizado itself is Premium-
    # gated), which is a stronger guarantee than checking the picker alone.
    # To also verify the change-handler's OWN guard (defense in depth against
    # direct DOM manipulation bypassing the UI), dispatch the 'change' event
    # on the select programmatically once it's populated with the saved entry. ---
    ctx, page, errors = open_page(premium=False)
    page.wait_for_function("document.getElementById('custom-load-freq') && document.getElementById('custom-load-freq').options.length > 1")
    page.locator('[data-goal="especiales"].band-chip').click()
    page.locator('.card[data-id="personalizado"]').click()
    page.wait_for_timeout(300)
    assert page.locator('#custom-load-wrap').is_hidden(), 'non-Premium account must not even reach the custom panel hosting the picker'
    page.evaluate("""() => {
        const sel = document.getElementById('custom-load-freq');
        const opt = [...sel.options].find(o => o.textContent.includes('Mi quietud 3737'));
        sel.value = opt.value;
        sel.dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    page.wait_for_timeout(600)
    assert page.evaluate('window.__vyneural.state().base') != 3737, 'non-Premium account must not get the fixed tone from a saved session even via a direct change event'
    assert not errors, errors
    ctx.close()
    print('A saved 3737 session never bypasses the Premium gate for a non-Premium account', flush=True)

    browser.close()

print('FIXED_TONE_SAVE_RELOAD_BROWSER_PASS: save posts gated state, reload re-authorizes via catalog gate, non-Premium reload blocked', flush=True)
