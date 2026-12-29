"""B5.5 viewport + rotation tests on built Vite app, all network isolated.

Actual Chromium web audio and controls; native Android bridge simulated.
No external API, analytics, payments or real account data.
"""
import os, json
from pathlib import Path
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'dist'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
http = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root)))
Thread(target=http.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{http.server_port}'
shots = Path(os.environ['RESPONSIVE_SCREENSHOT_DIR']) if os.environ.get('RESPONSIVE_SCREENSHOT_DIR') else None
if shots: shots.mkdir(parents=True, exist_ok=True)

INIT = """
for (const v of [2,3,4]) localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
sessionStorage.setItem('vyneural-cookie-prompt-visit-v4','1');
localStorage.setItem('ob-quickstart-v1','true');
localStorage.setItem('vyneural-welcome-premium-v1','1');
localStorage.setItem('vyneural-ui-language-v1','es');
window.__testOrientationLocks=[];
try {
  screen.orientation.lock=mode=>{window.__testOrientationLocks.push(mode);return Promise.resolve()};
  screen.orientation.unlock=()=>{window.__testOrientationLocks.push('unlock')};
}catch{}
"""
FALLBACK = """
Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined,configurable:true});
Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined,configurable:true});
"""
NATIVE = """
window.__testCommands=[];
window.__fixtureRunning=false;
window.__fixturePlayback='stopped';
window.__fixtureAudioEpoch=null;
window.AndroidBridgeNative={
 getVersion:()=> 'fixture',
 getPlatformInfo:()=>JSON.stringify({platform:'android',version:'fixture',sdkVersion:36}),
 postMessage(raw){
  const {command,payload}=JSON.parse(raw);
  window.__testCommands.push({command,payload});
  if(command==='API_REQUEST'){
      queueMicrotask(()=>window.__vyneuralApiResponse(payload.id,JSON.stringify({status:404, body:'{}'})));
      return JSON.stringify({status:'ACCEPTED'});
  }
  if(command==='GET_AUDIO_STATE')return JSON.stringify({status:'OK',command,data:{serviceRunning:window.__fixtureRunning,playbackState:window.__fixturePlayback,renderedSeconds:window.__fixtureAudioEpoch?(performance.now()-window.__fixtureAudioEpoch)/1000:0,base:210,beat:6}});
  if(command==='START_BACKGROUND_AUDIO'||command==='RESUME_BACKGROUND_AUDIO'){
      window.__fixtureRunning=true;window.__fixturePlayback='playing';window.__fixtureAudioEpoch??=performance.now();
  }
  if(command==='PAUSE_BACKGROUND_AUDIO'){window.__fixturePlayback='paused';}
  if(command==='STOP_BACKGROUND_AUDIO'){window.__fixtureRunning=false;window.__fixturePlayback='stopped';}
  return JSON.stringify({status:'OK',command,data:{}});
 }
};
"""
PWA = """
const mm=window.matchMedia.bind(window);
window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}:mm(q);
"""

def fresh(browser, width, height, kind='web', fallback=True, reduced=False, desktop=False):
    ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=not desktop,has_touch=not desktop,
        service_workers='block',device_scale_factor=1,reduced_motion='reduce' if reduced else 'no-preference')
    errs=[]; traffic=[]
    def route(r):
        request=r.request
        if '/api/' in urlparse(request.url).path:
            traffic.append(request.url)
            r.fulfill(status=404, json={})
        elif request.url.startswith(url+'/') or request.url.startswith('file:'):
            r.continue_()
        else: r.abort()
    ctx.route('**/*',route)
    ctx.add_init_script(INIT+(FALLBACK if fallback else '')+(NATIVE if kind=='native' else PWA if kind=='pwa' else ''))
    page=ctx.new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto((root/'index.html').as_uri() if kind=='native' else url+'/',wait_until='domcontentloaded')
    page.wait_for_function('window.__vyneural && document.querySelector("#breathing-protocol")?.options.length===8')
    page.locator('.vy-language-toggle').wait_for()
    page.locator('#loader').wait_for(state='hidden',timeout=20000)
    return ctx,page,errs,traffic

def screenshot(page,name):
    if shots: page.screenshot(path=str(shots/(name+'.png')))

