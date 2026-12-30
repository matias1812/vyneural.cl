"""Real compiled web/PWA banner and consent transport. All networking mocked locally."""
import json,os,uuid
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
key='vyneural-cookie-consent-v5';old=['vyneural-cookie-consent-v4','vyneural-cookie-consent-v3','vyneural-cookie-consent-v2']
flag='vyneural-cookie-no-reminder-v3'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    expect.set_options(timeout=12000)
    def context(values,platform='web',legacyVisit=True):
        ctx=b.new_context(viewport={'width':390,'height':844},locale='es-CL',service_workers='block')
        events=[];sdk=[]
        def intercept(route):
            r=route.request
            if '/api/v1/engagement' in r.url:
                items=r.post_data_json;events.extend(items);route.fulfill(status=200,content_type='application/json',body=json.dumps({'accepted':len(items)}))
            elif 'insights/script' in r.url or 'vercel-scripts.com' in r.url:
                sdk.append(r.url);route.fulfill(status=200,content_type='application/javascript',body='/* fixture */')
            elif '/api/' in r.url:route.fulfill(status=404,content_type='application/json',body='{}')
            elif r.url.startswith(url):route.continue_()
            else:route.abort()
        ctx.route('**/*',intercept)
        # Seed once, without reintroducing legacy choices on reload/new tabs.
        page=ctx.new_page();page.goto(url+'/beneficios.html',wait_until='domcontentloaded')
        page.evaluate('values=>Object.entries(values).forEach(([k,v])=>localStorage.setItem(k,v))',values)
        page.close()
        ctx.add_init_script(("sessionStorage.setItem('vyneural-cookie-prompt-visit-v4','1');" if legacyVisit else '')+"localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');" + ("const mm=window.matchMedia.bind(window);window.matchMedia=q=>q.includes('display-mode: standalone')?{matches:true}:mm(q);" if platform=='pwa' else ''))
        return ctx,events,sdk
    def open(ctx,path='/beneficios.html'):
        page=ctx.new_page();page.goto(url+path,wait_until='domcontentloaded');page.wait_for_timeout(1400);return page
    for previous in old:
        dev=str(uuid.uuid4());queued={'owner':None,'event':{'event_id':str(uuid.uuid4()),'session':str(uuid.uuid4()),'at':'2026-12-29T00:00:00Z','kind':'heartbeat','source':'theta','platform':'web','plan':'','seconds':999}}
        ctx,events,sdk=context({previous:'accepted','vy-measure-device':dev,'vy-measure-v3:'+dev+':queue':json.dumps([queued]),'renewal-pref-fixture':'untouched'})
        page=open(ctx);expect(page.locator('#vyn-consent-banner')).to_be_visible();assert not events and not sdk
        assert page.evaluate('localStorage.getItem("renewal-pref-fixture")')=='untouched'
        assert page.evaluate('localStorage.getItem("vy-measure-device")') is None
        # Multiple tabs already open before deciding: no new decision overwritten.
        second=open(ctx);expect(second.locator('#vyn-consent-banner')).to_be_visible()
        page.locator('#vyn-consent-accept').click();expect(page.locator('#vyn-consent-banner')).to_be_hidden();expect(second.locator('#vyn-consent-banner')).to_be_hidden()
        assert page.evaluate(f'localStorage.getItem({json.dumps(key)})')=='accepted'
        page.wait_for_timeout(500);assert any(e['kind']=='activity_ping' for e in events);assert all(e['seconds']!=999 for e in events)
        page.reload();page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden()
        # Refusal in another tab immediately stops stats here too.
        second.locator('#vyn-consent-manage').click();second.locator('#vyn-consent-no-reminder').click();expect(second.locator('#vyn-consent-banner')).to_be_hidden()
        count=len(events);page.evaluate("localStorage.setItem('vyneural-cookie-consent-v4','accepted');localStorage.setItem('vyneural-cookie-consent-v3','accepted');localStorage.removeItem('vy-measure-activity-v3');window.dispatchEvent(new Event('focus'))");page.wait_for_timeout(500);assert len(events)==count
        assert page.evaluate('localStorage.getItem("vy-measure-device")') is None
        page.reload();page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden()
        ctx.close()
    for previous in old:
        ctx,events,sdk=context({previous:'rejected',flag:'1'});page=open(ctx)
        expect(page.locator('#vyn-consent-banner')).to_be_hidden();assert not events and not sdk
        assert page.evaluate(f'localStorage.getItem({json.dumps(key)})') is None
        ctx.close()
    # A temporary refusal from an old build does not interrupt the same visit,
    # but the next browser session can receive the renewed banner.
    ctx,events,sdk=context({old[0]:'rejected'});page=open(ctx)
    expect(page.locator('#vyn-consent-banner')).to_be_hidden();assert not events;ctx.close()
    ctx,events,sdk=context({old[0]:'rejected'},legacyVisit=False);page=open(ctx)
    expect(page.locator('#vyn-consent-banner')).to_be_visible();assert not events;ctx.close()
    ctx,events,sdk=context({old[0]:'accepted'},'pwa');page=open(ctx)
    expect(page.locator('#vyn-consent-banner')).to_be_visible();assert not events
    page.locator('#vyn-consent-reject').click();page.reload();page.wait_for_timeout(1400);expect(page.locator('#vyn-consent-banner')).to_be_hidden();assert not events
    ctx2,events2,sdk2=context({key:'rejected'},'pwa');nextvisit=open(ctx2);expect(nextvisit.locator('#vyn-consent-banner')).to_be_visible();assert not events2
    nextvisit.locator('#vyn-consent-accept').click();nextvisit.wait_for_timeout(500);assert any(e['platform']=='pwa' and e['kind']=='activity_ping' for e in events2)
    ctx.close();ctx2.close();b.close()
server.shutdown()
print('CONSENT_RENEWAL_BROWSER_PASS: v2/v3/v4 re-prompt, durable refusal, new acceptance, reload, two-tab withdrawal, old queue isolation, PWA')
