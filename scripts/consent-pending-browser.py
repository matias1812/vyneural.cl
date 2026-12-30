"""Reproduce the published unanswered-banner suppression, then verify its correction.
Usage: py scripts/consent-pending-browser.py PATH_TO_PUBLISHED_DIST
All identities, routes and events are isolated/mocked; no production network.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
import os,json,base64,uuid,sys
root=Path(__file__).resolve().parents[1];baseline=Path(sys.argv[1]).resolve();candidate=root/'dist';assert baseline!=candidate
state={'root':baseline}
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(state['root']),**kwargs)
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet);Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}'
key='vyneural-cookie-consent-v5';visit='vyneural-cookie-prompt-visit-v5';uid=str(uuid.uuid4());token='fixture.'+base64.urlsafe_b64encode(json.dumps({'sub':uid}).encode()).decode().rstrip('=')+'.fixture'
profile={'id':uid,'email':'fixture@example.invalid','display_name':'Fixture','email_verified':True,'is_premium':True,'is_admin':False}
art=root/'.artifacts';art.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 expect.set_options(timeout=20000)
 def fresh(marker=False,old='accepted',durable=False,lang='en',storage=None):
  ctx=b.new_context(locale='en-US' if lang=='en' else 'es-CL',viewport={'width':1365,'height':900},service_workers='block',storage_state=storage)
  events=[];ctx.grant_permissions(['notifications'],origin=url)
  def intercept(route):
   req=route.request;path=urlparse(req.url).path
   if path=='/api/v1/engagement':
    batch=req.post_data_json;events.extend(batch);route.fulfill(status=200,json={'accepted':len(batch)})
   elif path=='/api/v1/auth/me':route.fulfill(status=200,json=profile)
   elif path=='/api/v1/payments/status':route.fulfill(status=200,json={'is_premium':True})
   elif path.startswith('/api/'):route.fulfill(status=200,json=[])
   elif req.url.startswith(url):route.continue_()
   else:route.abort()
  ctx.route('**/*',intercept)
  # Actual persistent preference is never overwritten on reload or navigation.
  init=f"localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');localStorage.setItem('vyneural_access_token',{json.dumps(token)});localStorage.setItem('vyneural_perms_disabled','true');"
  if old is not None:init+=f"if(localStorage.getItem('{key}')===null)localStorage.setItem('vyneural-cookie-consent-v4',{json.dumps(old)});"
  if marker:init+=f"sessionStorage.setItem('{visit}','1');"
  if durable:init+="localStorage.setItem('vyneural-cookie-no-reminder-v3','1');"
  if lang=='es':init+="localStorage.setItem('vyneural-ui-language-v1','es');"
  ctx.add_init_script(init);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'/?state=especial-3737',wait_until='domcontentloaded');page.wait_for_function('Boolean(window.__vyneural?.state)',timeout=30000);page.wait_for_timeout(1400)
  return ctx,page,events,errors
 def perms(page,lang='en'):
  page.locator('.auth-chip').click();page.get_by_role('menuitem',name='Permissions' if lang=='en' else 'Permisos').click();expect(page.locator('#permissions-modal')).to_be_visible()
 # Reproduce the exact published case: previous acceptance, stale v5 shown
 # marker, no v5 choice, authenticated deep-link & English Auto locale.
 ctx,page,events,errors=fresh(marker=True)
 # root is still `baseline` here (the published bundle, pre-rename) — its
 # real id is #cookie-banner. Asserting #vyn-consent-banner here would pass
 # vacuously (to_be_hidden() is also true for an element that doesn't exist
 # at all), silently stopping this from reproducing the published bug.
 expect(page.locator('#cookie-banner')).to_be_hidden();perms(page);expect(page.locator('#perm-stats-state')).to_have_text('Confirmation pending')
 assert page.evaluate(f"localStorage.getItem('{key}')") is None and not events
 page.screenshot(path=str(art/'pending-banner-before.png'));ctx.close();assert not errors,errors
 print('REPRODUCED published: old v4 accepted + stale visit marker => hidden prompt, Confirmation pending, zero events',flush=True)
 state['root']=candidate
 ctx,page,events,errors=fresh(marker=True)
 expect(page.locator('#vyn-consent-banner')).to_be_visible();assert not events
 expect(page.locator('#vyn-consent-accept')).to_have_text('Accept statistics')
 perms(page);expect(page.locator('#perm-stats-state')).to_have_text('Confirmation pending');expect(page.locator('#vyn-consent-banner')).to_be_hidden()
 # Closing the actual dialog must reveal the pending choice; neither action
 # writes a decision or moves focus into the obscured banner.
 page.locator('#permissions-close').click();expect(page.locator('#vyn-consent-banner')).to_be_visible()
 page.screenshot(path=str(art/'pending-banner-after.png'));assert not events
 page.locator('#vyn-consent-reject').click();expect(page.locator('#vyn-consent-banner')).to_be_hidden()
 assert page.evaluate(f"localStorage.getItem('{key}')")=='rejected'
 page.reload();page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden();assert not events
 page.goto(url+'/cuenta.html',wait_until='domcontentloaded');page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden();assert not events
 saved=ctx.storage_state();ctx.close();assert not errors,errors
 ctx,page,events,errors=fresh(old=None,storage=saved);expect(page.locator('#vyn-consent-banner')).to_be_visible();assert not events;ctx.close();assert not errors,errors
 # Without an old marker, unanswered notice stays pending through a route
 # change. It does not create a visit marker until an explicit choice.
 ctx,page,events,errors=fresh(lang='es');expect(page.locator('#vyn-consent-banner')).to_be_visible();expect(page.locator('#vyn-consent-accept')).to_have_text('Aceptar estadísticas')
 assert page.evaluate(f"sessionStorage.getItem('{visit}')") is None and not events
 page.goto(url+'/cuenta.html',wait_until='domcontentloaded');expect(page.locator('#vyn-consent-banner')).to_be_visible();perms(page,'es');expect(page.locator('#perm-stats-state')).to_have_text('Pendiente de confirmar');expect(page.locator('#vyn-consent-banner')).to_be_hidden()
 page.locator('#permissions-close').click();expect(page.locator('#vyn-consent-banner')).to_be_visible();page.locator('#vyn-consent-accept').click();expect(page.locator('#vyn-consent-banner')).to_be_hidden()
 page.wait_for_timeout(900);assert page.evaluate(f"localStorage.getItem('{key}')")=='accepted' and any(e['kind']=='activity_ping' for e in events)
 page.reload();page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden();ctx.close();assert not errors,errors
 ctx,page,events,errors=fresh(marker=True,old='rejected',durable=True);expect(page.locator('#vyn-consent-banner')).to_be_hidden();perms(page);expect(page.locator('#perm-stats-state')).to_have_text('Disabled');assert not events;ctx.close();assert not errors,errors
 b.close()
server.shutdown();print('PENDING_CONSENT_BROWSER_PASS: stale marker recovery, modal close, EN/ES; pending navigation/reload, temporary rejection and durable legacy refusal respected')