def box(page,sel):
    b=page.locator(sel).bounding_box()
    assert b and b['width']>0 and b['height']>0, (sel,b)
    return b

def inside(b,outer,epsilon=2):
    return (b['x']>=outer['x']-epsilon and b['y']>=outer['y']-epsilon and
            b['x']+b['width']<=outer['x']+outer['width']+epsilon and b['y']+b['height']<=outer['y']+outer['height']+epsilon)

def overlap(a,b):
    return max(0,min(a['x']+a['width'],b['x']+b['width'])-max(a['x'],b['x'])) * max(0,min(a['y']+a['height'],b['y']+b['height'])-max(a['y'],b['y']))

def assert_visible_control(page,sel,outer, min_target=40):
    b=box(page,sel)
    assert inside(b,outer),(sel,b,outer)
    assert b['width']>=min_target and b['height']>=min_target,(sel,b)
    assert page.locator(sel).evaluate("el => { const r=el.getBoundingClientRect(); const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return top===el||el.contains(top); }"),sel
    return b

def wait_idle(page):
    page.wait_for_timeout(250)

def check_immersive(page,width,height,side=0,top=0,bottom=0):
    wait_idle(page)
    assert page.evaluate("document.body.classList.contains('immersive')&&document.documentElement.classList.contains('vy-immersive')")
    assert page.locator('#fullscreen-btn').get_attribute('aria-pressed')=='true'
    assert page.locator('#rotate-overlay').count()==0
    assert page.evaluate('window.__testOrientationLocks.length===0')
    vp=page.evaluate('({width:innerWidth,height:innerHeight,x:0,y:0})')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not page.locator('.site-nav').is_visible()
    if page.locator('.app-bottom-nav').count(): assert not page.locator('.app-bottom-nav').is_visible()
    area={'x':side,'y':top,'width':width-side*2,'height':height-top-bottom}
    visual=box(page,'.visualizer-wrap')
    details=box(page,'.visual-session-details')
    assert inside(visual,area),(visual,area,vp)
    assert inside(details,area),(details,area,vp)
    assert overlap(visual,details)<2,(visual,details)
    assert visual['height']>=140 and visual['width']>=240,(width,height,visual)
    canvas=box(page,'#visualizer')
    assert inside(canvas,visual) and canvas['height']>=140 and canvas['width']>=240,(canvas,visual)
    assert page.locator('#visualizer').evaluate('e=>Math.abs(e.width/e.clientWidth-e.height/e.clientHeight)<.03')
    controls=['#history-btn','#alarm-btn','#lamp-color-btn','#more-btn','#fullscreen-btn','#play-btn','#share-btn']
    boxes=[(s,assert_visible_control(page,s,visual,44)) for s in controls]
    vol=box(page,'.ov-volume')
    assert inside(vol,visual)
    for i,(name,a) in enumerate(boxes):
        for name2,b in boxes[i+1:]:
            assert overlap(a,b)<1,(width,height,name,name2,a,b)
        assert overlap(a,vol)<1,(width,height,name,a,vol)
    assert page.locator('#breathing-guide').get_attribute('data-enabled')=='true'
    # Pause and share/save may live in the details scroller on short phones;
    # prove they are genuinely reachable and not underneath the canvas.
    for selector in ('#breathing-pause','#session-share-btn','#session-save-btn'):
        loc=page.locator(selector)
        loc.scroll_into_view_if_needed()
        b=box(page,selector)
        assert inside(b,details),(width,height,selector,b,details)
        assert loc.evaluate("el=>{const r=el.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return top===el||el.contains(top)}"), (selector, width,height)
    page.locator('.visual-session-details').evaluate('e=>e.scrollTop=0')
    assert page.locator('#breathing-phase').is_visible()
    screenshot(page,f'immersive-{width}x{height}'+('-safe-area' if side else ''))
    print(f'{width}x{height}: canvas {canvas["width"]:.0f}×{canvas["height"]:.0f}; no overlap; controls reachable',flush=True)

