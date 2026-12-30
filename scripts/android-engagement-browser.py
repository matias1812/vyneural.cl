"""Actual built generator under file:// with a synthetic Android Kotlin bridge.

This checks the WebView-side wire contract, not actual AudioTrack, Play release,
or a physical Android OS. All API replies and rendered clocks are fixtures.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
import json
import os
import re
import uuid

ROOT=Path(__file__).resolve().parents[1]/'dist'
URL=(ROOT/'index.html').as_uri()
ACCOUNT=str(uuid.uuid4())
TOKEN='fixture.'+base64.urlsafe_b64encode(json.dumps({'sub':ACCOUNT}).encode()).decode().rstrip('=')+'.fixture'
UUID=re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',re.I)
AUDIO={'started','heartbeat','paused','resumed','completed','stopped'}
INIT=r"""
localStorage.setItem('ob-quickstart-v1','true');
localStorage.setItem('vyneural-cookie-consent-v4','accepted');
sessionStorage.setItem('vyneural-cookie-prompt-visit-v4','1');
localStorage.setItem('vyneural-welcome-premium-v1','1');
const F=window.__androidFixture={clock:100,playback:'stopped',running:false,
    attempts:[],accepted:[],commands:[],failNext:false,online:true,visible:true};
Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>F.online});
Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>F.visible?'visible':'hidden'});
Object.defineProperty(document,'hidden',{configurable:true,get:()=>!F.visible});
window.AndroidBridgeNative={
  getVersion(){return '1.0.0'},
  getPlatformInfo(){return JSON.stringify({platform:'android',version:'1.0.0',sdkVersion:36})},
  getNativeAuth(){return JSON.stringify({})},
  postMessage(raw){
    const {command,payload}=JSON.parse(raw);
    F.commands.push(command);
    const response=(data={})=>JSON.stringify({status:'OK',command,data});
    if(command==='API_REQUEST'){
      // Kotlin payload.getString("body") serializes the JSON array. The HTTP
      // backend receives that same array; never a double-encoded string.
      const body=typeof payload.body==='string'?JSON.parse(payload.body):payload.body;
      let status=404,result={};
      if(payload.path==='/api/v1/engagement'){
        F.attempts.push({headers:payload.headers,method:payload.method,body});
        if(F.failNext){F.failNext=false;queueMicrotask(()=>{
          window.__vyneuralApiResponse(payload.id,JSON.stringify({error:'fixture-disconnected'}));});
          return JSON.stringify({status:'ACCEPTED',command,data:{id:payload.id}});
        }
        if(!F.online) throw Error('Unexpected transport while offline');
        status=200;result={accepted:body.length};
        for(const event of body){
          if(!F.accepted.some(x=>x.event.event_id===event.event_id)){
            F.accepted.push({headers:payload.headers,event});
          }
        }
      } else if(payload.path.startsWith('/api/v1/auth/login')){
        status=200;result={access_token:window.__fixtureToken,refresh_token:'synthetic-refresh'};
      } else if(payload.path==='/api/v1/auth/me'){
        status=200;result={id:window.__fixtureAccount,email:'test@example.invalid',display_name:'Fixture',email_verified:true,is_premium:false};
      } else if(/\/(favorites|frequencies|alarms)(\?|$)/.test(payload.path)){
        status=200;result=[];
      }
      queueMicrotask(()=>window.__vyneuralApiResponse(payload.id,JSON.stringify({status,body:JSON.stringify(result)})));
      return JSON.stringify({status:'ACCEPTED',command,data:{id:payload.id}});
    }
    if(command==='GET_AUDIO_STATE')return response({provider:'native',renderedSeconds:F.clock,serviceRunning:F.running,playbackState:F.playback,audioActive:F.playback==='playing'});
    if(command==='START_BACKGROUND_AUDIO'||command==='RESUME_BACKGROUND_AUDIO'){F.running=true;F.playback='playing';}
    if(command==='PAUSE_BACKGROUND_AUDIO'){F.playback='paused';}
    if(command==='STOP_BACKGROUND_AUDIO'){F.playback='stopped';F.running=false;}
    return response();
  }
};
"""
def accepted(page):return page.evaluate("window.__androidFixture.accepted")
def attempts(page):return page.evaluate("window.__androidFixture.attempts")
def playing(page):return page.evaluate("window.__vyneural.state().playing")
def queue(page):return page.evaluate("JSON.parse(localStorage.getItem('vy-measure-v3:'+localStorage.getItem('vy-measure-device')+':queue')||'[]')")
def resume(page):page.evaluate("window.dispatchEvent(new CustomEvent('vyneural:resumed'))")
def audio(page):return [r['event'] for r in accepted(page) if r['event']['kind'] in AUDIO]
def total(page):return sum(e['seconds'] for e in audio(page))
def wait_total(page,n):
    page.wait_for_function("n=>window.__androidFixture.accepted.filter(r=>['started','heartbeat','paused','resumed','completed','stopped'].includes(r.event.kind)).reduce((s,r)=>s+r.event.seconds,0)===n",arg=n,timeout=3500)
def check_headers(rows,token=None):
    for row in rows:
        event=row['event'];headers=row['headers']
        assert event['platform']=='android'
        assert UUID.fullmatch(headers['X-Vy-Device']) and UUID.fullmatch(event['event_id']) and UUID.fullmatch(event['session'])
        assert headers.get('Authorization')==('Bearer '+token if token else None)
        assert set(event)=={'event_id','session','at','kind','source','platform','plan','seconds'}
def fresh(browser, random_mode='modern'):
    ctx=browser.new_context(locale="es-CL",viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    # External network forbidden: only local assets are requested by Chromium.
    ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith('file:') else route.abort())
    init=INIT+'\nwindow.__fixtureToken='+json.dumps(TOKEN)+';window.__fixtureAccount='+json.dumps(ACCOUNT)+';'
    if random_mode in ('fallback','no-crypto'):
        init+="\nObject.defineProperty(crypto,'randomUUID',{value:undefined,configurable:true});"
    if random_mode=='no-crypto':
        init+="\nObject.defineProperty(crypto,'getRandomValues',{value:undefined,configurable:true});"
    ctx.add_init_script(init)
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL,wait_until='domcontentloaded')
    page.wait_for_function("Boolean(window.__vyneural?.state)",timeout=10000)
    assert page.evaluate("location.protocol==='file:' && isSecureContext")
    if random_mode=='modern':assert page.evaluate("typeof crypto.randomUUID==='function'")
    page.locator('#vyn-consent-accept').wait_for(state='visible')
    assert not attempts(page)
    assert page.evaluate("localStorage.getItem('vyneural-cookie-consent-v5')") is None
    return ctx,page,errors

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,
        args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    # Actual consent + player; no timing inference from wall time.
    ctx,page,errors=fresh(browser)
    page.locator('#vyn-consent-accept').click()
    page.wait_for_function("window.__androidFixture.accepted.some(x=>x.event.kind==='activity_ping')")
    page.locator('#play-btn').click()
    assert playing(page)
    page.evaluate("window.__androidFixture.clock=106")
    # No DOM visibility event: Android native onResume must sample promptly.
    resume(page);wait_total(page,6)
    page.evaluate("""()=>{const f=window.__androidFixture;f.clock=110;f.visible=false;
      document.dispatchEvent(new Event('visibilitychange'));}""")
    wait_total(page,10)
    activity_before=len([r for r in accepted(page) if r['event']['kind']=='activity_ping'])
    page.evaluate("localStorage.removeItem('vy-measure-activity-v3');window.__androidFixture.clock=119")
    resume(page);wait_total(page,19)
    # Even an explicit native callback while DOM reports hidden records the
    # rendered audio, not a false visit/activity.
    assert len([r for r in accepted(page) if r['event']['kind']=='activity_ping'])==activity_before
    page.evaluate("""()=>{const f=window.__androidFixture;f.clock=122;f.playback='paused';
      window.dispatchEvent(new CustomEvent('vyneural:audioplayback',{detail:{state:'paused'}}));}""")
    wait_total(page,22);assert not playing(page)
    # Pause tail/fade may advance native counter but must not count toward
    # active UI listening when no playback is active.
    page.evaluate("window.__androidFixture.clock=124")
    resume(page);assert total(page)==22
    page.evaluate("""()=>{const f=window.__androidFixture;f.visible=true;f.playback='playing';
      window.dispatchEvent(new CustomEvent('vyneural:audioplayback',{detail:{state:'playing'}}));}""")
    assert playing(page)
    page.evaluate("""()=>{const f=window.__androidFixture;f.clock=129;f.playback='stopped';f.running=false;
      window.dispatchEvent(new CustomEvent('vyneural:audioplayback',{detail:{state:'stopped'}}));}""")
    wait_total(page,27);assert not playing(page)
    assert len({e['session'] for e in audio(page)})==1
    check_headers(accepted(page))
    assert all(r['method']=='POST' for r in attempts(page))
    print('[PASS] file:// secure context; 27 s exact native counter delta, pause excluded, hidden activity not fabricated, lock-screen stop final sample',flush=True)

    # Offline queue is persisted, an ACK alone isn't a delivery, and a retry
    # after native resume reuses the original event id.
    page.locator('#play-btn').click()
    page.evaluate("window.__androidFixture.online=false;window.__androidFixture.clock=134")
    before=len(attempts(page));resume(page)
    assert len(attempts(page))==before
    pending=queue(page);assert any(x['event']['kind']=='heartbeat' and x['event']['seconds']==5 for x in pending)
    pending_ids={x['event']['event_id'] for x in pending}
    page.evaluate("window.__androidFixture.online=true;window.__androidFixture.failNext=true")
    resume(page);page.wait_for_function("window.__androidFixture.failNext===false")
    page.wait_for_function("JSON.parse(localStorage.getItem('vy-measure-diagnostics-v3')).lastStatus===0")
    assert pending_ids.issubset({x['event']['event_id'] for x in queue(page)})
    resume(page);page.wait_for_function("JSON.parse(localStorage.getItem('vy-measure-v3:'+localStorage.getItem('vy-measure-device')+':queue')||'[]').length===0")
    retries=attempts(page)[before:]
    assert len(retries)>=2
    assert pending_ids.issubset({e['event_id'] for e in retries[0]['body']})
    assert pending_ids.issubset({e['event_id'] for e in retries[1]['body']})
    assert sum(r['event']['event_id'] in pending_ids for r in accepted(page))==len(pending_ids)
    print('[PASS] offline queue, native error callback after ACCEPTED, native resume retried same UUIDs once',flush=True)

    # An actual login using the app account modal. Queue guest audio offline,
    # then let login work: all guest IDs remain anonymous after the new session.
    page.evaluate("window.__androidFixture.online=false;window.__androidFixture.clock=136")
    resume(page);guest_ids={x['event']['event_id'] for x in queue(page)}
    assert guest_ids
    page.evaluate("window.__androidFixture.online=true")
    hero=page.locator('[data-account-invite="hero"]')
    hero.get_by_role('button',name='Crear cuenta gratis').click()
    page.locator('.auth-tab[data-mode="login"]').click()
    page.locator('#auth-email').fill('test@example.invalid')
    page.locator('#auth-password').fill('TestPassword123')
    page.locator('#auth-submit').click()
    page.locator('#auth-modal').wait_for(state='hidden')
    page.wait_for_function("localStorage.getItem('vyneural_access_token')===window.__fixtureToken")
    page.wait_for_function("window.__androidFixture.accepted.some(x=>x.event.kind==='login_succeeded')")
    page.evaluate("window.__androidFixture.clock=139");resume(page)
    # Discard the uncertain interval crossing anonymous/account login; the
    # first event starts a fresh account segment, then positive audio resumes.
    page.wait_for_function("window.__androidFixture.accepted.some(x=>x.event.kind==='started'&&x.headers.Authorization)",timeout=3500)
    page.evaluate("window.__androidFixture.clock=142");resume(page)
    page.wait_for_function("window.__androidFixture.accepted.some(x=>x.event.kind==='heartbeat'&&x.event.seconds>0&&x.headers.Authorization)",timeout=3500)
    rows=accepted(page)
    guest=[r for r in rows if r['event']['event_id'] in guest_ids]
    assert {r['event']['event_id'] for r in guest}==guest_ids
    check_headers(guest);check_headers([r for r in rows if r['headers'].get('Authorization')],TOKEN)
    guest_sessions={r['event']['session'] for r in rows if not r['headers'].get('Authorization') and r['event']['kind'] in AUDIO}
    registered_sessions={r['event']['session'] for r in rows if r['headers'].get('Authorization') and r['event']['kind'] in AUDIO}
    assert guest_sessions and registered_sessions and not guest_sessions.intersection(registered_sessions)
    print('[PASS] actual app login/native API: guest queued IDs remain anonymous; registered audio has Bearer token and independent playback ID',flush=True)
    assert not errors,errors
    ctx.close()

    for mode,choice in [('modern','vyn-consent-no-reminder'),('fallback','vyn-consent-accept'),('no-crypto','vyn-consent-accept')]:
        ctx,page,errors=fresh(browser,mode)
        page.locator('#'+choice).click()
        page.locator('#play-btn').click()
        assert playing(page)
        page.evaluate("window.__androidFixture.clock=107");resume(page)
        if mode=='fallback':
            assert not page.evaluate("typeof crypto.randomUUID==='function'")
            wait_total(page,7);check_headers(accepted(page))
            print('[PASS] older WebView fixture: secure getRandomValues UUID v4 fallback for Android device, session and event',flush=True)
        else:
            page.wait_for_timeout(250)
            assert not attempts(page)
            assert page.evaluate("localStorage.getItem('vy-measure-device')") is None
            print('[PASS] '+('denied consent' if choice=='vyn-consent-no-reminder' else 'no secure UUID source')+': no measurement transport or device id; playback remains active',flush=True)
        page.locator('#play-btn').click();assert not playing(page)
        assert not errors,errors
        ctx.close()
    browser.close()
