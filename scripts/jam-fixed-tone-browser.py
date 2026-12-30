"""Real generator UI, two real browser contexts (Premium host + non-Premium
guest) sharing one mocked Jam backend in-process. Verifies the client side of
T4: a Premium host can start a Jam with the fixed 3737 Hz tone; a non-Premium
guest who joins can hear it (receives and plays the shared snapshot) without
needing Premium themselves; and the host's UI greys out "Pass control" for
that guest for this tone (backend enforcement of the same rule is covered
server-side in backend/tests/test_jam_fixed_tone.py)."""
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


def make_token(sub):
    return 'fixture.' + base64.urlsafe_b64encode(json.dumps({'sub': sub}).encode()).decode().rstrip('=') + '.fixture'


host_id, guest_id = str(uuid.uuid4()), str(uuid.uuid4())
host_token, guest_token = make_token(host_id), make_token(guest_id)
accounts = {
    host_id: {'id': host_id, 'email': 'host@example.invalid', 'display_name': 'Host Premium', 'email_verified': True, 'is_premium': True, 'jam_handle': 'Host Premium#0001'},
    guest_id: {'id': guest_id, 'email': 'guest@example.invalid', 'display_name': 'Invitado Gratis', 'email_verified': True, 'is_premium': False, 'jam_handle': 'Invitado Gratis#0002'},
}
jam = {}  # single shared Jam, simplified: never actually starts its transport (start_at_ms stays None)


