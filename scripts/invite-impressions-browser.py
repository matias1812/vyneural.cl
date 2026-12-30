"""CTA geometry, modal visibility and consent test, local mock API only."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlencode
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
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    def fresh(accepted=False, hidden=False, observer=True, registered=False, mobile=False, path='', suppress_banner=False):
        ctx=b.new_context(locale="es-CL",viewport={'width':390 if mobile else 1280,'height':844 if mobile else 900},is_mobile=mobile,has_touch=mobile,service_workers='block')
        events=[];errors=[]
        def route(r):
            req=r.request
            if '/api/v1/engagement' in req.url:
                items=req.post_data_json
                events.extend(items)
                r.fulfill(status=200,json={'accepted':len(items)})
            elif '/auth/me' in req.url:
                r.fulfill(status=200,json={'id':account,'email':'fixture@example.invalid','display_name':'Fixture','email_verified':True})
            elif '/api/' in req.url:r.fulfill(status=404,json={})
            elif not req.url.startswith(url):r.abort()
            else:r.continue_()
        ctx.route('**/*',route)
        init="localStorage.setItem('ob-quickstart-v1','true'); localStorage.setItem('vyneural-welcome-premium-v1','1');"
        if accepted:init+="for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,'accepted');"
        if suppress_banner:init+="localStorage.setItem('vyneural-cookie-consent-v5','rejected');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');"
        if hidden:init+="Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});"
        if not observer:init+="delete window.IntersectionObserver;"
        if registered:init+=f"localStorage.setItem('vyneural_access_token',{json.dumps(token)});"
        ctx.add_init_script(init)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+path,wait_until='domcontentloaded')
        page.locator('#play-btn').wait_for()
        return ctx,page,events,errors
    def shown(events):return [e['source'] for e in events if e['kind']=='signup_invite_shown']
    def clicks(events):return [e['source'] for e in events if e['kind']=='signup_invite_clicked']
    def settle(page):page.wait_for_timeout(1500)
    def expect_events(page, events, selector, expected):
        # Delivery is asynchronous (engagement batches can wait behind a
        # first-party activity ping). Do not assert on arbitrary network delay.
        deadline=time.monotonic()+8
        while selector(events)!=expected and time.monotonic()<deadline:
            assert len(selector(events))<=len(expected),events
            page.wait_for_timeout(100)
        assert selector(events)==expected,events
    def guest_cta(page,name):return page.locator(f'[data-account-invite="{name}"] [data-account-signup]')
    def set_consent(page,status):
        # Synthetic consent delivery tests the same event and storage contract
        # used by a different tab's privacy control. No synthetic backend data.
        page.evaluate("""status=>{
            for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,status)
            document.dispatchEvent(new Event('vyneural:cookie-consent-changed'))
        }""",status)
    def reveal(page):
        page.evaluate("""()=>{
            Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true})
            document.dispatchEvent(new Event('visibilitychange'))
        }""")

    # Real banner choice while CTA visible; same document never counts twice.
    ctx,page,events,errors=fresh()
    hero=guest_cta(page,'hero')
    hero.scroll_into_view_if_needed()
    page.locator('#vyn-consent-banner').wait_for()
    assert not shown(events)
    page.get_by_role('button',name='Aceptar estadísticas').click()
    hero.scroll_into_view_if_needed();settle(page)
    expect_events(page,events,shown,['signup_hero'])
    hero.click()
    page.locator('#auth-modal').wait_for()
    settle(page)
    expect_events(page,events,clicks,['signup_hero'])
    page.locator('#auth-close').click()
    hero.scroll_into_view_if_needed();settle(page)
    expect_events(page,events,shown,['signup_hero'])
    # Favorite is deliberately shown after the local favorite gesture.
    star=page.locator('.card:visible .card-star').first
    star.click()
    fav=guest_cta(page,'favorites')
    fav.scroll_into_view_if_needed();settle(page)
    expect_events(page,events,shown,['signup_hero','signup_favorites'])
    fav.click();settle(page)
    expect_events(page,events,clicks,['signup_hero','signup_favorites'])
    page.locator('#auth-close').click()
    page.locator('[data-account-invite="favorites"] [data-account-dismiss]').click()
    settle(page)
    expect_events(page,events,shown,['signup_hero','signup_favorites'])
    assert not errors,errors
    print('real consent + visible hero/favorite, per-document dedup, classified clicks: passed',flush=True)
    ctx.close()

    # Consent enabled while modal obscures CTA: no measurement until close.
    ctx,page,events,errors=fresh(suppress_banner=True)
    hero=guest_cta(page,'hero');hero.scroll_into_view_if_needed();hero.click()
    page.locator('#auth-modal').wait_for()
    set_consent(page,'accepted');settle(page)
    assert not shown(events) and not clicks(events),events
    page.locator('#auth-close').click()
    hero.scroll_into_view_if_needed();settle(page)
    expect_events(page,events,shown,['signup_hero'])
    assert not errors,errors
    print('modal occlusion during consent upgrade: passed',flush=True)
    ctx.close()

    # Already accepted but background tab remains unmeasured until visible.
    # VisibilityState is overridden only in test because headless Chrome keeps
    # pages visible when switching contexts.
    ctx,page,events,errors=fresh(accepted=True,hidden=True)
    hero=guest_cta(page,'hero');hero.scroll_into_view_if_needed();settle(page)
    assert not shown(events),events
    reveal(page);settle(page)
    expect_events(page,events,shown,['signup_hero'])
    set_consent(page,'rejected')
    page.locator('.card:visible .card-star').first.click()
    fav=guest_cta(page,'favorites');fav.scroll_into_view_if_needed();settle(page)
    assert shown(events)==['signup_hero'],events
    fav.click();settle(page)
    assert not clicks(events),events
    page.locator('#auth-close').click()
    set_consent(page,'accepted')
    fav.scroll_into_view_if_needed();settle(page)
    expect_events(page,events,shown,['signup_hero','signup_favorites'])
    hero.scroll_into_view_if_needed();settle(page)
    expect_events(page,events,shown,['signup_hero','signup_favorites'])
    assert not errors,errors
    print('hidden tab, opt-out, re-opt-in and no duplicate: passed',flush=True)
    ctx.close()

    ctx,page,events,errors=fresh(accepted=True,observer=False)
    hero=guest_cta(page,'hero');hero.scroll_into_view_if_needed();settle(page)
    assert not shown(events)
    hero.click();settle(page)
    expect_events(page,events,clicks,['signup_hero'])
    assert not shown(events)
    assert not errors,errors
    print('observer unsupported, explicit CTA click still captured: passed',flush=True)
    ctx.close()

    ctx,page,events,errors=fresh(accepted=True,registered=True)
    settle(page)
    assert not guest_cta(page,'hero').is_visible()
    assert not guest_cta(page,'favorites').is_visible()
    assert not shown(events) and not clicks(events)
    assert not errors,errors
    print('registered account: no guest CTA impression: passed',flush=True)
    ctx.close()

    # A real short linked session on mobile: summary-specific invitation
    # is not measured before completion, only once when scrolled into view.
    snapshot={'name':'Práctica breve','state':'meditacion','base':210,'beat':6,'duration':34,'volume':.6,'v':1}
    ctx,page,events,errors=fresh(accepted=True,mobile=True,path='/?'+urlencode({'session':json.dumps(snapshot)}))
    assert 'signup_summary' not in shown(events)
    page.locator('#play-btn').click()
    page.locator('#summary-modal').wait_for(timeout=55000)
    cta=guest_cta(page,'summary');cta.scroll_into_view_if_needed();settle(page)
    deadline=time.monotonic()+8
    while 'signup_summary' not in shown(events) and time.monotonic()<deadline:
        page.wait_for_timeout(100)
    assert shown(events).count('signup_summary')==1,events
    cta.click();settle(page)
    expect_events(page,events,clicks,['signup_summary'])
    assert not page.locator('#summary-modal').is_visible()
    assert page.locator('#auth-modal').is_visible()
    assert not errors,errors
    print('real 34-second guest audio: summary shown once and classified click: passed',flush=True)
    ctx.close()
    b.close()
s.shutdown()
