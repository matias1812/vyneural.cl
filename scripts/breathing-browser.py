"""Real generator UI, local static build and explicitly mocked API only."""
import base64
import json
import os
import time
import uuid
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse, parse_qs, urlencode
from playwright.sync_api import sync_playwright

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
account = str(uuid.uuid4())
token = 'fixture.' + base64.urlsafe_b64encode(json.dumps({'sub': account}).encode()).decode().rstrip('=') + '.fixture'
saved = []
traffic = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True, args=['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    def fresh(registered=False, mobile=False, reduced=False, path=''):
        context = browser.new_context(locale="es-CL",viewport={'width': 390 if mobile else 1280, 'height': 844 if mobile else 900}, is_mobile=mobile, has_touch=mobile, service_workers='block', reduced_motion='reduce' if reduced else 'no-preference')
        errors = []
        def route(r):
            req = r.request
            parsed = urlparse(req.url)
            path = parsed.path
            if not req.url.startswith(url + '/'):
                r.abort()
                return
            if path == '/api/v1/frequencies':
                if req.method == 'POST':
                    item = dict(req.post_data_json, id=str(uuid.uuid4()), user_id=account)
                    saved.append(item)
                    r.fulfill(status=201, json=item)
                else:
                    r.fulfill(status=200, json=saved if registered else [])
            elif path.endswith('/auth/me'):
                r.fulfill(status=200, json={'id': account, 'email': 'fixture@example.invalid', 'display_name': 'Fixture', 'email_verified': True})
            elif path.endswith('/payments/status'):
                r.fulfill(status=200, json={'is_premium': registered})
            elif '/api/' in path:
                traffic.append((path, req.method))
                r.fulfill(status=404, json={})
            elif path in ['/cuenta', '/rutina']:
                r.fulfill(status=200, content_type='text/html; charset=utf-8', body=(root / 'dist' / (path[1:] + '.html')).read_text())
            else:
                r.continue_()
        context.route('**/*', route)
        init = """localStorage.setItem('ob-quickstart-v1','true');
                localStorage.setItem('vyneural-welcome-premium-v1','1');
                sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
                for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');"""
        if registered:
            init += 'localStorage.setItem("vyneural_access_token",' + json.dumps(token) + ');'
        context.add_init_script(init)
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url + '/' + path, wait_until='domcontentloaded')
        if path not in ('cuenta', 'rutina'):
            page.wait_for_function('window.__vyneural && document.querySelector("#breathing-protocol").options.length === 14')
        return context, page, errors

    def wait(page, selector, attr, expected, timeout=10000):
        page.wait_for_function('(args) => document.querySelector(args[0]).getAttribute(args[1]) === args[2]', arg=[selector, attr, expected], timeout=timeout)

    def playing(page):
        return page.evaluate('window.__vyneural.state().playing')

    def set_breathing(page, choice):
        page.locator('#settings-toggle').click()
        assert page.locator('#settings-toggle').get_attribute('aria-expanded') == 'true'
        page.locator('#breathing-toggle').check()
        page.locator('#breathing-protocol').select_option(choice)
        assert page.locator('#breathing-body').is_visible()
        assert page.locator('#breathing-guide').get_attribute('data-enabled') == 'true'
        assert page.evaluate("JSON.parse(localStorage.getItem('ob-session-v1')).breathing") == choice

    context, page, errors = fresh()
    assert not page.locator('#breathing-body').is_visible()
    assert not playing(page)
    assert not page.locator('#breathing-toggle').is_checked()
    params = page.evaluate('window.__vyneural.state()')
    set_breathing(page, 'brief-hold')
    assert page.locator('#breathing-phase').inner_text() == 'Lista para empezar'
    assert page.evaluate('window.__vyneural.state()') == params
    page.locator('#play-btn').click()
    wait(page, '#breathing-guide', 'data-running', 'true')
    assert playing(page)
    wait(page, '#breathing-guide', 'data-phase', 'hold')
    page.locator('#breathing-pause').click()
    wait(page, '#breathing-guide', 'data-running', 'false')
    assert playing(page)
    phase = page.locator('#breathing-guide').get_attribute('data-phase')
    page.wait_for_timeout(2300)
    assert page.locator('#breathing-guide').get_attribute('data-phase') == phase
    page.locator('#breathing-pause').click()
    wait(page, '#breathing-guide', 'data-running', 'true')
    wait(page, '#breathing-guide', 'data-phase', 'exhale')
    page.locator('#play-btn').click()
    wait(page, '#breathing-guide', 'data-running', 'false')
    assert not playing(page)
    frozen_phase = page.locator('#breathing-guide').get_attribute('data-phase')
    page.wait_for_timeout(1300)
    assert page.locator('#breathing-guide').get_attribute('data-phase') == frozen_phase
    page.locator('#play-btn').click()
    wait(page, '#breathing-guide', 'data-running', 'true')
    # Synthetic visibility event feeds the exact production listener (headless
    # multi-tab Chrome does not reliably expose actual background visibility).
    page.evaluate("""() => {
      Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    wait(page, '#breathing-guide', 'data-running', 'false')
    assert page.locator('#breathing-cursor').get_attribute('visibility') == 'hidden'
    page.wait_for_timeout(1500)
    page.evaluate("""() => {
      Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    wait(page, '#breathing-guide', 'data-running', 'true')
    assert page.locator('#breathing-guide').get_attribute('data-phase') == 'inhale'
    page.evaluate('window.__vyneural.stop()')
    wait(page, '#breathing-guide', 'data-running', 'false')
    assert page.locator('#breathing-guide').get_attribute('data-phase') == 'inhale'
    assert page.locator('#breathing-guide').get_attribute('data-cycle') == '0'
    assert not errors, errors
    print('Guest actual play / phase changes / independent pause / audio pause / hidden reset / stop: PASS', flush=True)

    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.__vyneural && document.querySelector("#breathing-protocol").options.length === 14')
    assert page.locator('#breathing-toggle').is_checked()
    assert page.locator('#breathing-protocol').input_value() == 'brief-hold'
    assert not playing(page), 'no autoplay after restoration'
    page.locator('#session-share-btn').click()
    whatsapp = page.locator('.session-dialog-whatsapp').get_attribute('href')
    share_message = parse_qs(urlparse(whatsapp).query)['text'][0]
    assert 'Respiración: Pausa tranquila' in share_message
    link = share_message.split('https://www.vyneural.cl/', 1)[1]
    share_config = json.loads(parse_qs(urlparse(link).query)['session'][0])
    assert share_config['breathing'] == 'brief-hold'
    assert set(share_config) <= {'v','state','name','base','beat','wave','condition','duration','volume','ambient','ambientVolume','layerVolumes','breathing'}
    assert not errors, errors
    context.close()
    context, page, errors = fresh(path=link)
    assert page.locator('#breathing-protocol').input_value() == 'brief-hold'
    assert page.locator('#breathing-toggle').is_checked()
    assert not playing(page)
    assert page.evaluate('window.__vyneural.state().base') == share_config['base']
    assert page.evaluate('window.__vyneural.state().beat') == share_config['beat']
    # Old share opens disabled even if the local user had enabled a guide.
    share_config.pop('breathing')
    page.goto(url + '/?' + urlencode({'session': json.dumps(share_config)}), wait_until='domcontentloaded')
    page.wait_for_function('window.__vyneural && document.querySelector("#breathing-protocol").options.length === 14')
    assert not page.locator('#breathing-toggle').is_checked()
    assert not page.locator('#breathing-body').is_visible()
    assert not playing(page)
    assert not errors, errors
    context.close()
    print('Reload and real share dialog → recipient URL → old v1 restores off: PASS', flush=True)

    # Save from the Premium account modal, read back via isolated server fixture
    # and follow the actual saved-sessions hyperlink from Mi cuenta.
    context, page, errors = fresh(registered=True)
    set_breathing(page, 'long-exhale')
    page.locator('#session-save-btn').click()
    form = page.locator('dialog[aria-label="Guardar sesión"] form')
    form.wait_for()
    form.locator('input[name="session-name"]').fill('Respira y escucha')
    form.locator('button[type="submit"]').click()
    page.wait_for_function('!document.querySelector(\'dialog[aria-label="Guardar sesión"]\').open')
    assert len(saved) == 1
    assert saved[0]['name'] == 'Respira y escucha'
    assert saved[0]['config']['session']['breathing'] == 'long-exhale'
    assert saved[0]['config']['session']['base'] == saved[0]['carrier_frequency']
    page.goto(url + '/cuenta.html', wait_until='domcontentloaded')
    page.locator('[data-account-link][href="#cuenta-practica"]').click()
    session_row = page.locator('#cuenta-sessions').get_by_text('Respira y escucha', exact=True)
    session_row.wait_for()
    assert 'Respiración: Calma sostenida' in page.locator('#cuenta-sessions').inner_text()
    href = page.locator('#cuenta-sessions').get_by_role('link', name='Abrir sesión').get_attribute('href')
    assert json.loads(parse_qs(urlparse(href).query)['session'][0])['breathing'] == 'long-exhale'
    page.goto(url + href, wait_until='domcontentloaded')
    page.wait_for_function('window.__vyneural && document.querySelector("#breathing-protocol").options.length === 14')
    assert page.locator('#breathing-protocol').input_value() == 'long-exhale'
    assert not playing(page)
    assert not errors, errors
    context.close()
    print('Premium save submit → mocked frequency JSON → account saved session → restored generator: PASS', flush=True)

    context, page, errors = fresh(mobile=True, reduced=True)
    set_breathing(page, 'steady-3')
    page.locator('#play-btn').click()
    wait(page, '#breathing-guide', 'data-running', 'true')
    assert not page.locator('#breathing-cursor').is_visible()
    wait(page, '#breathing-guide', 'data-phase', 'exhale')
    assert page.locator('#breathing-phase').inner_text() == 'Exhala'
    box = page.locator('#breathing-guide').bounding_box()
    assert box['x'] >= 0 and box['x'] + box['width'] <= 391
    assert page.locator('#breathing-pause').is_visible()
    assert page.locator('#visualizer').is_visible()
    old_palette = page.locator('#breathing-guide').evaluate("el=>el.style.getPropertyValue('--breath-inhale')")
    # Verified public preset via the existing visible card click path.
    card = page.locator('.card:visible:not(.selected)').first
    card.click()
    new_palette = page.locator('#breathing-guide').evaluate("el=>el.style.getPropertyValue('--breath-inhale')")
    assert new_palette != old_palette
    # In mobile immersive view the existing visualizer and controls stay on
    # screen; the active breathing diagram remains concise and readable.
    page.locator('#fullscreen-btn').click()
    page.wait_for_function("document.body.classList.contains('immersive')")
    box = page.locator('#breathing-guide').bounding_box()
    assert box['x'] >= 0 and box['x'] + box['width'] <= 391
    assert box['y'] >= 0 and box['y'] + box['height'] <= 845, box
    assert page.locator('#breathing-pause').is_visible()
    page.locator('#fullscreen-btn').click()
    page.wait_for_function("!document.body.classList.contains('immersive')")
    if page.locator('#settings-toggle').get_attribute('aria-expanded') != 'true':
        page.locator('#settings-toggle').click()
    page.locator('#breathing-toggle').uncheck()
    assert not page.locator('#breathing-body').is_visible()
    assert playing(page), 'turning off the overlay must not stop audio'
    assert not errors, errors
    assert not any('/engagement' in path for path, method in traffic), traffic
    context.close()
    print('Mobile reduced motion, palette update, fullscreen bounds, deactivate without stopping audio, consent rejected: PASS', flush=True)
    browser.close()
