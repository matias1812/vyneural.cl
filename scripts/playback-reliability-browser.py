"""Actual browser play control, isolated fixtures. No contact with production."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import base64
import json
import os
import time
import uuid

s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=s.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(s.server_port)
account=str(uuid.uuid4())
token='fixture.'+base64.urlsafe_b64encode(json.dumps({'sub':account}).encode()).decode().rstrip('=')+'.fixture'
RAW_ERROR='synthetic constructor detail never sent'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    def fresh(choice='accepted',mode='normal',registered=False):
        ctx=b.new_context(locale="es-CL",viewport={'width':1280,'height':900},service_workers='block')
        events=[];errors=[]
        def route(r):
            req=r.request
            if '/api/v1/engagement' in req.url:
                items=req.post_data_json
                events.extend((e,req.headers) for e in items)
                r.fulfill(status=200,json={'accepted':len(items)})
            elif '/auth/me' in req.url:
                r.fulfill(status=200,json={'id':account,'email':'fixture@example.invalid','display_name':'Fixture','email_verified':True})
            elif '/api/' in req.url:r.fulfill(status=404,json={})
            elif not req.url.startswith(url):r.abort()
            else:r.continue_()
        ctx.route('**/*',route)
        init="localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');"
        if choice=='legacy':
            init+="for (const v of [2,3]) localStorage.setItem('vyneural-cookie-consent-v'+v,'accepted');"
        else:init+=f"for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,{json.dumps(choice)});"
        if registered:init+=f"localStorage.setItem('vyneural_access_token',{json.dumps(token)});"
        if mode=='unsupported':
            init+="delete window.AudioContext;delete window.webkitAudioContext;"
        if mode=='constructor-error':
            init+=f"window.__fixtureAudioContext=window.AudioContext;window.AudioContext=class {{constructor(){{throw new Error({json.dumps(RAW_ERROR)})}}}};delete window.webkitAudioContext;"
        if mode in ('native-denied','native-ok','native-ambiguous'):
            status={'native-denied':'DENIED','native-ok':'OK','native-ambiguous':'BRIDGE_ERROR'}[mode]
            init+=f"window.__fixtureNativeStatus={json.dumps(status)};"
            init+="""
            window.__fixtureNativeEvents=[];window.__fixtureStartCommands=[];window.__fixtureStopPauseCommands=[];window.__fixtureRunning=false;
            window.AndroidBridgeNative={
                getPlatformInfo(){return JSON.stringify({platform:'android',version:'fixture',sdkVersion:36})},
                postMessage(raw){
                    const {command,payload}=JSON.parse(raw);
                    if(command==='API_REQUEST'){
                        let status=404,body={};
                        if(payload.path?.includes('/engagement')||payload.url?.includes('/engagement')){
                            const items=typeof payload.body==='string'?JSON.parse(payload.body):payload.body;
                            window.__fixtureNativeEvents.push(...items);
                            status=200;body={accepted:items.length};
                        }
                        queueMicrotask(()=>window.__vyneuralApiResponse(payload.id,JSON.stringify({status,body:JSON.stringify(body)})));
                        return JSON.stringify({status:'ACCEPTED'});
                    }
                    if(command==='GET_AUDIO_STATE')return JSON.stringify({status:'OK',command,data:{serviceRunning:window.__fixtureRunning,playbackState:window.__fixtureRunning?'playing':'stopped',renderedSeconds:0}});
                    if(command==='START_BACKGROUND_AUDIO'||command==='RESUME_BACKGROUND_AUDIO'){
                        window.__fixtureStartCommands.push(command);
                        if(window.__fixtureNativeStatus==='OK')window.__fixtureRunning=true;
                        return JSON.stringify({status:window.__fixtureNativeStatus,command});
                    }
                    if(command==='STOP_BACKGROUND_AUDIO'||command==='PAUSE_BACKGROUND_AUDIO')window.__fixtureStopPauseCommands.push(command);
                    if(command==='STOP_BACKGROUND_AUDIO')window.__fixtureRunning=false;
                    return JSON.stringify({status:'OK',command});
                }
            };
            """
        ctx.add_init_script(init)
        page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url,wait_until='domcontentloaded')
        page.locator('#play-btn').wait_for()
        return ctx,page,events,errors
    def failed(events):
        return [e for e,h in events if e['kind']=='playback_start_failed']
    def wait_for(page,predicate,timeout=10):
        deadline=time.monotonic()+timeout
        while not predicate() and time.monotonic()<deadline:page.wait_for_timeout(100)
        assert predicate()
    def verify_payload(e,source,platform):
        assert e['source']==source and e['platform']==platform
        assert e['seconds']==0 and e['plan']=='' and e['session']==e['event_id']
        assert set(e)=={'event_id','session','at','kind','source','platform','plan','seconds'}
        assert RAW_ERROR not in json.dumps(e)

    # Confirmed preflight error: not even an audio engine starts. Two explicit
    # attempts have two independent events (one per attempt), no phantom audio.
    ctx,page,events,errors=fresh(mode='unsupported')
    for expected in (1,2):
        page.locator('#play-btn').click()
        wait_for(page,lambda:len(failed(events))==expected)
        assert 'no soporta reproducción' in page.locator('#toast').inner_text()
        assert page.locator('#play-btn').get_attribute('aria-label')=='Comenzar sesión'
    for e in failed(events):verify_payload(e,'audio_web','web')
    assert len({e['event_id'] for e in failed(events)})==2
    assert not any(e['kind'] in ('started','heartbeat') for e,h in events)
    assert not errors,errors
    print('guest actual unsupported-WebAudio play: 2 attempts, exactly 2 failures, no playback event',flush=True)
    ctx.close()

    ctx,page,events,errors=fresh(mode='unsupported',registered=True)
    page.locator('#play-btn').click();wait_for(page,lambda:len(failed(events))==1)
    verify_payload(failed(events)[0],'audio_web','web')
    assert next(h for e,h in events if e['kind']=='playback_start_failed').get('authorization')=='Bearer '+token
    assert not errors,errors
    print('authenticated actual unsupported-WebAudio play: real account attribution',flush=True)
    ctx.close()

    for choice in ('rejected','legacy'):
        ctx,page,events,errors=fresh(choice=choice,mode='unsupported')
        page.locator('#play-btn').click();page.wait_for_timeout(1500)
        assert not failed(events),events
        if choice in ('rejected','legacy'):
            assert not events and page.evaluate("localStorage.getItem('vy-measure-device')") is None
        assert not errors,errors
        print(f'{choice}: no new failure signal; user sees existing unsupported notice',flush=True)
        ctx.close()

    def assert_retryable(page):
        assert page.evaluate("window.__vyneural.state().playing") is False
        assert page.evaluate("window.__audioProvider()")=='none'
        assert page.evaluate("window.__audioState.state")=='ERROR'
        assert page.evaluate("window.__lifecycle.state")=='STOPPED'
        assert page.evaluate("window.__sessionLog.startWall")==None
        assert page.locator('#play-btn').get_attribute('aria-label')=='Comenzar sesión'
        assert not page.locator('#play-btn').evaluate("e=>e.classList.contains('playing')")
        assert not page.evaluate("document.documentElement.classList.contains('vy-listening')")
        assert 'No pudimos iniciar' in page.locator('#toast').inner_text()
    for choice in ('accepted','rejected'):
        ctx,page,events,errors=fresh(choice=choice,mode='constructor-error')
        history=page.evaluate("localStorage.getItem('ob-history-v1')")
        page.locator('#play-btn').click()
        if choice=='accepted':
            wait_for(page,lambda:len(failed(events))==1)
            verify_payload(failed(events)[0],'audio_web','web')
        else:
            page.wait_for_timeout(500)
            assert not events
        assert_retryable(page)
        assert not errors,errors
        assert page.evaluate("localStorage.getItem('ob-history-v1')")==history
        assert not any(e['kind'] in ('started','heartbeat') for e,h in events)
        # Same page, actual button retry after the fixture context is restored.
        page.evaluate("()=>{window.AudioContext=window.__fixtureAudioContext}")
        page.locator('#play-btn').click()
        assert page.evaluate("window.__vyneural.state().playing") is True
        assert page.evaluate("window.__audioState.state")=='PLAYING'
        if choice=='accepted':
            wait_for(page,lambda:any(e['kind']=='heartbeat' and e['seconds']>0 for e,h in events),timeout=15)
            assert len(failed(events))==1
        else:
            page.wait_for_timeout(700)
            assert not events
        page.locator('#play-btn').click()
        assert not errors,errors
        print(f'constructor failure ({choice}): restored retryable state without history/phantom audio; real retry succeeded',flush=True)
        ctx.close()

    ctx,page,events,errors=fresh()
    page.locator('#play-btn').click()
    wait_for(page,lambda:any(e['kind']=='heartbeat' and e['seconds']>0 for e,h in events),timeout=15)
    page.locator('#play-btn').click();page.wait_for_timeout(500)
    assert not failed(events) and not errors,errors
    print('real web playback + measured heartbeat + normal pause: no failure',flush=True)
    ctx.close()

    def native_click(page):
        # Native fixture at desktop-sized viewport has BOTH sticky header and
        # bottom app navigation. A normal centered scroll avoids Playwright's
        # oscillating auto-scroll as content-visibility settles. Require a
        # genuine, stable hit target before the ordinary (unforced) click.
        btn=page.locator('#play-btn')
        btn.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_function("""async()=>{const el=document.querySelector('#play-btn');let previous=null;for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);if(!hit||!el.contains(hit))return false;let now=[x,y,r.width,r.height];if(previous&&now.some((v,j)=>Math.abs(v-previous[j])>.5))return false;previous=now;}return true}""",timeout=15000)
        btn.click()

    for mode in ('native-denied','native-ok','native-ambiguous'):
        ctx,page,events,errors=fresh(mode=mode)
        native_click(page)
        wait_for(page,lambda:len(page.evaluate('window.__fixtureStartCommands'))==1)
        if mode=='native-denied':
            wait_for(page,lambda:any(e['kind']=='playback_start_failed' for e in page.evaluate('window.__fixtureNativeEvents')))
            failures=[e for e in page.evaluate('window.__fixtureNativeEvents') if e['kind']=='playback_start_failed']
            assert len(failures)==1
            verify_payload(failures[0],'audio_native','android')
            assert_retryable(page)
            assert not any(e['kind']=='started' for e in page.evaluate('window.__fixtureNativeEvents'))
            assert page.evaluate('window.__fixtureStopPauseCommands')==[]
            page.evaluate("window.__fixtureNativeStatus='OK'")
            native_click(page)
            wait_for(page,lambda:len(page.evaluate('window.__fixtureStartCommands'))==2)
            assert page.evaluate("window.__vyneural.state().playing") is True
            assert page.evaluate("window.__audioProvider()")=='native'
            assert page.evaluate('window.__fixtureStopPauseCommands')==[]
            assert len([e for e in page.evaluate('window.__fixtureNativeEvents') if e['kind']=='playback_start_failed'])==1
        else:
            page.wait_for_timeout(1500)
            assert not any(e['kind']=='playback_start_failed' for e in page.evaluate('window.__fixtureNativeEvents'))
            assert page.evaluate("window.__vyneural.state().playing") is True
        assert not failed(events) # native API mock captured locally, no HTTP write
        assert not errors,errors
        print(f'{mode}: explicit native dispatch outcome only, no inferred audio failure',flush=True)
        ctx.close()
    b.close()
s.shutdown()
