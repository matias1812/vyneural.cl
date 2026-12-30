"""Verify real loader readiness, animated background and native asset entry."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlparse
import os
from playwright.sync_api import sync_playwright

root=Path(os.environ.get('PERF_WEB_ROOT',Path(__file__).resolve().parents[1]/'dist')).resolve()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--allow-file-access-from-files','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
        cases=[(True,390,844)] if os.environ.get('PERF_NATIVE_ONLY') else [(False,390,844),(False,1440,900),(True,390,844)]
        for native,width,height in cases:
            ctx=b.new_context(viewport={'width':width,'height':height},locale='es-CL',service_workers='block')
            ctx.add_init_script("""try { localStorage.setItem('ob-quickstart-v1','true'); localStorage.setItem('vyneural-cookie-no-reminder-v3','1');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');for(const v of [2,3,4,5])localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected'); } catch{}""")
            if native:
                ctx.add_init_script("""window.AndroidBridgeNative={getVersion:()=> 'test',getPlatformInfo:()=>JSON.stringify({platform:'android'}),postMessage:raw=>{const m=JSON.parse(raw);if(m.command==='API_REQUEST'){const a=m.payload;const body=a.path?.endsWith('/payments/plans')?{plans:{monthly:{amount:2990,days:30},annual:{amount:19990,days:365},lifetime:{amount:49990,days:null}}}:{is_premium:false,premium_lifetime:false};queueMicrotask(()=>window.__vyneuralApiResponse(a.id,JSON.stringify({status:200,body:JSON.stringify(body)})));return JSON.stringify({status:'ACCEPTED'});}return JSON.stringify({status:'OK',data:m.command==='GET_AUDIO_STATE'?{serviceRunning:false}:{}});}};""")
            def route(r):
                if r.request.url.startswith(url) and '/api/' not in r.request.url or r.request.url.startswith('file:'):r.continue_()
                elif '/api/' in urlparse(r.request.url).path:r.fulfill(status=200,json=[])
                else:r.abort()
            ctx.route('**/*',route)
            page=ctx.new_page();errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            if native:
                page.on('console',lambda e:print('console',e.type,e.text,flush=True) if e.type in ('error','warning') else None)
                page.on('requestfailed',lambda r:print('requestfailed',r.url,r.failure,flush=True))
            page.goto((root/'index.html').as_uri() if native else url+'/',wait_until='domcontentloaded')
            page.locator('#loader').wait_for(state='detached',timeout=15000)
            page.wait_for_function("document.querySelector('#starfield').width>0&&document.querySelector('#starfield').height>0&&window.__vyneural",timeout=15000)
            canvas=page.locator('#starfield')
            first=canvas.evaluate('(c)=>c.toDataURL()')
            page.wait_for_function('(initial)=>document.querySelector("#starfield").toDataURL()!==initial',arg=first,timeout=15000)
            assert canvas.evaluate('(c)=>{const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;return d.some((n,i)=>i%4===3&&n>0)}'), 'background is visibly animated'
            assert page.locator('.hero h1').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            if native:
                modal=page.locator('#welcome-premium-modal')
                modal.wait_for(state='visible',timeout=15000)
                assert modal.locator('.welcome-premium-price strong').inner_text()
                modal.locator('.welcome-premium-free').click()
                modal.wait_for(state='detached')
            else: assert not page.locator('#welcome-premium-modal').count()
            if os.environ.get('PERF_ARTIFACT_DIR'):page.screenshot(path=str(Path(os.environ['PERF_ARTIFACT_DIR'])/f'visual-{native}-{width}.png'))
            assert not errors,errors
            print('PASS ready, animated starfield, layout',native,width,height,flush=True)
            ctx.close()
        b.close()
finally:srv.shutdown()