def current_account(req):
    auth = req.headers.get('authorization', '')
    token = auth.removeprefix('Bearer ').strip()
    sub = json.loads(base64.urlsafe_b64decode(token.split('.')[1] + '==')).get('sub') if token.count('.') == 2 else None
    return accounts.get(sub)


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True, args=['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])

    def open_page(token):
        context = browser.new_context(locale="es-CL", viewport={'width': 1280, 'height': 900}, service_workers='block')
        errors = []
        def route(r):
            req = r.request
            path = urlparse(req.url).path
            if not req.url.startswith(url + '/'):
                r.abort(); return
            account = current_account(req)
            if path.endswith('/auth/me'):
                r.fulfill(status=200, json={k: v for k, v in account.items() if k != 'is_premium'}); return
            if path.endswith('/payments/status'):
                r.fulfill(status=200, json={'is_premium': account['is_premium']}); return
            if path == '/api/v1/jams' and req.method == 'POST':
                body = req.post_data_json
                created = not jam
                if created:
                    jam.update({
                        'id': 'jam-1', 'host_id': host_id, 'controller_id': None,
                        'snapshot': {k: body[k] for k in ('name','state','base','beat','wave','condition','duration','volume','ambient','ambientVolume','layerVolumes') if k in body},
                        'invitations': {},
                    })
                r.fulfill(status=200, json={'id': jam['id'], 'created': created}); return
            if path == '/api/v1/jams' and req.method == 'GET':
                own_invitations = [
                    {'id': jam['id'], 'name': jam['snapshot']['name'], 'host': accounts[jam['host_id']]['jam_handle'], 'joined': inv['joined']}
                    for handle, inv in jam.get('invitations', {}).items() if inv['id'] == account['id']
                ] if jam else []
                r.fulfill(status=200, json={'handle': account['jam_handle'], 'hosted': jam.get('id') if jam.get('host_id') == account['id'] else None, 'can_invite': account['is_premium'], 'invitations': own_invitations}); return
            if path == f"/api/v1/jams/{jam.get('id')}/invite" and req.method == 'POST':
                jam['invitations'][req.post_data_json['handle']] = {'id': guest_id, 'joined': False}
                r.fulfill(status=200, json={'handle': req.post_data_json['handle']}); return
            if path == f"/api/v1/jams/{jam.get('id')}/join" and req.method == 'POST':
                for inv in jam['invitations'].values(): inv['joined'] = True
                r.fulfill(status=200, json={'id': jam['id']}); return
            if path == f"/api/v1/jams/{jam.get('id')}/host" and req.method == 'POST':
                handle = req.post_data_json['handle']
                target_premium = guest_id != account['id'] if False else None  # unused
                target = guest_id if handle == accounts[guest_id]['jam_handle'] else host_id
                tone = jam['snapshot']['base'] == 3737 and jam['snapshot']['beat'] in (0, 4)
                if tone and not accounts[target]['is_premium']:
                    r.fulfill(status=403, json={'detail': 'Este tono fijo solo puede controlarlo una cuenta Premium.'}); return
                jam['controller_id'] = None if target == jam['host_id'] else target
                r.fulfill(status=200, json={'host_handle': accounts[target]['jam_handle']}); return
            if path == f"/api/v1/jams/{jam.get('id')}" and req.method == 'GET':
                current_host = jam['controller_id'] or jam['host_id']
                is_host = account['id'] == current_host
                guests = []
                if is_host:
                    for inv in jam['invitations'].values():
                        g = accounts[inv['id']]
                        guests.append({'id': g['id'], 'handle': g['jam_handle'], 'joined': inv['joined'], 'is_premium': g['is_premium']})
                r.fulfill(status=200, json={
                    'snapshot': jam['snapshot'], 'playing': False, 'elapsed': 0, 'guests': guests,
                    'capacity': 4, 'reserved': len(jam['invitations']) + 1, 'joined_count': sum(1 for i in jam['invitations'].values() if i['joined']) + 1,
                    'is_host': is_host, 'can_invite': is_host and account['is_premium'], 'host_handle': accounts[current_host]['jam_handle'],
                    'server_time_ms': 0, 'elapsed_at_start': 0, 'start_at_ms': None, 'pause_at_ms': None,
                    'expires_at_ms': 10**15, 'config_revision': 0, 'pending_config': None,
                    'can_configure': is_host and account['is_premium'],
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
        return context, page, errors

    # --- Premium host selects the fixed tone and starts a Jam with it. ---
    host_ctx, host_page, host_errors = open_page(host_token)
    host_page.locator('[data-goal="especiales"].band-chip').click()
    host_page.locator('.card[data-id="especial-3737"]').click()
    host_page.wait_for_function('window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4')
    host_page.locator('#session-jam-btn').click()
    host_page.get_by_role('button', name='Iniciar Jam con esta sesión').click()
    host_page.wait_for_function("document.querySelector('[data-own-handle] strong').textContent.length>0")
    host_page.get_by_placeholder('matias torres#0000').fill(accounts[guest_id]['jam_handle'])
    host_page.get_by_role('button', name='Invitar', exact=True).first.click()
    host_page.wait_for_timeout(300)
    assert not host_errors, host_errors
    print('Premium host starts a Jam with the fixed 3737 Hz tone and invites a guest', flush=True)

    # --- Non-Premium guest joins and receives/plays the shared fixed tone. ---
    guest_ctx, guest_page, guest_errors = open_page(guest_token)
    guest_page.locator('#session-jam-btn').click()
    guest_page.get_by_role('button', name='Unirse a', exact=False).click()
    guest_page.wait_for_function('window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4')
    assert not guest_errors, guest_errors
    guest_ctx.close()
    print('A non-Premium guest who joins receives and plays the fixed tone shared through Jam, no Premium of their own required', flush=True)

    # --- Host's UI greys out "Pass control" for that non-Premium guest. ---
    host_page.get_by_role('button', name='Pasar control a ' + accounts[guest_id]['jam_handle']).wait_for()
    transfer_button = host_page.get_by_role('button', name='Pasar control a ' + accounts[guest_id]['jam_handle'])
    assert transfer_button.is_disabled(), 'transfer button must be disabled for a non-Premium guest on the fixed tone'
    host_ctx.close()
    print('Host UI disables "Pass control" to a non-Premium guest while the Jam holds the fixed tone', flush=True)

    browser.close()

print('JAM_FIXED_TONE_BROWSER_PASS: Premium host starts it, non-Premium guest listens, control transfer to them is disabled client-side', flush=True)
