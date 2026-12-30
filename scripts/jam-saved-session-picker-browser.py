"""Real generator UI: Jam's "saved session" picker (T5) loads a chosen saved
frequency into the live player BEFORE capturing/creating the Jam, instead of
always sharing whatever happened to be on screen. Local static build and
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
saved_freq_id = str(uuid.uuid4())
SAVED = {
    'id': saved_freq_id, 'name': 'Enfoque guardado', 'carrier_frequency': 300, 'beat_frequency': 15,
    'waveform': 'sine', 'condition': 'binaural', 'duration': 0, 'user_id': account,
    'config': {'source': 'session', 'ambient': [], 'session': {
        'v': 1, 'state': '', 'name': 'Enfoque guardado', 'base': 300, 'beat': 15, 'wave': 'sine',
        'condition': 'binaural', 'duration': 0, 'volume': 0.6, 'ambient': [], 'ambientVolume': 0.7, 'layerVolumes': {},
    }},
}
jam_posts = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True, args=['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    context = browser.new_context(locale="es-CL", viewport={'width': 1280, 'height': 900}, service_workers='block')
    errors = []
    def route(r):
        req = r.request
        path = urlparse(req.url).path
        if not req.url.startswith(url + '/'):
            r.abort(); return
        if path == '/api/v1/frequencies' and req.method == 'GET':
            r.fulfill(status=200, json=[SAVED]); return
        if path.endswith('/auth/me'):
            r.fulfill(status=200, json={'id': account, 'email': 'fixture@example.invalid', 'display_name': 'Fixture', 'email_verified': True}); return
        if path.endswith('/payments/status'):
            r.fulfill(status=200, json={'is_premium': True}); return
        if path == '/api/v1/jams' and req.method == 'POST':
            body = req.post_data_json
            jam_posts.append(body)
            r.fulfill(status=200, json={'id': 'jam-1', 'created': True}); return
        if path == '/api/v1/jams/jam-1' and req.method == 'GET':
            r.fulfill(status=200, json={
                'snapshot': jam_posts[-1], 'playing': False, 'elapsed': 0, 'guests': [],
                'capacity': 4, 'reserved': 1, 'joined_count': 1, 'is_host': True, 'can_invite': True,
                'host_handle': 'Fixture#0001', 'server_time_ms': 0, 'elapsed_at_start': 0,
                'start_at_ms': None, 'pause_at_ms': None, 'expires_at_ms': 10**15,
                'config_revision': 0, 'pending_config': None, 'can_configure': True,
            }); return
        if '/api/' in path:
            r.fulfill(status=404, json={}); return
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

    before = page.evaluate('window.__vyneural.state().base')
    assert before != 300, 'the default on-screen state should not already be 300 Hz'

    page.locator('#session-jam-btn').click()
    page.locator('[data-saved-session]').wait_for(state='visible')
    page.locator('[data-saved-session]').select_option(label='Enfoque guardado · 300 Hz')
    page.get_by_role('button', name='Iniciar Jam con esta sesión').click()
    page.wait_for_function('args => args[0].length > 0', arg=[jam_posts])
    assert jam_posts[-1]['base'] == 300 and jam_posts[-1]['beat'] == 15, jam_posts[-1]
    page.wait_for_function('window.__vyneural.state().base===300&&window.__vyneural.state().beat===15')
    assert not errors, errors
    context.close()
    browser.close()

print('JAM_SAVED_SESSION_PICKER_BROWSER_PASS: choosing a saved session in Jam loads it before creating the room, not whatever was already playing', flush=True)
