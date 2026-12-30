"""Local browser playback; all API calls intercepted, no production writes."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json,os,time
root=Path(__file__).resolve().parents[1]/'dist'
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=s.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(s.server_port)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 for choice in ['Aceptar estadísticas','Solo lo esencial en esta visita','No volver a preguntar']:
  ctx=b.new_context(locale="es-CL",viewport={'width':1280,'height':900},service_workers='block')
  events=[];requests=[];errors=[]
  def intercept(route):
   req=route.request
   if '/api/v1/engagement' in req.url:
    items=req.post_data_json;events.extend(items);requests.append((req.headers,items))
    route.fulfill(status=200,content_type='application/json',body=json.dumps({'accepted':len(items)}))
   elif '/api/' in req.url:route.fulfill(status=404,content_type='application/json',body='{}')
   elif not req.url.startswith(url):route.abort()
   else:route.continue_()
  ctx.route('**/*',intercept)
  # This is a listening/consent gate, not an onboarding test. Complete only
  # unrelated tours, and still make the actual current banner choice.
  ctx.add_init_script("localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');")
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.wait_for_timeout(2600)
  page.get_by_role('button',name=choice,exact=True).click(timeout=15000)
  expected='accepted' if choice=='Aceptar estadísticas' else 'rejected'
  assert page.evaluate("localStorage.getItem('vyneural-cookie-consent-v5')")==('rejected_durable' if choice=='No volver a preguntar' else expected)
  page.locator('#play-btn').click(timeout=15000);page.wait_for_function('window.__vyneural.state().playing')
  if expected=='accepted':
   deadline=time.monotonic()+20
   while not any(e['kind']=='heartbeat' and e['seconds']>=1 for e in events) and time.monotonic()<deadline:page.wait_for_timeout(200)
  else:page.wait_for_timeout(6500)
  page.locator('#play-btn').click(timeout=15000);page.wait_for_function('!window.__vyneural.state().playing');page.wait_for_timeout(1100)
  if choice=='Aceptar estadísticas':
   assert any(e['kind']=='activity_ping' and e['seconds']==0 for e in events),events
   assert any(e['kind']=='started' for e in events),events
   assert any(e['kind']=='heartbeat' and e['seconds']>=1 for e in events),events
   assert sum(e['seconds'] for e in events)>0
   assert all(h.get('x-vy-device') and not h.get('authorization') for h,_ in requests)
   print('anonymous accepted:',[(e['kind'],e['seconds'],e['platform']) for e in events],flush=True)
  else:
   assert not events,events;assert page.evaluate("localStorage.getItem('vy-measure-device')") is None
   print('anonymous declined: no signals and no device id',flush=True)
  assert not errors,errors
  ctx.close()
 b.close()
s.shutdown()
