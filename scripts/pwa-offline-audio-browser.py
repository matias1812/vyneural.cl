"""A first visit then true offline reload of built PWA, no production network."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]/'dist'
assert (root/'sw.js').exists(), 'Run npm run build first'
posts=[]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_POST(self):
        posts.append(self.path)
        self.send_error(404)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    ctx=browser.new_context(locale="es-CL",service_workers='allow',viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    ctx.route('https://**/*',lambda r:r.abort())
    ctx.add_init_script("""for (const v of [2,3,4]) localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
    localStorage.setItem('vyneural-cookie-consent-v5','rejected_durable');
    localStorage.setItem('vyneural-cookie-no-reminder-v3','1');
    localStorage.setItem('ob-quickstart-v1','true');
    localStorage.setItem('vyneural-welcome-premium-v1','1');""")
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url,wait_until='load')
    page.wait_for_function("!!navigator.serviceWorker.controller",timeout=30000)
    # No second online visit. App must be available from preloaded bundles.
    cached=page.evaluate("async()=> (await (await caches.open('vyneural-v6')).keys()).map(r=>new URL(r.url).pathname)")
    assert '/index.html' in cached and len([x for x in cached if x.startswith('/assets/')])>=5,cached
    ctx.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("typeof window.__vyneural?.state==='function' && typeof window.__audioProbe==='function'")
    assert page.locator('#play-btn').is_visible()
    assert not page.evaluate("window.__vyneural.state().playing")
    # Browser smooth-scroll can remain queued under simultaneous GPU/CPU work.
    # Scroll normally to center, require the real hit target, then genuine click.
    def click_play():
        play=page.locator('#play-btn')
        play.evaluate("(el)=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
        page.wait_for_function("()=>{const e=document.querySelector('#play-btn'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}",timeout=15000)
        play.click(timeout=15000)
    click_play()
    page.wait_for_function("window.__vyneural.state().playing && window.__audioProbe().ctx?.state==='running'",timeout=12000)
    t=page.evaluate("window.__audioProbe().ctx.currentTime")
    page.wait_for_function("t=>window.__audioProbe().ctx.currentTime>t+1.0",arg=t,timeout=12000)
    click_play()
    page.wait_for_function("!window.__vyneural.state().playing")
    assert not page.evaluate("localStorage.getItem('vy-measure-device')")
    assert not any('/engagement' in x for x in posts),posts
    assert not errors,errors
    print('First install → offline reload → real WebAudio context advances → pause; no signals under rejection. Cached hashed bundles:',len([x for x in cached if x.startswith('/assets/')]))
    ctx.close();browser.close()
server.shutdown()
