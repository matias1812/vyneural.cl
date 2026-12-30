"""Upgrade real service worker + web shell from an earlier built distribution.
Usage: py scripts/pwa-consent-upgrade-browser.py PATH_TO_V4_CONSENT_DIST
No production network: local static HTTP and mocked analytics only.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import os,sys,json
old=Path(sys.argv[1]).resolve();new=Path(__file__).resolve().parents[1]/'dist'
assert "const CACHE = 'vyneural-v5'" in (old/'sw.js').read_text(encoding='utf8')
assert "const CACHE = 'vyneural-v6'" in (new/'sw.js').read_text(encoding='utf8')
state={'root':old};events=[]
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(state['root']),**kwargs)
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_POST(self):
  n=int(self.headers.get('Content-Length','0'));raw=self.rfile.read(n)
  if self.path=='/api/v1/engagement':
   data=json.loads(raw);events.extend(data);body=json.dumps({'accepted':len(data)}).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
  else:self.send_error(404)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 ctx=b.new_context(locale='es-CL',viewport={'width':390,'height':844},service_workers='allow')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) or r.request.url.startswith('data:') or r.request.url.startswith('blob:') else r.abort())
 ctx.add_init_script("localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');")
 page=ctx.new_page();page.goto(url+'/',wait_until='domcontentloaded');page.wait_for_function('Boolean(navigator.serviceWorker.controller)',timeout=30000)
 # The old bundle (state['root'] is still `old` here) predates the
 # vyn-consent-* rename — its actual DOM still uses the original id.
 page.locator('#cookie-accept').click();page.wait_for_function("localStorage.getItem('vyneural-cookie-consent-v4')==='accepted'");page.wait_for_timeout(500)
 assert page.evaluate("localStorage.getItem('vyneural-cookie-consent-v5')") is None
 assert 'vyneural-v5' in page.evaluate('caches.keys()');page.evaluate("localStorage.setItem('renewal-pwa-preference','preserved')")
 state['root']=new;previous=len(events)
 # Real browser updates the active service worker on next online load.
 page.reload(wait_until='domcontentloaded');page.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())')
 page.wait_for_function("caches.keys().then(k=>k.includes('vyneural-v6')&&!k.includes('vyneural-v5'))",timeout=30000)
 expect(page.locator('#vyn-consent-banner')).to_be_visible(timeout=12000);assert len(events)==previous
 # Offline launch now uses the renewed shell, not the old accepted version.
 ctx.set_offline(True);page.reload(wait_until='domcontentloaded');page.wait_for_function('Boolean(window.__vyneural?.state)',timeout=20000)
 assert page.evaluate("localStorage.getItem('vyneural-cookie-consent-v5')") is None
 assert page.evaluate("localStorage.getItem('renewal-pwa-preference')")=='preserved'
 # Same visit may hide reminder; manage settings remains available, no stats.
 assert len(events)==previous
 ctx.set_offline(False);page.locator('#vyn-consent-manage').click();page.locator('#vyn-consent-accept').click();page.wait_for_function("localStorage.getItem('vyneural-cookie-consent-v5')==='accepted'")
 page.reload(wait_until='domcontentloaded');page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden()
 assert any(e['kind']=='activity_ping' for e in events[previous:]);ctx.close();b.close()
server.shutdown();print('PWA_CONSENT_UPGRADE_PASS: actual v5→v6 cache upgrade, offline shell renewed, no tracking until new explicit consent, settings preserved')