def configure_play(page):
    page.locator('#breathing-configure').click()
    page.locator('#breathing-toggle').check()
    page.locator('#breathing-protocol').select_option('brief-hold')
    page.locator('#timer-options [data-minutes="15"]').click()
    page.locator('#settings-toggle').click()
    page.locator('#play-btn').click()
    page.wait_for_function('window.__vyneural.state().playing && document.querySelector("#breathing-guide").dataset.running==="true"')
    state=page.evaluate('window.__vyneural.state()')
    assert state['timeLeft']>870
    return state

def check_same_session(page,initial, start_wall, t0, prior):
    s=page.evaluate('window.__vyneural.state()')
    assert s['playing'] and s['state']==initial['state'] and s['base']==initial['base'] and s['beat']==initial['beat']
    assert s['timeLeft']<=prior and s['timeLeft']>810,(prior,s)
    assert page.evaluate('window.__sessionLog.startWall')==start_wall
    assert page.evaluate('window.__audioProbe().ctx.currentTime')>=t0
    assert page.locator('#breathing-guide').get_attribute('data-running')=='true'
    return s['timeLeft']

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,
        args=['--no-sandbox','--mute-audio','--allow-file-access-from-files','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    ctx,page,errs,traffic=fresh(b,390,844)
    assert page.locator('#platform-badge').text_content()=='.cl'
    assert not page.locator('.app-bottom-nav').count()
    page.locator('#nav-toggle').click()
    assert page.locator('#nav-toggle').get_attribute('aria-expanded')=='true'
    assert page.locator('#nav-toggle').get_attribute('aria-label')=='Cerrar menú'
    assert page.locator('#site-links a[href="/premium"]').is_visible()
    screenshot(page,'web-nav-mobile')
    page.keyboard.press('Escape')
    assert page.locator('#nav-toggle').get_attribute('aria-expanded')=='false'
    assert page.locator('#nav-toggle').evaluate('el=>document.activeElement===el')
    initial=configure_play(page)
    start_wall=page.evaluate('window.__sessionLog.startWall')
    page.wait_for_function('window.__audioProbe().ctx?.state==="running"')
    t0=page.evaluate('window.__audioProbe().ctx.currentTime')
    page.evaluate('window.__contextBefore=window.__audioProbe().ctx')
    page.locator('#fullscreen-btn').click()
    prior=initial['timeLeft']
    for w,h in [(390,844),(360,640),(844,390),(568,320),(768,1024),(1024,768),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("window.dispatchEvent(new Event('orientationchange'))")
        check_immersive(page,w,h)
        prior=check_same_session(page,initial,start_wall,t0,prior)
    assert page.evaluate('window.__audioProbe().ctx===window.__contextBefore')
    assert page.evaluate('window.__audioProbe().ctx.currentTime')>t0+2
    assert prior<initial['timeLeft']-2
    page.locator('#share-btn').click()
    assert page.locator('dialog[aria-label="Compartir sesión"]').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#fullscreen-btn').get_attribute('aria-pressed')=='true'
    page.keyboard.press('Escape')
    page.wait_for_function("!document.body.classList.contains('immersive')")
    assert page.locator('#fullscreen-btn').get_attribute('aria-pressed')=='false'
    assert page.locator('.site-nav').is_visible()
    check_same_session(page,initial,start_wall,t0,prior)
    assert not errs,errs
    assert not any('/engagement' in q for q in traffic),traffic
    ctx.close()
    print('CSS fallback: actual WebAudio context and session wall-clock preserved through rotation, Esc dismisses dialog first, timer decreases',flush=True)

    # Genuine browser API test (separate from fallback rotation, headless
    # fullscreen viewport may differ from the mobile viewport emulation).
    ctx,page,errs,traffic=fresh(b,1280,800,fallback=False,desktop=True,reduced=True)
    screenshot(page,'desktop-nav')
    initial=configure_play(page); wall=page.evaluate('window.__sessionLog.startWall')
    page.locator('#fullscreen-btn').click()
    page.wait_for_function("document.body.classList.contains('immersive')")
    assert page.locator('#breathing-cursor').evaluate("e=>getComputedStyle(e).display==='none'")
    if page.evaluate('!!document.fullscreenElement'):
        assert page.evaluate('document.fullscreenElement===document.documentElement')
        page.evaluate('document.exitFullscreen()')
        page.wait_for_function("!document.body.classList.contains('immersive')")
    else:
        page.locator('#fullscreen-btn').click()
        page.wait_for_function("!document.body.classList.contains('immersive')")
    assert page.evaluate('window.__sessionLog.startWall')==wall
    assert page.evaluate('window.__vyneural.state().playing')
    assert not errs,errs
    ctx.close()
    print('Desktop fullscreen API/fallback + reduced motion: passed',flush=True)

    ctx,page,errs,traffic=fresh(b,390,844,kind='pwa')
    assert page.locator('#platform-badge').text_content()=='PWA'
    assert not page.locator('.app-bottom-nav').count()
    page.locator('#nav-toggle').click()
    assert page.locator('#site-links a[href="/premium"]').is_visible()
    page.locator('.vy-language-toggle').click()
    assert page.locator('#nav-toggle').get_attribute('aria-label')=='Close menu'
    assert page.locator('#platform-badge').text_content()=='PWA'
    assert not errs,errs
    ctx.close()
    print('PWA labels and web navigation retained; language toggle while open',flush=True)

    ctx,page,errs,traffic=fresh(b,390,844,kind='native')
    page.evaluate("""() => { for(const [k,v] of Object.entries({'--safe-top':'24px','--safe-bottom':'22px','--safe-left':'0px','--safe-right':'0px'})) document.documentElement.style.setProperty(k,v) }""")
    assert page.locator('#platform-badge').text_content()=='APK'
    assert page.locator('.app-bottom-nav a').count()==3
    assert page.locator('.app-bottom-nav a').all_text_contents()==['','','']
    screenshot(page,'apk-nav-portrait')
    page.locator('#nav-toggle').click()
    assert page.locator('.app-menu-action').all_text_contents()==['Permisos','FAQ']
    page.keyboard.press('Escape')
    initial=configure_play(page)
    page.locator('#fullscreen-btn').click()
    assert not page.locator('.app-bottom-nav').is_visible()
    page.set_viewport_size({'width':844,'height':390})
    page.evaluate("""() => { document.documentElement.style.setProperty('--safe-left','24px');document.documentElement.style.setProperty('--safe-right','24px');document.documentElement.style.setProperty('--safe-top','12px');document.documentElement.style.setProperty('--safe-bottom','10px');window.dispatchEvent(new Event('orientationchange')) }""")
    check_immersive(page,844,390,side=24,top=12,bottom=10)
    page.locator('#share-btn').click()
    assert page.evaluate('window.__vyneuralHandleImmersiveBack()') is True
    assert page.locator('#fullscreen-btn').get_attribute('aria-pressed')=='true'
    assert page.evaluate('window.__vyneuralHandleImmersiveBack()') is False
    page.evaluate("window.dispatchEvent(new Event('vyneural:fullscreen-exit'))")
    page.wait_for_function("!document.body.classList.contains('immersive')")
    assert page.locator('.app-bottom-nav').is_visible()
    commands=page.evaluate("window.__testCommands.filter(x=>x.command==='SET_FULLSCREEN'||x.command==='SET_ORIENTATION'||x.command.includes('BACKGROUND_AUDIO'))")
    assert [x['payload']['enabled'] for x in commands if x['command']=='SET_FULLSCREEN']==[True],commands
    assert not any(x['command']=='SET_ORIENTATION' for x in commands),commands
    assert len([x for x in commands if x['command']=='START_BACKGROUND_AUDIO'])==1,commands
    assert not any(x['command'] in ('PAUSE_BACKGROUND_AUDIO','STOP_BACKGROUND_AUDIO') for x in commands),commands
    # Re-enter and leave via on-screen button; one symmetric native command.
    page.locator('#fullscreen-btn').click(); page.locator('#fullscreen-btn').click()
    page.wait_for_function("!document.body.classList.contains('immersive')")
    assert page.evaluate("window.__testCommands.filter(x=>x.command==='SET_FULLSCREEN').map(x=>x.payload.enabled)")==[True,True,False]
    assert page.evaluate('window.__vyneural.state().playing')
    assert not errs,errs
    ctx.close()
    b.close()
    print('Android file bridge fixture: icon-only nav, simulated safe-area rotate, native Back dismisses overlay then exits, exact fullscreen commands and no extra audio commands',flush=True)
