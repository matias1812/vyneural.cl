"""Actual Chromium service-worker lifecycle with only local synthetic content."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os

root=Path(__file__).resolve().parents[1]
sw=(root/'public/sw.js').read_bytes()
state={'home':'GENERATOR_PUBLIC_V1'}
class Fixture(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        u=urlsplit(self.path); p=u.path
        status=200; ct='text/html; charset=utf-8'
        if p=='/sw.js': content=sw; ct='application/javascript'
        elif p=='/index.html':
            self.send_response(308);self.send_header('Location','/');self.end_headers();return
        elif p=='/':
            text=state['home'] if not u.query else 'SHARED_QUERY_FIXTURE'
            content=f'<!doctype html><link rel="modulepreload" href="./assets/preload-abcdef12.js"><h1>{text}</h1>'.encode()
        elif p in ('/cuenta','/admin','/confirmar-correo','/restablecer','/pago-retorno','/oneclick-retorno','/beneficios'):
            content=f'<!doctype html><h1>FIXTURE {p}</h1>'.encode()
        elif p in ('/assets/main-abcdef12.js','/assets/preload-abcdef12.js'):
            content=b'/* STATIC_NEW */'; ct='text/javascript'
        elif p.startswith('/api/') or p=='/health/db' or p=='/unknown-private':
            content=b'{"fixture":true}';ct='application/json'
        elif p.startswith('/icons/') or p in ('/icon.svg','/favicon.ico','/manifest.webmanifest'):
            content=b'fixture';ct='application/octet-stream'
        else:
            status=404;content=b'missing'
        self.send_response(status)
        self.send_header('Content-Type',ct);self.send_header('Cache-Control','no-store')
        self.end_headers();self.wfile.write(content)

server=ThreadingHTTPServer(('127.0.0.1',0),Fixture)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(locale="es-CL",service_workers='allow')
    page=ctx.new_page();page.goto(url)
    # Simulate a v4 cache whose /index.html was contaminated by a previous
    # navigation, and an already-open chunk from the prior release.
    page.evaluate("""async () => {
      const old=await caches.open('vyneural-v4');
      await old.put('/index.html',new Response('PRIVATE_OLD_FIXTURE',{headers:{'Content-Type':'text/html'}}));
      await old.put('/assets/old-abcdef12.js',new Response('/* STATIC_OLD */',{headers:{'Content-Type':'text/javascript'}}));
      await old.put('/api/v1/auth/me',new Response('PRIVATE_API_FIXTURE'));
      const other=await caches.open('independent-cache');await other.put('/untouched',new Response('other'));
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
    }""")
    page.wait_for_function("!!navigator.serviceWorker.controller",timeout=15000)
    assert page.evaluate("async()=> !!(await (await caches.open('vyneural-v5')).match('/assets/preload-abcdef12.js'))")
    page.reload()
    assert page.locator('h1').inner_text()=='GENERATOR_PUBLIC_V1'
    assert page.evaluate("caches.keys()")==['independent-cache','vyneural-v5'] or set(page.evaluate("caches.keys()"))=={'independent-cache','vyneural-v5'}
    assert page.evaluate("async()=> (await (await caches.open('vyneural-v5')).match('/index.html')).text()").find('GENERATOR_PUBLIC_V1')>=0
    assert page.evaluate("async()=> (await (await caches.open('vyneural-v5')).match('/assets/old-abcdef12.js')).text()")=='/* STATIC_OLD */'
    assert not page.evaluate("async()=> !!(await (await caches.open('vyneural-v5')).match('/api/v1/auth/me'))")
    # Dynamic and private navigation is never cached in the public fallback.
    for path in ['/admin','/cuenta','/confirmar-correo?token=synthetic','/pago-retorno','/beneficios','/?session=synthetic']:
        page.goto(url+path)
        assert page.evaluate("async()=> (await (await caches.open('vyneural-v5')).match('/index.html')).text()").find('GENERATOR_PUBLIC_V1')>=0,path
    for path in ['/api/v1/auth/me','/health/db','/unknown-private','/assets/main-abcdef12.js']:
        assert page.evaluate("async path=> (await fetch(path)).ok",path)
    keys=page.evaluate("async()=> (await (await caches.open('vyneural-v5')).keys()).map(r=>new URL(r.url).pathname)")
    assert '/assets/main-abcdef12.js' in keys
    assert not any(x in keys for x in ['/admin','/cuenta','/api/v1/auth/me','/health/db','/unknown-private','/beneficios'])
    # The independent cache is not erased by SW migration.
    assert page.evaluate("async()=> (await (await caches.open('independent-cache')).match('/untouched')).text()")=='other'
    ctx.set_offline(True)
    for path in ['/','/?session=synthetic','/beneficios']:
        page.goto(url+path)
        assert page.locator('h1').inner_text()=='GENERATOR_PUBLIC_V1',path
    assert page.evaluate("async()=> (await fetch('/assets/main-abcdef12.js')).text()")=='/* STATIC_NEW */'
    assert page.evaluate("async()=> (await fetch('/assets/old-abcdef12.js')).text()")=='/* STATIC_OLD */'
    for path in ['/api/v1/auth/me','/health/db','/unknown-private']:
        assert not page.evaluate("async path=>{try{return (await fetch(path)).ok}catch{return false}}",path),path
    for path in ['/cuenta','/admin','/restablecer?token=synthetic','/oneclick-retorno']:
        response=page.goto(url+path)
        assert response.status==503,path
        assert page.get_by_role('link',name='Abrir Vyneural').get_attribute('href')=='/'
        assert not page.get_by_text('PRIVATE_OLD_FIXTURE').count()
    ctx.set_offline(False)
    state['home']='GENERATOR_PUBLIC_V2'
    page.goto(url+'/');assert page.locator('h1').inner_text()=='GENERATOR_PUBLIC_V2'
    ctx.set_offline(True);page.reload();assert page.locator('h1').inner_text()=='GENERATOR_PUBLIC_V2'
    ctx.close();browser.close()
server.shutdown()
print('PWA Chromium: public-shell precache after first load and clean URL redirects; stale/private fallback eliminated; migrated old hashed chunks; unrelated cache preserved; no API/private cache; offline generator/deep links and 503 private fallback; updated shell revalidated.')
