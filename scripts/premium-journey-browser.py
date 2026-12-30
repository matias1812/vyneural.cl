"""Full local UI with mocked billing/auth and engagement, no production writes."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import base64
import json
import os

root = Path(__file__).resolve().parents[1] / 'dist'
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
s = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(root)))
Thread(target=s.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(s.server_port)
uid = '11111111-1111-4111-8111-111111111111'
payload = base64.urlsafe_b64encode(json.dumps({'sub': uid,'exp':4102444800}).encode()).decode().rstrip('=')
token = 'e30.' + payload + '.test'
plans = {'monthly':{'amount':2990,'days':30}, 'annual':{'amount':19990,'days':365}, 'lifetime':{'amount':49990,'days':None}}
state = {'is_premium':False,'premium_lifetime':False,'premium_until':None,'has_pending_coupon':False, 'has_redeemed_coupon_before':False}

artifacts = os.environ.get('OFFER_ARTIFACT_DIR')
if artifacts: Path(artifacts).mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), headless=True,
        args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    for mode in (os.environ.get('OFFER_TEST_MODES') or 'accepted,rejected,later,android_mock,unavailable,active').split(','):
        mobile = mode in ('rejected','android_mock')
        logged = mode in ('accepted','android_mock','active')
        ctx = browser.new_context(locale="es-CL",viewport={'width':390 if mobile else 1280,'height':844 if mobile else 900},
            is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='reduce')
        events=[]; writes=[]; errors=[]
        def mock(route):
            request=route.request
            path=request.url.split('?')[0]
            if '/api/v1/engagement' in path:
                rows=request.post_data_json
                events.extend(rows)
                route.fulfill(status=200,json={'accepted':len(rows)})
            elif path.endswith('/payments/plans'):
                route.fulfill(status=400 if mode=='unavailable' else 200,json={} if mode=='unavailable' else {'plans':plans})
            elif path.endswith('/payments/status'):
                route.fulfill(status=200,json={**state,'is_premium':True,'premium_lifetime':True} if mode=='active' else state)
            elif path.endswith('/oneclick/status'):
                route.fulfill(status=200,json={'active':False})
            elif path.endswith('/spotlight'):
                route.fulfill(status=200,json={'days':30,'code':'LOCALTEST','ends':'2099-01-01T00:00:00Z'})
            elif path.endswith('/auth/me'):
                route.fulfill(status=200,json={'id':uid,'email':'test@example.invalid','display_name':'Test','email_verified':True})
            elif '/api/' in path:
                if request.method != 'GET':
                    writes.append((request.method,path))
                route.fulfill(status=404,json={})
            elif not path.startswith(url):
                route.abort()
            else: route.continue_()
        ctx.route('**/*',mock)
        initial='accepted' if mode=='accepted' else 'rejected'
        script = f"""
        localStorage.setItem('vyneural-cookie-consent-v2',{json.dumps(initial)});
        localStorage.setItem('vyneural-cookie-consent-v3',{json.dumps(initial)});
        localStorage.setItem('vyneural-cookie-consent-v5',{json.dumps(initial)});
        localStorage.setItem('vyneural-cookie-no-reminder-v3','1');
        localStorage.setItem('vyneural-welcome-premium-v1','1');
        localStorage.setItem('ob-quickstart-v1','true');
        sessionStorage.setItem('vyneural-cookie-prompt-visit-v3','1');
        sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
        """
        if logged:
            script += "localStorage.setItem('vyneural_access_token',"+json.dumps(token)+");"
        if mode=='android_mock':
            # Simulate native API_REQUEST over local intercepted HTTP only;
            # the JS client bypasses fetch when this bridge is present.
            script += """
            window.AndroidBridgeNative = {
              version:'test',
              postMessage(raw) {
                const m=JSON.parse(raw);
                if(m.command!=='API_REQUEST') return JSON.stringify({status:'DENIED'});
                const p=m.payload;
                if(!p.path.startsWith('/api/')) return JSON.stringify({status:'DENIED'});
                const init={method:p.method,headers:p.headers||{}};
                if(p.body!==null && p.body!==undefined)init.body=JSON.stringify(p.body);
                fetch(p.path,init).then(async res=>window.__vyneuralApiResponse(p.id,
                  JSON.stringify({status:res.status,body:await res.text()}))).catch(()=>window.__vyneuralApiResponse(p.id,JSON.stringify({error:true})));
                return JSON.stringify({status:'ACCEPTED'});
              }
            };
            """
        if mode in ('accepted','later'):
            # Simulate another genuine dialog occluding offers at first render.
            script += """
            if(location.pathname.includes('premium')) document.addEventListener('DOMContentLoaded',()=>{
              const d=document.createElement('dialog'); d.id='test-occlusion'; d.textContent='Otro diálogo abierto'; document.body.append(d); d.showModal();
            },{once:true});
            """
        ctx.add_init_script(script)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'/premium.html?via=gate',wait_until='domcontentloaded')
        assert page.get_by_role('link',name='Volver a escuchar gratis').is_visible()
        assert page.get_by_text('Gratis · a tu ritmo').is_visible()
        assert page.get_by_text('Premium · tu biblioteca').is_visible()
        if mode=='unavailable':
            page.get_by_text('No pudimos cargar los planes ahora.',exact=False).wait_for(state='visible')
            assert page.locator('#plan-guide').is_hidden()
            assert not page.locator('[data-plan]').count()
            assert not events
            assert page.get_by_role('link',name='Volver a escuchar gratis').get_attribute('href')=='/'
            ctx.close(); print('Unavailable plan pricing: honest fallback, free route available',flush=True); continue
        page.locator('#plan-monthly').wait_for(state='visible')
        assert page.locator('.premium-plan').count()==3
        assert not page.locator('.premium-price-reference s').count()
        assert page.locator('.premium-journey-details').get_attribute('open') is None
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        if mode in ('accepted','later'):
            page.locator('#test-occlusion').wait_for(state='visible')
            page.locator('#plan-monthly h3').scroll_into_view_if_needed()
            page.wait_for_timeout(600)
            assert not [e for e in events if e['kind'] in ('premium_viewed','campaign_view')],events
            page.evaluate("document.querySelector('#test-occlusion').close()")
        if mode=='later':
            # Previously refused consent cannot count a view; explicitly
            # simulated new consent while the plan is visible does count it.
            page.locator('#plan-monthly h3').scroll_into_view_if_needed()
            page.wait_for_timeout(450)
            assert not events
            page.evaluate("""() => {
              for(const version of [2,3,4,5])localStorage.setItem('vyneural-cookie-consent-v'+version,'accepted');
              document.dispatchEvent(new CustomEvent('vyneural:cookie-consent-changed'));
            }""")
        if mode in ('accepted','later'):
            page.locator('#plan-monthly h3').scroll_into_view_if_needed()
            page.wait_for_timeout(800)
            assert len([e for e in events if e['kind']=='premium_viewed'])==1,events
            assert next(e for e in events if e['kind']=='premium_viewed')['source']=='gate'
            if logged:
                page.locator('#coupon-highlight a').scroll_into_view_if_needed()
                page.wait_for_timeout(800)
                assert len([e for e in events if e['kind']=='campaign_view'])==1,events
            page.locator('#plan-annual h3').scroll_into_view_if_needed()
            page.wait_for_timeout(450)
            assert len([e for e in events if e['kind']=='premium_viewed'])==1
        if mode=='active':
            assert page.locator('#plan-guide').is_hidden()
            assert 'Premium de por vida' in page.locator('#premium-active-text').inner_text()
            assert not page.locator('[data-plan]').count()
            assert page.locator('#coupon-highlight').is_hidden()
        elif mode=='android_mock':
            assert page.locator('#plan-guide').is_hidden()
            assert page.get_by_text('Google Play muestra el precio final.',exact=False).count()==3
        else:
            guide=page.locator('#plan-guide')
            guide.wait_for(state='visible')
            assert guide.get_attribute('open') is None
            summary=guide.locator('summary')
            summary.focus(); summary.press('Enter')
            assert guide.get_attribute('open') is not None
            slider=page.locator('#plan-months')
            slider.focus(); slider.press('Home')
            assert slider.get_attribute('aria-valuetext')=='1 período · 30 días'
            assert '30 días' in page.locator('#plan-advice').inner_text()
            cards=guide.locator('[data-comparison-plan]')
            assert cards.count()==3
            assert guide.locator('[data-comparison-plan=monthly]').get_attribute('class')=='is-lowest'
            assert guide.locator('[data-comparison-plan=annual] [data-coverage]').inner_text()=='1 pago · 365 días cubiertos'
            slider.press('End')
            assert slider.get_attribute('aria-valuetext')=='36 períodos · 1080 días'
            assert guide.locator('[data-comparison-plan=lifetime]').get_attribute('class')=='is-lowest'
            assert 'De por vida' in page.locator('#plan-advice').inner_text()
            assert guide.locator('[data-comparison-plan=annual] [data-coverage]').inner_text()=='3 pagos · 1095 días cubiertos'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
            if artifacts and mode in ('accepted','rejected'):
                guide.screenshot(path=str(Path(artifacts) / ('premium-compare-' + mode + '.png')))
            page.locator('#plan-choice').click()
            assert page.evaluate('location.hash')=='#plan-lifetime'
            assert not page.locator('#auth-modal').is_visible()
            assert not any('payments/create' in path or 'oneclick/inscribe' in path for _,path in writes)
        if mode=='rejected':
            assert not events,events
            assert page.evaluate("localStorage.getItem('vy-measure-device')") is None
        if mode=='accepted':
            kinds=[e['kind'] for e in events]
            assert 'compare' in kinds and 'offer_clicked' in kinds,kinds
            # Accept then revoke: already-recorded views aren't emitted again;
            # no fresh offer click metrics after rejection.
            page.evaluate("""() => {
              for(const v of [2,3,4,5])localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
              document.dispatchEvent(new CustomEvent('vyneural:cookie-consent-changed'));
            }""")
            n=len(events)
            page.locator('#plan-choice').click()
            page.wait_for_timeout(500)
            assert len(events)==n,events
        if artifacts and mode in ('accepted','rejected'):
            page.evaluate('window.scrollTo(0,0)')
            page.screenshot(path=str(Path(artifacts) / ('premium-landing-' + mode + '.png')), full_page=False)
        page.get_by_role('link',name='Volver a escuchar gratis').click()
        page.locator('#play-btn').wait_for(state='visible')
        assert not page.locator('#auth-modal').is_visible()
        if mode=='accepted':
            # An explicit gate-trigger by a synthetic signed-in non-Premium user.
            page.locator('button[data-goal=especiales]').click()
            page.locator('.card[data-id=solfeggio528]').click()
            modal=page.locator('#premium-required-modal')
            modal.wait_for(state='visible')
            assert 'Comparar planes Premium' in modal.inner_text()
            assert 'via=gate#premium-plans' in modal.locator('.premium-offer-cta').get_attribute('href')
            if artifacts: page.screenshot(path=str(Path(artifacts) / 'premium-gate-free.png'), full_page=False)
            modal.get_by_role('button',name='Seguir escuchando gratis').click()
            assert modal.is_hidden()
            assert not page.locator('#auth-modal').is_visible()
            assert page.locator('#play-btn').is_visible()
            assert not any('payments/create' in path or 'oneclick/inscribe' in path for _,path in writes)
        assert not errors,errors
        ctx.close()
        print(mode + ': compact comparison, honest prices and safe free return; events=' + str(len(events)),flush=True)
    browser.close()
s.shutdown()
