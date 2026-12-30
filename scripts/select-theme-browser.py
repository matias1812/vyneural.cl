"""Visual + interaction gate for genuine single-select controls, no network."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlparse
import json, os, base64, time, sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'dist'
artifacts=Path(os.environ.get('SELECT_ARTIFACT_DIR',str(root.parent/'select-ui-screenshots')))
artifacts.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
token='e30.'+base64.urlsafe_b64encode(json.dumps({'sub':'fixture','exp':4102444800}).encode()).decode().rstrip('=')+'.signature'
profile={'id':'fixture','email':'fixture@example.invalid','display_name':'Fixture','email_verified':True,'created_at':'2026-01-01T00:00:00Z','is_admin':True,'jam_handle':'Fixture#0000'}
snap={'v':1,'state':'meditacion','name':'Meditación','base':210,'beat':6,'wave':'sine','condition':'binaural','duration':900,'volume':.6,'ambient':['lluvia'],'ambientVolume':.7,'layerVolumes':{},'breathing':'steady-4'}
friends={'accepted':[{'id':'friend-1','handle':'Amiga Demo#0001'},{'id':'friend-2','handle':'Otro nombre largo de ejemplo#1234'}],'incoming':[],'outgoing':[],'blocked':[]}
def fixture(path,method):
    if path.endswith('/auth/me'):return profile
    if path.endswith('/payments/plans'):return {'plans':{'monthly':{'amount':4990,'days':30},'annual':{'amount':29990,'days':365},'lifetime':{'amount':59990,'days':None}}}
    if path.endswith('/payments/status'):return {'is_premium':True,'premium_lifetime':False,'has_pending_coupon':False}
    if path.endswith('/oneclick/status'):return {'active':False}
    if path.endswith('/friends'):return friends
    if path.endswith('/jams'):return {'handle':profile['jam_handle'],'hosted':'jam-1','invitations':[],'can_invite':True}
    if path.endswith('/jams/jam-1'):
        now=int(time.time()*1000)
        return {'snapshot':snap,'server_time_ms':now,'start_at_ms':None,'pause_at_ms':None,'expires_at_ms':now+3600000,'elapsed_at_start':0,'config_revision':1,'is_host':True,'can_configure':True,'can_invite':True,'capacity':4,'joined_count':1,'reserved':1,'guests':[],'host_handle':profile['jam_handle'],'pending_config':None}
    return []

def context(browser,width,height,native=False,signed=False,path='index.html'):
    ctx=browser.new_context(viewport={'width':width,'height':height},locale='es-CL',service_workers='block',reduced_motion='reduce',is_mobile=width<500,has_touch=width<500)
    errors=[];writes=[]
    def route(r):
        req=r.request; p=urlparse(req.url).path
        if '/api/' in p:
            if req.method!='GET': writes.append((req.method,p))
            r.fulfill(status=200,json=fixture(p,req.method))
        elif req.url.startswith(url) or req.url.startswith('file:'):r.continue_()
        else:r.abort()
    ctx.route('**/*',route)
    js="""localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');
    sessionStorage.setItem('vyneural-cookie-prompt-visit-v4','1');
    for(const v of [2,3,4])localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
    localStorage.setItem('vyneural-cookie-no-reminder-v3','1');"""
    if signed:js+="localStorage.setItem('vyneural_access_token',"+json.dumps(token)+");"
    if native:js+="""window.AndroidBridgeNative={getVersion:()=> 'test',getPlatformInfo:()=>JSON.stringify({platform:'android'}),postMessage:raw=>{
      const msg=JSON.parse(raw);
      if(msg.command==='API_REQUEST'){const a=msg.payload;queueMicrotask(()=>window.__vyneuralApiResponse(a.id,JSON.stringify({status:200,body:'[]'})));return JSON.stringify({status:'ACCEPTED'});}
      return JSON.stringify({status:'OK',data:{}});}};"""
    ctx.add_init_script(js)
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/path).as_uri() if native else url+'/'+path,wait_until='domcontentloaded')
    page.locator('#admin-content' if path=='admin.html' else '.vy-language-toggle').wait_for()
    page.wait_for_timeout(1600)
    return ctx,page,errors,writes

def inspect(loc):
    loc.scroll_into_view_if_needed()
    data=loc.evaluate("""el=>{let s=getComputedStyle(el),r=el.getBoundingClientRect();return {
      tag:el.tagName,appearance:s.appearance,color:s.color,bg:s.backgroundColor,border:s.borderTopColor,
      height:r.height,width:r.width,disabled:el.matches(':disabled'),font:s.fontFamily,options:el.options.length}}""")
    assert data['tag']=='SELECT' and data['height']>=44, data
    assert data['bg']=='rgb(24, 27, 49)' or data['bg']=='rgb(32, 35, 60)' or data['disabled'],data
    assert data['appearance'] in ('base-select','none'),data
    return data

def open_pick(page,loc,option_value,name):
    data=inspect(loc)
    assert data['options']>1,data
    if data['appearance']=='base-select':
        loc.click()
        page.wait_for_function("el=>el.matches(':open')",arg=loc.element_handle())
        assert loc.evaluate("el=>getComputedStyle(el,'::picker(select)').backgroundColor")=='rgb(21, 24, 45)'
        page.screenshot(path=str(artifacts/(name+'.png')))
        option=loc.locator('option[value='+json.dumps(option_value)+']')
        option.click()
        assert not loc.evaluate("el=>el.matches(':open')")
    else:
        # OS-owned list cannot be screenshot by headless Chromium; value and
        # keyboard path remain a standard native select.
        loc.select_option(option_value)
    assert loc.input_value()==option_value,(name,loc.input_value())
    if data['appearance']=='base-select':
        # Keyboard operation and Escape leave the selected value intact.
        loc.focus()
        page.keyboard.press('Space')
        page.wait_for_function("el=>el.matches(':open')",arg=loc.element_handle())
        page.keyboard.press('Escape')
        page.wait_for_function("el=>!el.matches(':open')",arg=loc.element_handle())
        assert loc.input_value()==option_value


def header_geometry(page):
    geometry=page.locator('.jam-dialog').evaluate("""d=>{
      const r=d.getBoundingClientRect(),h=d.querySelector('.session-dialog-head'),body=d.querySelector('.jam-dialog-body'),
      hr=h.getBoundingClientRect(),c=h.querySelector('[data-close]'),cr=c.getBoundingClientRect();
      const top=r.top+d.clientTop,left=r.left+d.clientLeft,right=left+d.clientWidth;
      const owns=(x,y)=>h.contains(document.elementFromPoint(x,y));
      return {top,left,right,headerTop:hr.top,headerLeft:hr.left,headerRight:hr.right,
        height:hr.height,scroll:d.scrollTop,background:getComputedStyle(h).backgroundColor,
        hitTop:[owns(left+18,top+3),owns((left+right)/2,top+3),owns(right-18,top+3)],
        closeHit:c.contains(document.elementFromPoint(cr.x+cr.width/2,cr.y+cr.height/2)),
        closeHeight:cr.height,contentWidth:d.scrollWidth,clientWidth:d.clientWidth,
        bodyPadding:parseFloat(getComputedStyle(body).paddingInlineStart),
        bodyWrapped:d.children.length===2&&body.contains(d.querySelector('[data-config-summary]'))};
    }""")
    assert abs(geometry['headerTop']-geometry['top'])<=2, geometry
    assert abs(geometry['headerLeft']-geometry['left'])<=2, geometry
    assert abs(geometry['headerRight']-geometry['right'])<=2, geometry
    assert all(geometry['hitTop']) and geometry['closeHit'],geometry
    assert geometry['background']=='rgb(20, 24, 41)',geometry
    assert geometry['closeHeight']>=44 and geometry['contentWidth']<=geometry['clientWidth']+1,geometry
    assert geometry['bodyWrapped'] and geometry['bodyPadding']>=12,geometry
    return geometry

def check_jam_dialogs(browser):
    for width,height in [(320,720),(390,844),(1440,900)]:
        ctx,page,errors,writes=context(browser,width,height,signed=True)
        page.locator('#session-jam-btn').click()
        page.locator('.jam-dialog[open] [data-create]').click()
        page.locator('.jam-dialog [data-config-summary]').wait_for()
        page.locator('[data-config-summary]').click()
        dialog=page.locator('.jam-dialog')
        box=dialog.bounding_box()
        # Exercise real scrolling (wheel), not a forced synthetic scrollTop.
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']*.65)
        page.mouse.wheel(0,360)
        page.wait_for_function("d=>d.scrollTop>20",arg=dialog.element_handle())
        geometry=header_geometry(page)
        page.screenshot(path=str(artifacts/f'jam-header-{width}-scrolled.png'))
        print('Jam header',width,geometry,flush=True)
        choices=[('wave','triangle'),('condition','pure-tone'),('breathing','brief-hold')] if width==390 else [('wave','triangle')]
        for key,value in choices:
            locator=page.locator('[data-jam-config] select[name='+key+']')
            open_pick(page,locator,value,f'jam-{key}-{width}-open')
            header_geometry(page)
        friend=page.locator('[data-friend-invite] select')
        friend.wait_for()
        open_pick(page,friend,'friend-2',f'jam-friend-{width}-open')
        header_geometry(page)
        assert not [x for x in writes if 'configuration' in x[1] or 'invite' in x[1]],writes
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert not errors,errors
        dialog.locator('[data-close]').click()
        assert not dialog.is_visible()
        ctx.close()
    print('Jam headers 320/390/1440: full-width opaque sticky header, genuine scroll and select/close hit tests, no write side effects: PASS',flush=True)

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--allow-file-access-from-files','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    if '--jam-only' in sys.argv:
        check_jam_dialogs(b)
        b.close()
        srv.shutdown()
        raise SystemExit(0)
    for width,height in [(1440,900),(390,844),(320,720)]:
        ctx,page,errors,writes=context(b,width,height)
        lang=page.locator('.vy-language-toggle')
        data=inspect(lang)
        print(width,'language',data,flush=True)
        open_pick(page,lang,'fr',f'language-{width}-open')
        assert page.locator('html').get_attribute('lang')=='fr'
        lang.select_option('es')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.locator('#settings-toggle').click()
        if not page.locator('#breathing-toggle').is_checked():page.locator('#breathing-toggle').check()
        breath=page.locator('#breathing-protocol')
        open_pick(page,breath,'quiet-pause' if breath.locator('option[value="quiet-pause"]').count() else 'brief-hold',f'breathing-{width}-open')
        assert page.locator('#breathing-title').inner_text()=='Pausa tranquila'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert not errors,errors
        assert not [x for x in writes if 'engagement' in x[1]],writes
        ctx.close()
    print('Language, 320–1440 width, real breathing change and no horizontal overflow: PASS',flush=True)
    ctx,page,errors,writes=context(b,390,844,native=True)
    lang=page.locator('.vy-language-toggle')
    open_pick(page,lang,'pt','android-language-open')
    assert page.locator('.app-bottom-tab[data-app-tab=home]').get_attribute('aria-label')=='Início'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    ctx.close()
    print('Native file:// WebView simulation: language and bottom navigation passed',flush=True)
    check_jam_dialogs(b)
    ctx,page,errors,writes=context(b,390,844,signed=True,path='rutina.html')
    page.locator('#itinerary-open-btn').click()
    itinerary=page.locator('#itinerary-day')
    option=itinerary.locator('option').nth(1).get_attribute('value')
    open_pick(page,itinerary,option,'routine-itinerary-open')
    assert page.locator('#itinerary-modal').is_visible(), 'First Escape must dismiss only the picker'
    assert not [x for x in writes if 'itinerar' in x[1]],writes
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.keyboard.press('Escape')
    assert not page.locator('#itinerary-modal').is_visible(), 'Second Escape must close the modal'
    ctx.close()
    print('Routine itinerary select: checked value, keyboard escape and no submission',flush=True)
    ctx,page,errors,writes=context(b,1280,900,signed=True,path='admin.html')
    window=page.locator('#admin-analytics-days')
    window.wait_for()
    open_pick(page,window,'7','admin-window-open')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    ctx.close()
    print('Admin reporting window select: verified value with synthetic API',flush=True)
    b.close()
srv.shutdown()
