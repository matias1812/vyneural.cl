"""Browser-level Premium preset navigation, with network mocked (no real account)."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright
import json,os,base64

root=Path(os.environ['VY_DIST']) if 'VY_DIST' in os.environ else Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
uid='00000000-0000-4000-8000-000000000001'
token='fake.'+base64.urlsafe_b64encode(json.dumps({'sub':uid}).encode()).decode().rstrip('=')+'.fake'
special='solfeggio417'
history=[{'id':special,'name':'Fixture especial','band':'Theta','min':1,'ts':1787777777000}]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    def fresh(kind='guest',delay=False,query='',saved=None):
        ctx=browser.new_context(locale="es-CL",viewport={'width':1280,'height':900},service_workers='block',reduced_motion='reduce')
        delayed=[]; errors=[]; requests=[]; enabled={'delay':delay}
        def mock(route):
            path=route.request.url.split('?')[0]
            if path.endswith('/payments/status'):
                requests.append(path)
                if enabled['delay']: delayed.append(route)
                else: route.fulfill(status=200,json={'is_premium':kind=='premium'})
            elif path.endswith('/auth/me'):
                route.fulfill(status=200,json={'id':uid,'email':'fixture@example.invalid','display_name':'Fixture','email_verified':True,'is_premium':kind=='premium'})
            elif path.endswith(('/favorites','/frequencies','/alarms','/itineraries','/comments')):
                route.fulfill(status=200,json=[])
            elif '/api/' in path:route.fulfill(status=404,json={})
            elif not path.startswith(url):route.abort()
            else:route.continue_()
        ctx.route('**/*',mock)
        init="""
        localStorage.setItem('ob-quickstart-v1','true');
        localStorage.setItem('vyneural-welcome-premium-v1','1');
        localStorage.setItem('vyneural-cookie-consent-v5','rejected_durable');
        localStorage.setItem('vyneural-cookie-consent-v3','rejected');
        localStorage.setItem('vyneural-cookie-no-reminder-v3','1');
        sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
        window.__mediaHandlers={};
        if(navigator.mediaSession) {
          const original=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
          navigator.mediaSession.setActionHandler=(action,fn)=>{ window.__mediaHandlers[action]=fn; original(action,fn); };
        }
        """
        init+=f"localStorage.setItem('ob-history-v1',{json.dumps(json.dumps(history))});"
        if saved: init+=f"localStorage.setItem('ob-session-v1',{json.dumps(json.dumps(saved))});"
        if kind!='guest': init+=f"localStorage.setItem('vyneural_access_token',{json.dumps(token)});"
        ctx.add_init_script(init)
        page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+query,wait_until='domcontentloaded')
        page.wait_for_function("window.__vyneural?.state")
        return ctx,page,delayed,enabled,errors,requests
    def state(page):return page.evaluate("window.__vyneural.state()")
    def select(page,id):page.evaluate("(id)=>window.__vyneural.selectState(id)",id)
    def close_gate(page):
        auth=page.locator('#auth-modal'); gate=page.locator('#premium-required-modal')
        if auth.is_visible():page.locator('#auth-close').click()
        if gate.is_visible():page.locator('.premium-offer-close').click()
    def wait_denial(page,kind):
        locator=page.locator('#auth-modal' if kind=='guest' else '#premium-required-modal')
        locator.wait_for(state='visible',timeout=6000)
    def allow_routes(page,delayed,enabled,kind):
        enabled['delay']=False
        while delayed:delayed.pop().fulfill(status=200,json={'is_premium':kind=='premium'})
        page.wait_for_timeout(300)
    def assert_no_errors(errors):assert not errors,errors

    for kind in ('guest','free','premium'):
        ctx,page,_,_,errors,_=fresh(kind)
        page.wait_for_timeout(350)
        select(page,'meditacion');before=state(page)
        # Explicit card control must retain activation/login behavior.
        page.locator('.band-chip[data-goal=especiales]').click()
        page.locator(f'.card[data-id={special}]').click()
        if kind=='premium':
            page.wait_for_function("(id)=>window.__vyneural.state().state===id",arg=special)
        else:
            wait_denial(page,kind);assert state(page)['state']==before['state'];close_gate(page)
        select(page,'meditacion');page.wait_for_timeout(100)
        # Public API.
        select(page,special)
        if kind=='premium':page.wait_for_function("(id)=>window.__vyneural.state().state===id",arg=special)
        else:wait_denial(page,kind);assert state(page)['state']=='meditacion';close_gate(page)
        # Keyboard arrow from free selection into visible Especiales.
        select(page,'meditacion');page.evaluate('document.activeElement.blur()')
        page.keyboard.press('ArrowRight')
        if kind=='premium':page.wait_for_function("window.__vyneural.state().state!=='meditacion'")
        else:wait_denial(page,kind);assert state(page)['state']=='meditacion';close_gate(page)
        # Web MediaSession and API previous/next share moveTrack.
        select(page,'meditacion')
        page.evaluate("window.__mediaHandlers.nexttrack()")
        if kind=='premium':page.wait_for_function("window.__vyneural.state().state!=='meditacion'")
        else:wait_denial(page,kind);assert state(page)['state']=='meditacion';close_gate(page)
        select(page,'meditacion');page.evaluate('window.__vyneural.prev()')
        if kind=='premium':page.wait_for_function("window.__vyneural.state().state!=='meditacion'")
        else:wait_denial(page,kind);assert state(page)['state']=='meditacion';close_gate(page)
        # Local history cannot bypass a current entitlement.
        select(page,'meditacion');page.locator('#history-btn').click()
        page.locator('#history-list li').first.click()
        if kind=='premium':page.wait_for_function("(id)=>window.__vyneural.state().state===id",arg=special)
        else:wait_denial(page,kind);assert state(page)['state']=='meditacion';close_gate(page)
        # Free audio still starts with real user gesture.
        select(page,'meditacion');page.locator('#play-btn').click()
        page.wait_for_function('window.__vyneural.state().playing')
        page.locator('#play-btn').click()
        assert_no_errors(errors)
        print(kind+': card, API, keyboard, MediaSession, prev, history, and free play PASS',flush=True)
        ctx.close()

    # Pending deep-link and saved-session entitlement must not start.
    for kind in ('free','premium'):
        for query,saved in [('?state='+special,None),('',{'state':special})]:
            ctx,page,delayed,enabled,errors,_=fresh(kind,True,query,saved)
            page.wait_for_timeout(250);assert delayed
            assert state(page)['state']==special
            page.locator('#play-btn').click()
            assert not state(page)['playing'],state(page)
            allow_routes(page,delayed,enabled,kind)
            if kind=='free':page.wait_for_function("(id)=>window.__vyneural.state().state!==id",arg=special)
            else:
                assert state(page)['state']==special
                page.locator('#play-btn').click();page.wait_for_function('window.__vyneural.state().playing')
            assert_no_errors(errors)
            print(kind+': pending entitlement blocks playback, '+('deep link' if query else 'saved state')+' PASS',flush=True)
            ctx.close()

    # A fixed shared snapshot intentionally remains freely playable, even
    # when its original preset was gated; this is not Premium editing.
    snapshot={'v':1,'state':special,'name':'Compartida 417','base':417,'beat':4.5,'wave':'sine','condition':'binaural','duration':0,'volume':0.6,'ambient':[],'ambientVolume':0.7,'layerVolumes':{}}
    ctx,page,_,_,errors,_=fresh('guest',query='?'+urlencode({'session':json.dumps(snapshot)}))
    assert state(page)['base']==417 and state(page)['beat']==4.5
    assert state(page)['state']!=special
    page.locator('#play-btn').click();page.wait_for_function('window.__vyneural.state().playing')
    assert_no_errors(errors);ctx.close()
    print('guest fixed shared snapshot remains playable PASS',flush=True)

    # A response from a stale selection must not overwrite a later free choice.
    ctx,page,delayed,enabled,errors,_=fresh('premium',True)
    select(page,special);page.wait_for_timeout(250)
    select(page,'meditacion');allow_routes(page,delayed,enabled,'premium')
    assert state(page)['state']=='meditacion',state(page)
    assert_no_errors(errors);ctx.close()
    print('late Premium selection response cannot overwrite free choice PASS',flush=True)
    browser.close()
server.shutdown()
