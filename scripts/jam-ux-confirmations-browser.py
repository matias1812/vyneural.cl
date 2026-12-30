"""Real generator UI: Jam's destructive actions (end the Jam, remove/kick a
guest) must go through a confirmation modal before hitting the backend, use
the danger button style, and show a loading state while in flight (T6)."""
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
guest_handle = 'Invitada#0002'
jam = {
    'id': 'jam-1',
    'snapshot': {'name': 'Jam', 'state': '', 'base': 200, 'beat': 10, 'wave': 'sine', 'condition': 'binaural',
                 'duration': 0, 'volume': 0.3, 'ambient': [], 'ambientVolume': 0.5, 'layerVolumes': {}},
    'guests': [{'id': 'guest-1', 'handle': guest_handle, 'joined': True, 'is_premium': True}],
    'deleted': False,
}
delete_calls = {'jam': 0, 'guest': 0}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True, args=['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    context = browser.new_context(locale="es-CL", viewport={'width': 1280, 'height': 900}, service_workers='block')
    errors = []
    def route(r):
        req = r.request
        path = urlparse(req.url).path
        if not req.url.startswith(url + '/'):
            r.abort(); return
        if path.endswith('/auth/me'):
            r.fulfill(status=200, json={'id': account, 'email': 'fixture@example.invalid', 'display_name': 'Fixture', 'email_verified': True}); return
        if path.endswith('/payments/status'):
            r.fulfill(status=200, json={'is_premium': True}); return
        if path == '/api/v1/jams' and req.method == 'GET':
            r.fulfill(status=200, json={'handle': 'Fixture#0001', 'hosted': None if jam['deleted'] else jam['id'], 'can_invite': True, 'invitations': []}); return
        if path == '/api/v1/jams' and req.method == 'POST':
            r.fulfill(status=200, json={'id': jam['id'], 'created': True}); return
        if path == f"/api/v1/jams/{jam['id']}/guests/guest-1" and req.method == 'DELETE':
            delete_calls['guest'] += 1
            jam['guests'] = []
            r.fulfill(status=204); return
        if path == f"/api/v1/jams/{jam['id']}" and req.method == 'DELETE':
            delete_calls['jam'] += 1
            jam['deleted'] = True
            r.fulfill(status=204); return
        if path == f"/api/v1/jams/{jam['id']}" and req.method == 'GET':
            if jam['deleted']:
                r.fulfill(status=404, json={'detail': 'gone'}); return
            r.fulfill(status=200, json={
                'snapshot': jam['snapshot'], 'playing': False, 'elapsed': 0, 'guests': jam['guests'],
                'capacity': 4, 'reserved': 1 + len(jam['guests']), 'joined_count': 1 + len(jam['guests']),
                'is_host': True, 'can_invite': True, 'host_handle': 'Fixture#0001',
                'server_time_ms': 0, 'elapsed_at_start': 0, 'start_at_ms': None, 'pause_at_ms': None,
                'expires_at_ms': 10**15, 'config_revision': 0, 'pending_config': None, 'can_configure': True,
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
    page.locator('#session-jam-btn').click()
    page.get_by_role('button', name='Abrir mi Jam').wait_for()
    page.get_by_role('button', name='Abrir mi Jam').click()
    page.wait_for_function("document.querySelectorAll('[data-guests] li').length > 0")

    remove_button = page.locator('[data-guests]').get_by_role('button', name='Expulsar a ' + guest_handle)
    remove_button.wait_for()
    assert 'cuenta-btn-danger' in (remove_button.get_attribute('class') or ''), 'remove must use the danger style, not the same ghost class as non-destructive actions'
    remove_button.click()
    confirm_dialog = page.locator('#confirm-modal')
    confirm_dialog.wait_for(state='visible')
    # Escape must cancel only this confirmation dialog, not the Jam dialog
    # behind it (both are native <dialog>s, stacked in the top layer).
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)
    assert delete_calls['guest'] == 0, 'Escape must cancel, never call the backend'
    assert page.locator('dialog.jam-dialog').is_visible(), 'Escape on the confirmation must not also close the Jam dialog behind it'
    remove_button.click()
    confirm_dialog.get_by_role('button', name='Expulsar a ' + guest_handle).click()
    page.wait_for_function('args => args[0]["guest"] > 0', arg=[delete_calls])
    page.wait_for_function("document.querySelectorAll('[data-guests] li').length === 0")
    print('Removing a guest asks for confirmation (Escape cancels, confirming calls the backend) and uses the danger style', flush=True)

    end_button = page.get_by_role('button', name='Finalizar Jam para todos')
    assert 'cuenta-btn-danger' in (end_button.get_attribute('class') or '')
    end_button.click()
    confirm_dialog.wait_for(state='visible')
    page.locator('#confirm-modal-close').click()
    page.wait_for_timeout(300)
    assert delete_calls['jam'] == 0, 'closing the modal must cancel, never call the backend'
    end_button.click()
    confirm_dialog.get_by_role('button', name='Finalizar Jam', exact=True).click()
    page.wait_for_function('args => args[0]["jam"] > 0', arg=[delete_calls])
    print('Ending the Jam asks for confirmation (closing the X cancels, confirming calls the backend) and uses the danger style', flush=True)

    assert not errors, errors
    context.close()
    browser.close()

print('JAM_UX_CONFIRMATIONS_BROWSER_PASS: destructive Jam actions require confirmation and use the danger style', flush=True)
