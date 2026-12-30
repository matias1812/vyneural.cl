"""Real UI smoke test for premium catalog; all API requests are fixtures."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
import base64
import json
import os
import uuid

root = Path(__file__).resolve().parents[1] / "dist"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
account = str(uuid.uuid4())
token = "fixture." + base64.urlsafe_b64encode(json.dumps({"sub": account}).encode()).decode().rstrip("=") + ".fixture"
presets = [("especial-111", 111, 4), ("especial-174", 174, 3), ("especial-285", 285, 10), ("especial-432", 432, 2)]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),
        headless=True, args=["--no-sandbox", "--mute-audio", "--allow-file-access-from-files", "--disable-dev-shm-usage",
            "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"])

    def open_page(kind, path="", native=False, native_initial=None):
        ctx = browser.new_context(locale="es-CL",viewport={"width": 1280,"height": 900}, service_workers="block",
            reduced_motion="reduce")
        saved = []
        errors = []
        def route_request(route):
            req = route.request
            parsed = urlparse(req.url)
            if parsed.path == "/api/v1/payments/status":
                route.fulfill(status=200, json={"is_premium": kind == "premium"})
            elif parsed.path == "/api/v1/auth/me":
                route.fulfill(status=200, json={"id": account, "email": "fixture@example.invalid",
                    "display_name": "Fixture", "email_verified": True})
            elif parsed.path == "/api/v1/payments/plans":
                route.fulfill(status=200, json={"plans": {"monthly": {"amount": 9990}}})
            elif parsed.path == "/api/v1/frequencies":
                if req.method == "POST":
                    body = req.post_data_json
                    saved.append(body)
                    route.fulfill(status=201, json={"id": str(uuid.uuid4()), **body})
                else:
                    route.fulfill(status=200, json=[])
            elif parsed.path.endswith(("/favorites", "/alarms", "/itineraries")):
                route.fulfill(status=200, json=[])
            elif parsed.path == "/health":
                route.fulfill(status=200, json={"status": "ok"})
            elif "/api/" in parsed.path:
                route.fulfill(status=404, json={})
            elif req.url.startswith(url) or req.url.startswith("file:"):
                route.continue_()
            else:
                route.abort()
        ctx.route("**/*", route_request)
        init = """
          localStorage.setItem('ob-quickstart-v1', 'true');
          localStorage.setItem('vyneural-welcome-premium-v1', '1');
          localStorage.setItem('vyneural-cookie-no-reminder-v3', '1');
          for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v, 'rejected');
          sessionStorage.setItem('vyneural-cookie-prompt-visit-v5', '1');
        """
        if kind != "guest":
            init += f"localStorage.setItem('vyneural_access_token',{json.dumps(token)});"
        init += """window.__testOsc=[]; const orig=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const x=orig.call(this);window.__testOsc.push(x);return x;};window.__testCompressors=[];const mk=AudioContext.prototype.createDynamicsCompressor;AudioContext.prototype.createDynamicsCompressor=function(){const x=mk.call(this);window.__testCompressors.push(x);return x;};"""
        if native:
            init += """window.__nativeCommands=[];let state=INITIAL_STATE;window.__nativeFixtureState=()=>state;
            window.AndroidBridgeNative={getVersion:()=> 'test',getPlatformInfo:()=>JSON.stringify({platform:'android'}),getNativeAuth:()=>JSON.stringify(NATIVE_AUTH),postMessage:raw=>{
              const m=JSON.parse(raw),a=m.payload||{};window.__nativeCommands.push(m);
              if(m.command==='API_REQUEST'){
                const data=a.path.includes('/payments/status')?{is_premium:PREMIUM}:a.path.includes('/auth/me')?{id:'fixture',email:'fixture@example.invalid',display_name:'Fixture',email_verified:true}:[];
                queueMicrotask(()=>window.__vyneuralApiResponse(a.id,JSON.stringify({status:a.path.includes('/payments/status')&&OFFLINE?503:200,body:JSON.stringify(data)})));return JSON.stringify({status:'ACCEPTED'});
              }
              if(m.command==='GET_AUDIO_STATE')return JSON.stringify({status:'OK',data:state});
              if(m.command==='START_BACKGROUND_AUDIO'){state={...state,...a,volume:a.level,serviceRunning:true,playbackState:'playing'};}
              if(m.command==='RETUNE_BACKGROUND_AUDIO')state={...state,...a};
              if(m.command==='SET_AUDIO_LEVEL')state.volume=a.level;
              if(m.command==='PAUSE_BACKGROUND_AUDIO')state.playbackState='paused';
              if(m.command==='RESUME_BACKGROUND_AUDIO')state.playbackState='playing';
              if(m.command==='STOP_BACKGROUND_AUDIO'){state.serviceRunning=false;state.playbackState='stopped';}
              return JSON.stringify({status:'OK',data:{}});
            }};""".replace('NATIVE_AUTH',json.dumps({"access_token":token,"refresh_token":"fixture"} if kind!="guest" else {})).replace('PREMIUM',json.dumps(kind=="premium")).replace('OFFLINE',json.dumps(kind=="offline")).replace('INITIAL_STATE',json.dumps(native_initial or {"serviceRunning":False,"playbackState":"stopped","base":210,"beat":6,"volume":0.6}))
        ctx.add_init_script(init)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto((root / "index.html").as_uri() + path if native else url + path, wait_until="domcontentloaded")
        page.wait_for_function("Boolean(window.__vyneural && window.__vyneuralAuth)")
        page.locator("#play-btn").wait_for()
        return ctx, page, saved, errors

    def check_config(page, base, beat):
        page.wait_for_function(
            "([base,beat])=>{const s=window.__vyneural.state();return s.base===base&&s.beat===beat;}",
            arg=[base,beat])
        assert f"Izquierda: {base} Hz" in page.locator("#status-freqs").inner_text()

    def show_specials(page):
        page.locator('[data-goal="especiales"].band-chip').click()
        for id_,base,beat in presets:
            card = page.locator(f'.state-group[data-goal="especiales"] .card[data-id="{id_}"]')
            assert card.is_visible(), id_
            assert card.locator(".card-icon svg").count() == 1
            assert card.locator(".card-freqs").inner_text() == f"{base} Hz · {base+beat} Hz"

    # Existing Premium selection gate: no playing and no change for guest/free.
    for kind in ('guest','free'):
        ctx,page,_,errors=open_page(kind)
        page.locator('[data-goal="especiales"].band-chip').click()
        page.locator('.card[data-id="especial-3737"]').click()
        page.locator('#auth-modal' if kind=='guest' else '#premium-required-modal').wait_for(state='visible')
        assert page.evaluate("window.__vyneural.state().base!==3737&&!window.__vyneural.state().playing")
        assert not errors,errors
        ctx.close()
        ctx,page,_,errors=open_page(kind,'?state=especial-3737')
        page.wait_for_function('window.__vyneural.state().state!=="especial-3737"')
        assert not page.evaluate('window.__vyneural.state().playing')
        assert not errors,errors
        ctx.close()
    print('Guest/free card and shared catalog link gated, no autoplay',flush=True)
    ctx,page,_,errors=open_page('premium','?freq=3737&beat=4')
    page.wait_for_function("window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4")
    page.locator('#play-btn').click()
    assert not page.evaluate('window.__vyneural.state().playing')
    assert 'Especiales Premium' in page.locator('#toast').inner_text()
    assert not errors,errors
    ctx.close()
    print('Raw exact 3737/4 custom URL does not bypass the fixed preset selection',flush=True)
    ctx,page,_,errors=open_page('premium')
    page.locator('[data-goal="especiales"].band-chip').click()
    page.locator('.card[data-id="especial-432"]').click()
    check_config(page,432,2)
    page.locator('#play-btn').click()
    page.wait_for_function('window.__vyneural.state().playing')
    page.locator('.card[data-id="especial-3737"]').click()
    page.wait_for_function('window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4')
    assert 'Diferencia estéreo: 4 Hz' in page.locator('#status-freqs').inner_text()
    # Guardar y Jam ahora SÍ soportan el tono fijo (gate Premium reforzado en
    # el flujo de guardado; Jam solo puede crearse si capture() ya ve
    # fixedToneAuthorized=true, ver T3/T4). Alarma sigue fuera de alcance.
    assert not page.locator('#session-save-btn').is_disabled()
    assert not page.locator('#session-jam-btn').is_disabled()
    assert page.locator('#alarm-btn').is_disabled()
    assert page.locator('#carrier-options [data-carrier="solfeggio"]').is_disabled()
    page.wait_for_function("window.__audioProbe().stats?.condition==='binaural'&&window.__audioProbe().stats?.oscillatorCount===2")
    page.wait_for_timeout(900)
    report=page.evaluate("({stats:window.__audioProbe().stats,osc:window.__testOsc.slice(-2).map(o=>o.frequency.value),wave:window.__testOsc.slice(-2).map(o=>o.type)})")
    assert report['osc']==[3737,3741] and report['wave']==['sine','sine'],report
    assert 0<=report['stats']['rms']<=.06,report
    page.locator('#volume').evaluate("el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}))}")
    page.wait_for_timeout(900)
    # Measure float PCM from the final limiter, not merely the source gain or
    # pre-limiter UI analyser. The split analyzers have no destination output.
    measure="""async()=>{
      const ctx=window.__audioProbe().ctx,limiter=window.__testCompressors.at(-1);
      const splitter=ctx.createChannelSplitter(2),l=ctx.createAnalyser(),r=ctx.createAnalyser();
      l.fftSize=r.fftSize=32768; limiter.connect(splitter);splitter.connect(l,0);splitter.connect(r,1);
      await new Promise(resolve=>setTimeout(resolve,850));
      const a=new Float32Array(32768),b=new Float32Array(32768);l.getFloatTimeDomainData(a);r.getFloatTimeDomainData(b);
      let peak=0,ls=0,rs=0;
      for(let i=0;i<a.length;i++){peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));ls+=a[i]*a[i];rs+=b[i]*b[i];}
      const energy=(buf,hz)=>{let re=0,im=0,wSum=0;for(let i=0;i<buf.length;i++){const w=0.5-0.5*Math.cos(2*Math.PI*i/(buf.length-1));const angle=2*Math.PI*hz*i/ctx.sampleRate;re+=buf[i]*w*Math.cos(angle);im+=buf[i]*w*Math.sin(angle);wSum+=w;}return 2*Math.hypot(re,im)/wSum;};
      const correlation={left3737:energy(a,3737),left3741:energy(a,3741),right3737:energy(b,3737),right3741:energy(b,3741)};
      limiter.disconnect(splitter);splitter.disconnect();return {peak,rms:Math.sqrt(ls/a.length),rightRms:Math.sqrt(rs/b.length),...correlation};
    }"""
    pcm=page.evaluate(measure);print('Max actual final limiter PCM:',pcm,flush=True)
    assert .001<pcm['peak']<=.06 and .001<pcm['rms']<=.043 and .001<pcm['rightRms']<=.043,pcm
    assert pcm['left3737']>0.02 and pcm['right3741']>0.02 and pcm['left3741']<pcm['left3737']*.08 and pcm['right3737']<pcm['right3741']*.08,pcm
    page.locator('#volume').evaluate("el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))}")
    page.wait_for_timeout(900)
    muted=page.evaluate(measure);print('Muted final limiter PCM:',muted,flush=True)
    assert muted['peak']<.001 and muted['rms']<.001 and muted['rightRms']<.001,muted
    page.locator('#play-btn').click()
    page.wait_for_function('!window.__vyneural.state().playing')
    page.locator('#session-share-btn').click()
    share=page.locator('dialog[aria-label="Compartir sesión"]');share.wait_for(state='visible')
    message=parse_qs(urlparse(share.locator('.session-dialog-whatsapp').get_attribute('href')).query)['text'][0]
    qs=parse_qs(urlparse(message.split('https://www.vyneural.cl/')[-1]).query)
    assert qs=={'state':['especial-3737']},qs
    share.locator('[data-close]').click()
    page.locator('.card[data-id="especial-432"]').click();check_config(page,432,2)
    assert not page.locator('#session-save-btn').is_disabled() and not page.locator('#session-jam-btn').is_disabled()
    assert page.evaluate('window.__vyneural.state().volume')==0  # user mute persists on leaving
    assert not errors,errors
    print('Web actual two stereo oscillators 3737/3741 Hz sine, low RMS, silence, pause, safe preset share and returning ordinary controls',report,flush=True)
    ctx.close()
    ctx,page,_,errors=open_page('premium',native=True)
    page.locator('[data-goal="especiales"].band-chip').click();page.locator('.card[data-id="especial-432"]').click();check_config(page,432,2)
    page.locator('#play-btn').click();page.wait_for_function('window.__vyneural.state().playing')
    page.locator('.card[data-id="especial-3737"]').click()
    page.wait_for_function("window.__nativeCommands.some(m=>m.command==='RETUNE_BACKGROUND_AUDIO'&&m.payload.base===3737&&m.payload.beat===4&&m.payload.wave==='sine')")
    assert page.evaluate("window.__nativeCommands.filter(m=>m.command==='START_BACKGROUND_AUDIO').length") == 1
    assert page.evaluate('window.__vyneural.state().base===3737&&window.__vyneural.state().beat===4')
    page.locator('#play-btn').click();page.wait_for_function('!window.__vyneural.state().playing')
    page.locator('#play-btn').click();page.wait_for_function('window.__vyneural.state().playing')
    assert page.evaluate("window.__nativeCommands.filter(m=>m.command==='START_BACKGROUND_AUDIO').length") == 1
    page.locator('.card[data-id="especial-432"]').click();check_config(page,432,2)
    page.wait_for_function("window.__nativeCommands.some(m=>m.command==='RETUNE_BACKGROUND_AUDIO'&&m.payload.base===432&&m.payload.beat===2)")
    assert page.evaluate('window.__vyneural.state().volume')==.6  # unchanged user volume restored
    assert not errors,errors
    print('Native raw file bridge: exact 3737/4/sine retune, pause/resume no duplicated start, ordinary preset restored',flush=True)
    ctx.close()
    # Real re-entry path from a native service snapshot, not a JS select hack.
    for kind in ('guest','free','offline','premium'):
        for playback in ('playing','paused'):
            ctx,page,_,errors=open_page(kind,native=True,native_initial={
                "serviceRunning":True,"playbackState":playback,"base":3737,"beat":4,"wave":"sine","volume":0.2})
            if kind=='premium':
                page.wait_for_function("window.__vyneural.state().base===3737")
                assert page.evaluate("window.__vyneural.state().playing") == (playback=='playing')
                assert page.evaluate("window.__nativeFixtureState().serviceRunning")
                assert page.evaluate("window.__vyneural.state().volume")==.2
                # Public expiry handler clears the actual token and emits logout.
                page.evaluate("window.__vyneuralAuth.expireSession()")
            page.wait_for_function("!window.__nativeFixtureState().serviceRunning&&window.__vyneural.state().base!==3737&&!window.__vyneural.state().playing")
            assert page.evaluate("window.__nativeCommands.some(m=>m.command==='STOP_BACKGROUND_AUDIO')")
            assert page.evaluate("!window.__nativeCommands.some(m=>['START_BACKGROUND_AUDIO','RESUME_BACKGROUND_AUDIO'].includes(m.command))")
            assert not errors,errors
            ctx.close()
    print('Native active/paused 3737 restore: guest/free/unverified network failure stopped, Premium same-account restored; expiry stops both active and paused',flush=True)
    for kind in ('guest','premium'):
        for playback in ('playing','paused'):
            ctx,page,_,errors=open_page(kind,native=True,native_initial={"serviceRunning":True,"playbackState":playback,"base":3737,"beat":0,"wave":"sine","volume":.2})
            page.wait_for_function("!window.__nativeFixtureState().serviceRunning&&window.__vyneural.state().base!==3737&&!window.__vyneural.state().playing")
            assert page.evaluate("window.__nativeCommands.some(m=>m.command==='STOP_BACKGROUND_AUDIO')")
            assert page.evaluate("!window.__nativeCommands.some(m=>['START_BACKGROUND_AUDIO','RESUME_BACKGROUND_AUDIO'].includes(m.command))")
            assert not errors,errors
            ctx.close()
    print('Obsolete v110 3737/0 native sessions stopped, never silently relabeled/resumed',flush=True)
    browser.close()
