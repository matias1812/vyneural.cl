"""Actual navbar permissions in compiled web/profile and Android file:// mock bridge.
No production requests or real identities. Consent is chosen using visible controls.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import os,json,base64,uuid
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}'
key='vyneural-cookie-consent-v5';uid=str(uuid.uuid4());token='fixture.'+base64.urlsafe_b64encode(json.dumps({'sub':uid}).encode()).decode().rstrip('=')+'.fixture'
profile={'id':uid,'email':'fixture@example.invalid','display_name':'Fixture','is_admin':False,'email_verified':True,'is_premium':False}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--allow-file-access-from-files','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 expect.set_options(timeout=20000)
 ctx=b.new_context(locale='es-CL',viewport={'width':1365,'height':900},service_workers='block');ctx.grant_permissions(['notifications'],origin=url)
 events=[]
 def intercept(route):
  req=route.request
  if '/api/v1/engagement' in req.url:
   items=req.post_data_json;events.extend((e,req.headers) for e in items);route.fulfill(status=200,json={'accepted':len(items)})
  elif '/api/v1/auth/me' in req.url:route.fulfill(status=200,json=profile)
  elif '/api/' in req.url:route.fulfill(status=200,json=[])
  elif req.url.startswith(url):route.continue_()
  else:route.abort()
 ctx.route('**/*',intercept)
 # Seed an old acceptance once, then retain actual new choices across pages.
 ctx.add_init_script(f"localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');localStorage.setItem('vyneural_access_token',{json.dumps(token)});localStorage.setItem('vyneural_perms_disabled','true');if(localStorage.getItem('{key}')===null)localStorage.setItem('vyneural-cookie-consent-v4','accepted');")
 def webmenu(page):
  page.locator('.auth-chip').click();page.get_by_role('menuitem',name='Permisos').click();expect(page.locator('#permissions-modal')).to_be_visible()
  assert page.locator('#perm-stats-title').is_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 page=ctx.new_page();page.goto(url+'/cuenta.html',wait_until='domcontentloaded');webmenu(page)
 expect(page.locator('#perm-stats-state')).to_have_text('Pendiente de confirmar');assert not events
 page.locator('#perm-stats-reject').click();expect(page.locator('#perm-stats-state')).to_have_text('Desactivadas')
 assert page.evaluate(f"localStorage.getItem('{key}')")=='rejected_durable';assert not events
 assert page.evaluate("localStorage.getItem('vyneural_perms_disabled')")=='true'
 expect(page.locator('#vyn-consent-banner')).to_be_hidden()
 page.locator('#perm-stats-accept').click();expect(page.locator('#perm-stats-state')).to_have_text('Activadas')
 expect(page.locator('#perm-stats-delivery')).to_contain_text('confirmó el último envío')
 assert any(e['kind']=='activity_ping' and h.get('authorization')=='Bearer '+token for e,h in events)
 assert page.evaluate("localStorage.getItem('vyneural_perms_disabled')")=='true'
 page.locator('#permissions-close').click()
 # Generate genuine queued playback events while transport reports offline.
 page.goto(url+'/',wait_until='domcontentloaded');page.wait_for_function('Boolean(window.__vyneural?.state)')
 page.evaluate("Object.defineProperty(navigator,'onLine',{value:false,configurable:true})")
 page.locator('#play-btn').click();page.wait_for_function('window.__vyneural.state().playing')
 webmenu(page);expect(page.locator('#perm-stats-delivery')).to_contain_text('pendientes de envío')
 second=ctx.new_page();second.goto(url+'/cuenta.html',wait_until='domcontentloaded');webmenu(second);expect(second.locator('#perm-stats-state')).to_have_text('Activadas')
 count=len(events);page.locator('#perm-stats-reject').click();expect(page.locator('#perm-stats-state')).to_have_text('Desactivadas');expect(second.locator('#perm-stats-state')).to_have_text('Desactivadas')
 assert page.evaluate("localStorage.getItem('vy-measure-device')") is None
 page.evaluate("Object.defineProperty(navigator,'onLine',{value:true,configurable:true});window.dispatchEvent(new Event('online'))")
 page.locator('#permissions-close').click();page.locator('#play-btn').click();page.wait_for_timeout(800);assert len(events)==count
 assert page.evaluate('!window.__vyneural.state().playing')
 ctx.close()
 # Android WebView: app navigation dropdown reaches the same consent model.
 mobile=b.new_context(locale='en-US',viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 mobile.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
 mobile.add_init_script("""localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');localStorage.setItem('vyneural-ui-language-v1','en');localStorage.setItem('vyneural-cookie-consent-v5','rejected_durable');localStorage.setItem('vyneural_perms_disabled','true');
 window.__statsFixture=[];window.AndroidBridgeNative={getVersion:()=> 'fixture',getPlatformInfo:()=>JSON.stringify({platform:'android',version:'fixture'}),getNativeAuth:()=>JSON.stringify({}),postMessage(raw){const m=JSON.parse(raw);if(m.command==='API_REQUEST'){const a=m.payload;let data=[];if(a.path==='/api/v1/engagement'){const ev=typeof a.body==='string'?JSON.parse(a.body):a.body;window.__statsFixture.push(...ev);data={accepted:ev.length};}queueMicrotask(()=>window.__vyneuralApiResponse(a.id,JSON.stringify({status:200,body:JSON.stringify(data)})));return JSON.stringify({status:'ACCEPTED'});}return JSON.stringify({status:'OK',data:{}});}};""")
 page=mobile.new_page();page.goto((root/'index.html').as_uri(),wait_until='domcontentloaded');page.wait_for_function('Boolean(window.__vyneural?.state)');page.locator('#nav-toggle').click();page.locator('[data-app-menu-action=permissions]').click()
 expect(page.locator('#permissions-modal')).to_be_visible();expect(page.locator('#perm-stats-state')).to_have_text('Disabled');assert not page.evaluate('window.__statsFixture.length')
 page.locator('#perm-stats-accept').click();expect(page.locator('#perm-stats-state')).to_have_text('Enabled');expect(page.locator('#perm-stats-delivery')).to_contain_text('acknowledged')
 assert page.evaluate("window.__statsFixture.some(e=>e.platform==='android'&&e.kind==='activity_ping')")
 page.locator('#perm-stats-reject').click();expect(page.locator('#perm-stats-state')).to_have_text('Disabled')
 assert page.evaluate("localStorage.getItem('vyneural-cookie-consent-v5')==='rejected_durable'&&localStorage.getItem('vy-measure-device')===null&&localStorage.getItem('vyneural_perms_disabled')==='true'")
 assert page.locator('.app-bottom-nav a').count()==3
 mobile.close();b.close()
server.shutdown();print('STATISTICS_PERMISSIONS_BROWSER_PASS: profile + homepage, queued playback and cross-tab durable revoke, native app menu, independent device permissions')
