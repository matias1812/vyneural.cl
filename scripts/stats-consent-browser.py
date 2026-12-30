"""Exercise the real consent banner across visits with all API requests mocked."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=s.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(s.server_port)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage'])
 events=[]
 def new(storage=None):
  ctx=b.new_context(locale="es-CL",viewport={'width':390,'height':844},is_mobile=True,has_touch=True,storage_state=storage,service_workers='block')
  def mock(route):
   req=route.request
   if '/api/v1/engagement' in req.url:
    items=req.post_data_json;events.extend(items);route.fulfill(status=200,content_type='application/json',body=json.dumps({'accepted':len(items)}))
   elif '/api/' in req.url:route.fulfill(status=404,content_type='application/json',body='{}')
   elif not req.url.startswith(url):route.abort()
   else:route.continue_()
  ctx.route('**/*',mock);page=ctx.new_page();page.goto(url+'/beneficios.html');page.wait_for_timeout(1500);return ctx,page
 ctx,page=new()
 assert page.locator('#vyn-consent-banner').is_visible()
 page.get_by_role('button',name='Solo lo esencial en esta visita').click();assert not page.locator('#vyn-consent-banner').is_visible()
 page.reload();page.wait_for_timeout(1500);assert not page.locator('#vyn-consent-banner').is_visible()
 assert not events and page.evaluate("localStorage.getItem('vy-measure-device')") is None
 state=ctx.storage_state();ctx.close()
 ctx,page=new(state);assert page.locator('#vyn-consent-banner').is_visible();page.get_by_role('button',name='No volver a preguntar').click()
 state=ctx.storage_state();ctx.close()
 ctx,page=new(state);assert not page.locator('#vyn-consent-banner').is_visible()
 assert not events and page.evaluate("localStorage.getItem('vy-measure-device')") is None
 # The user can always reopen the consent settings.
 page.locator('#vyn-consent-manage').click();assert page.locator('#vyn-consent-banner').is_visible()
 page.get_by_role('button',name='Aceptar estadísticas').click();page.wait_for_timeout(500);assert any(e['kind']=='activity_ping' for e in events)
 state=ctx.storage_state();ctx.close()
 ctx,page=new(state);assert not page.locator('#vyn-consent-banner').is_visible();ctx.close()
 b.close()
s.shutdown()
print('Temporary decline persists throughout visit, next visit prompts, durable refusal is honored, manual settings reenable consent.')
