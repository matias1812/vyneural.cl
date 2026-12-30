"""Verify real compiled pages, using no production requests or user data."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json,os

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio'])
    def open_page(path='/beneficios.html',values=None):
        ctx=browser.new_context(locale="es-CL",is_mobile=True,has_touch=True,viewport={'width':390,'height':844},service_workers='block')
        scripts=[]
        if values:
            ctx.add_init_script("for (const [k,v] of Object.entries("+json.dumps(values)+")) if(localStorage.getItem(k)===null)localStorage.setItem(k,v)")
        def route(r):
            req=r.request
            if 'insights/script' in req.url or 'vercel-scripts.com' in req.url:
                scripts.append(req.url);r.fulfill(status=200,content_type='application/javascript',body='/* mock: do not send */')
            elif '/api/v1/engagement' in req.url:
                items=req.post_data_json;r.fulfill(status=200,content_type='application/json',body=json.dumps({'accepted':len(items)}))
            elif '/api/' in req.url:
                r.fulfill(status=404,content_type='application/json',body='{}')
            elif not req.url.startswith(url):
                r.abort()
            else:r.continue_()
        ctx.route('**/*',route);page=ctx.new_page();page.goto(url+path);page.wait_for_timeout(1400)
        return ctx,page,scripts
    ctx,page,s=open_page()
    assert page.locator('#vyn-consent-banner').is_visible()
    assert not s
    page.get_by_role('button',name='Solo lo esencial en esta visita').click()
    assert not s
    assert page.evaluate("localStorage.getItem('vyneural-cookie-consent-v5')")=='rejected'
    ctx.close()
    ctx,page,s=open_page(values={'vyneural-cookie-consent-v3':'accepted'})
    assert page.locator('#vyn-consent-banner').is_visible() and not s
    page.get_by_role('button',name='Aceptar estadísticas').click();page.wait_for_timeout(700)
    assert len(s)==2,s
    assert page.evaluate("window.vaq.find(x=>x[0]==='beforeSend')[1]({type:'pageview',url:location.origin+'/beneficios?token=secret#private'}).url")==url+'/beneficios'
    page.locator('#vyn-consent-manage').click()
    page.get_by_role('button',name='No volver a preguntar').click()
    assert page.evaluate("window.vaq.find(x=>x[0]==='beforeSend')[1]({type:'pageview',url:location.href})") is None
    assert page.evaluate("window.siq.find(x=>x[0]==='beforeSend')[1]({type:'vital',url:location.href})") is None
    assert len(s)==2,s
    ctx.close()
    ctx,page,s=open_page(values={'vyneural-cookie-consent-v3':'rejected','vyneural-cookie-no-reminder-v3':'1'})
    assert not page.locator('#vyn-consent-banner').is_visible() and not s
    ctx.close()
    ctx,page,s=open_page('/cuenta.html',{'vyneural-cookie-consent-v5':'accepted','vyneural-cookie-consent-v3':'accepted'})
    assert not s,s
    ctx.close()
    ctx,page,s=open_page('/index.html',{'vyneural-cookie-consent-v5':'accepted','vyneural-cookie-consent-v3':'accepted'})
    assert len(s)==2,s
    ctx.close();browser.close()
server.shutdown()
print('Browser: fresh refusal, v3-to-v5 re-consent, current opt-in, revocation, durable refusal, private page and single home injection passed.')
