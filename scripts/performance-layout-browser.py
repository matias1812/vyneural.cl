"""Home layout at real desktop/mobile widths for ES/EN, guests and accounts."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlparse
import os,json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'dist'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
        mobile_en_only=os.environ.get('PERF_LAYOUT_MOBILE_EN_ONLY')
        sizes=[(320,640),(390,844)] if mobile_en_only else [(320,640),(390,844),(1440,900)]
        locales=[('en','en-US')] if mobile_en_only else [('es','es-CL'),('en','en-US')]
        for width,height in sizes:
            for language,locale in locales:
                for signed in [False,True]:
                    ctx=b.new_context(viewport={'width':width,'height':height},locale=locale,service_workers='block')
                    ctx.add_init_script("""try{localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-cookie-no-reminder-v3','1');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');for(const v of [2,3,4,5])localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');}catch{} window.perfShifts=[];new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)perfShifts.push(e.value);}).observe({type:'layout-shift',buffered:true});""")
                    if signed:ctx.add_init_script("localStorage.setItem('vyneural_access_token','synthetic');")
                    writes=[]
                    def route(r):
                        path=urlparse(r.request.url).path
                        if '/api/' in path:
                            if r.request.method!='GET':writes.append(path)
                            value={'id':'synthetic-account','email':'fixture@example.invalid','display_name':'Demo','email_verified':True} if '/auth/me' in path else {'is_premium':False,'premium_lifetime':False} if '/payments/status' in path else []
                            r.fulfill(status=200,json=value)
                        elif r.request.url.startswith(url):r.continue_()
                        else:r.abort()
                    ctx.route('**/*',route)
                    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                    page.goto(url+'/',wait_until='domcontentloaded')
                    page.wait_for_function('document.querySelector(".vy-language-toggle")?.dataset.active=== '+json.dumps(language))
                    page.locator('#loader').wait_for(state='detached',timeout=15000)
                    page.wait_for_function('document.querySelectorAll(".card").length>0')
                    invite=page.locator('.account-invite-hero')
                    assert invite.is_visible()==(not signed),(signed,invite.is_visible(),writes,errors)
                    assert page.locator('.vy-language-note').is_visible()==(language=='en')
                    assert page.locator('.vy-language-toggle').count()==1
                    assert page.locator('#auth-nav-slot').count()==1
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    bounds=page.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {nav:r('.site-nav').bottom,notice:r('.vy-language-note').bottom,badge:r('.hero-badge').top,panel:r('#estados').top,invite:r('.account-invite-hero').height,cls:perfShifts.reduce((a,b)=>a+b,0)}}""")
                    assert bounds['panel']>bounds['badge'] and bounds['invite']>0
                    if language=='en':assert bounds['notice']<=bounds['badge']
                    assert not errors,errors
                    assert not any('engagement' in x for x in writes),writes
                    if os.environ.get('PERF_ARTIFACT_DIR'):page.screenshot(path=str(Path(os.environ['PERF_ARTIFACT_DIR'])/f'layout-{width}-{language}-{signed}.png'))
                    print('PASS',width,language,'signed' if signed else 'guest',bounds,flush=True);ctx.close()
        b.close()
finally:srv.shutdown()
