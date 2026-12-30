"""Demand hydration: real filter, locale, favorites, deep link and Premium UI."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlparse
import os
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
        def open_page(path=''):
            ctx=b.new_context(viewport={'width':390,'height':844},locale='es-CL',service_workers='block',reduced_motion='reduce')
            ctx.add_init_script("""localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('ob-favs-v1',JSON.stringify(['calma']));localStorage.setItem('vyneural-cookie-no-reminder-v3','1');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');for(const v of [2,3,4,5])localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');""")
            def route(r):
                if '/api/' in urlparse(r.request.url).path:r.fulfill(status=404,json={})
                elif r.request.url.startswith(url):r.continue_()
                else:r.abort()
            ctx.route('**/*',route)
            page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url+'/'+path,wait_until='domcontentloaded');page.locator('#loader').wait_for(state='detached',timeout=15000)
            page.wait_for_function('window.__vyneural&&document.querySelector(".vy-language-toggle")?.dataset.ready!==undefined')
            return ctx,page,errors
        ctx,page,errors=open_page()
        total=page.locator('.card[data-id]').count()
        assert total in (42,43),total
        # No speculative construction of rich cards behind another filter.
        assert page.locator('.card .card-name').count()==10
        assert page.locator('.card:not(.filtered-out)').count()==10
        assert page.locator('.card[data-id="calma"] .card-name').count()==0
        initial=page.evaluate('window.__vyneural.state().state')
        page.locator('.vy-language-toggle').select_option('en')
        page.locator('.band-chip[data-goal="favs"]').click()
        fav=page.locator('.card[data-id="calma"]')
        assert fav.is_visible() and fav.locator('.card-name').inner_text()=='Calm'
        assert fav.locator('.card-star').get_attribute('aria-pressed')=='true'
        assert 'Mark Calm as favorite' in fav.locator('.card-star').get_attribute('aria-label')
        fav.locator('.card-star').press('Enter')
        assert not fav.is_visible()
        assert page.evaluate('window.__vyneural.state().state')==initial
        # Hydrate every category only when requested, without altering audio.
        for goal in ['dormir','meditar','relajarse','concentrarse','aprender','especiales']:
            page.locator(f'.band-chip[data-goal="{goal}"]').click()
            group=page.locator(f'.state-group[data-goal="{goal}"]')
            assert group.is_visible()
            assert group.locator('.card:not(.filtered-out) .card-name').count()==group.locator('.card:not(.filtered-out)').count()
            assert page.evaluate('window.__vyneural.state().state')==initial
        assert page.locator('.card .card-name').count()==total
        premium=page.locator('.card[data-id="solfeggio417"]')
        premium.click()
        page.locator('#auth-modal').wait_for(state='visible');page.locator('#auth-close').click()
        assert page.evaluate('window.__vyneural.state().state')==initial
        assert not errors,errors;ctx.close()
        # A non-featured free deep link must be materialized before interactive UI.
        ctx,page,errors=open_page('?state=calma')
        assert page.evaluate('window.__vyneural.state().state')=='calma'
        assert page.locator('.card[data-id="calma"].selected .card-name').is_visible()
        assert not errors,errors;ctx.close();b.close()
    print('Demand hydration: featured count, favorite/keyboard, locale, all cards, Premium barrier and deep link PASS')
finally:srv.shutdown()
