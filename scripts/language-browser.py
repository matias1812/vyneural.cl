"""Real browser checks against the local Vite build, with synthetic API fixtures."""
import json, os, base64
from urllib.parse import urlparse, parse_qs, urlencode
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'dist'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
plan_data={'monthly':{'amount':4990,'days':30},'annual':{'amount':29990,'days':365},'lifetime':{'amount':59990,'days':None}}
profile={'id':'synthetic-user','email':'fixture@example.invalid','display_name':'Dormir','email_verified':True,'created_at':'2026-01-01T00:00:00Z'}
snapshot={'v':1,'state':'meditacion','name':'Dormir','base':210,'beat':6,'wave':'sine','condition':'binaural','duration':900,'volume':0.6,'ambient':['lluvia'],'ambientVolume':0.7,'layerVolumes':{},'breathing':'steady-4'}
screens=os.environ.get('LANGUAGE_ARTIFACT_DIR')
if screens: Path(screens).mkdir(parents=True,exist_ok=True)

with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--allow-file-access-from-files','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 def context(pagepath='index.html',lang=None,native=False,signed=False,width=390,experienced=False,locale="es-CL",cookies=False):
  ctx=b.new_context(viewport={'width':width,'height':844},service_workers='block',reduced_motion='reduce',locale=locale)
  writes=[];errors=[]
  def route(r):
   req=r.request;path=urlparse(req.url).path
   if '/api/' in path:
    if req.method!='GET':writes.append(path)
    obj=profile if '/auth/me' in path else {'plans':plan_data} if path.endswith('/payments/plans') else {'is_premium':signed,'premium_lifetime':False,'has_pending_coupon':False} if '/payments/status' in path else {'active':False} if '/oneclick/status' in path else []
    r.fulfill(status=200,json=obj)
   elif req.url.startswith(url) or req.url.startswith('file:'):r.continue_()
   else:r.abort()
  ctx.route('**/*',route)
  js="""try{
    localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');
    localStorage.setItem('vyneural-cookie-no-reminder-v3','1');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
    for(const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
  }catch{}"""
  if experienced:js+="localStorage.setItem('ob-history-v1',JSON.stringify([{id:'meditacion',name:'Meditación',band:'theta',min:1,seconds:60,ts:Date.now()-86400000}]));"
  if lang:js+=f"if(!localStorage.getItem('vyneural-ui-language-v1'))localStorage.setItem('vyneural-ui-language-v1',{json.dumps(lang)});"
  if signed:js+="localStorage.setItem('vyneural_access_token','synthetic-access');"
  if native:js+="""window.AndroidBridgeNative={getVersion:()=> 'test',getPlatformInfo:()=>JSON.stringify({platform:'android'}),postMessage:raw=>{
    const m=JSON.parse(raw);if(m.command==='API_REQUEST'){
     const a=m.payload;
     queueMicrotask(()=>window.__vyneuralApiResponse(a.id,JSON.stringify({status:200,body:'[]'})));
     return JSON.stringify({status:'ACCEPTED'});}
    return JSON.stringify({status:'OK',data:{}});
  }};"""
  if cookies:js+="for(const v of [2,3,4,5]) localStorage.removeItem('vyneural-cookie-consent-v'+v);localStorage.removeItem('vyneural-cookie-no-reminder-v3');sessionStorage.removeItem('vyneural-cookie-prompt-visit-v5');"
  ctx.add_init_script(js)
  page=ctx.new_page()
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto((root/pagepath).as_uri() if native else url+'/'+pagepath,wait_until='domcontentloaded')
  ready(page)
  return ctx,page,writes,errors
 def ready(page):
  page.locator('.vy-language-toggle[data-ready]').wait_for()
  page.wait_for_timeout(2300)
  for label in ['Continuar gratis','Explorar','Keep listening for free','Explore']:
   loc=page.get_by_text(label,exact=True)
   if loc.count() and loc.first.is_visible() and loc.first.evaluate("(e)=>!!e.closest('dialog[open],.modal:not(.hidden)')"):loc.first.click(timeout=5000)
 def switch(page,lang):
  page.locator('.vy-language-toggle').select_option(lang)
  page.wait_for_function("document.documentElement.dataset.uiLanguage === "+json.dumps(lang))
  assert page.locator('.vy-language-toggle').input_value()==lang
  assert page.locator('.vy-language-toggle').bounding_box()['height']>=44
  assert page.evaluate("localStorage.getItem('vyneural-ui-language-v1')")==lang
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 def screenshot(page,name):
  if screens:page.screenshot(path=str(Path(screens)/name))
 def params(page):
  state=page.evaluate("window.__vyneural.state()")
  return {k:v for k,v in state.items() if k!='timeLeft'}
 # Language switching while actually playing never resets transport or
 # breathing; preset IDs and names used in persistence remain unchanged.
 ctx,page,writes,errors=context(experienced=True)
 assert page.locator('.hero h1').inner_text().startswith('Duerme')
 switch(page,'en')
 assert page.locator('.hero h1').inner_text()=='Sleep, meditate and focus with sound'
 assert page.get_by_text('43 frequency states',exact=True).is_visible()
 assert page.get_by_text('26 free presets',exact=True).is_visible()
 assert page.get_by_text('On your device',exact=True).is_visible()
 page.locator('#idle-premium:visible').wait_for()
 assert 'Your routine, your way' in page.locator('#idle-premium').inner_text()
 assert '30 days' in page.locator('#idle-premium').inner_text() and 'Compare plans' in page.locator('#idle-premium').inner_text()
 assert page.locator('.card[data-id=especial-432] .card-name').text_content()=='432 Hz · Rest'
 assert page.locator('.card[data-id=solfeggio528] .card-desc').text_content().endswith('No proven specific effects.')
 screenshot(page,'en-home-mobile.png')
 page.locator('#settings-toggle').click();page.locator('#breathing-toggle').check()
 page.locator('#breathing-protocol').select_option('brief-hold')
 assert 'Quiet pause' in page.locator('#breathing-title').inner_text()
 assert page.locator('#breathing-phase').inner_text()=='Ready to start'
 assert page.locator('#breathing-protocol').input_value()=='brief-hold'
 page.locator('#play-btn').click()
 page.wait_for_timeout(1000)
 page.locator('#breathing-guide[data-running=true]').wait_for(timeout=10000)
 previous=params(page)
 assert previous['playing']
 switch(page,'es'); assert params(page)==previous
 assert page.locator('#breathing-title').inner_text()=='Pausa tranquila'
 assert page.locator('#breathing-guide').get_attribute('data-running')=='true'
 switch(page,'en'); assert params(page)==previous
 assert page.locator('#breathing-title').inner_text()=='Quiet pause'
 assert page.locator('#breathing-phase').inner_text() in ('Inhale','Hold','Exhale')
 page.locator('#play-btn').click()
 page.locator('#session-share-btn').click()
 assert page.get_by_role('heading',name='Share session').is_visible()
 share=page.locator('.session-dialog-whatsapp').get_attribute('href')
 data=json.loads(parse_qs(urlparse(parse_qs(urlparse(share).query)['text'][0].split('https://www.vyneural.cl/')[1]).query)['session'][0])
 assert data['breathing']=='brief-hold' and data['base']==previous['base'] and data['beat']==previous['beat']
 page.locator('.session-action-dialog[open] [data-close]').click()
 assert not errors,errors
 assert not [x for x in writes if 'engagement' in x],writes
 print('Live generator ES↔EN, 43/26 catalog, breathing clock, share settings and no tracking passed',flush=True)
 # New navigation reads saved preference. User-supplied snapshot name matching
 # a translation key is never changed.
 page.goto(url+'/?'+urlencode({'session':json.dumps(snapshot)}),wait_until='domcontentloaded');ready(page)
 assert page.locator('#status-name').inner_text()=='Dormir'
 switch(page,'es');assert page.locator('#status-name').inner_text()=='Dormir'
 switch(page,'en');assert page.locator('#status-name').inner_text()=='Dormir'
 page.goto(url+'/cuenta.html',wait_until='domcontentloaded');ready(page)
 assert page.locator('main h1').inner_text()=='My account'
 page.locator('#cuenta-login-btn').click()
 assert page.locator('#auth-title').inner_text()=='Sign in'
 assert page.locator('#auth-forgot-link').inner_text()=='Forgot your password?'
 page.locator('#auth-email').fill('fixture@example.invalid')
 assert page.locator('#auth-email').input_value()=='fixture@example.invalid'
 page.locator('#auth-close').click()
 page.goto(url+'/rutina.html',wait_until='domcontentloaded');ready(page)
 assert page.locator('main h1').inner_text()=='Organize your week.'
 page.locator('#rutina-auth-gate-login').scroll_into_view_if_needed()
 assert page.locator('#rutina-auth-gate-login').is_visible()
 assert page.locator('#rutina-auth-gate-login').inner_text()=='Sign in / Create account',repr(page.locator('#rutina-auth-gate-login').inner_text())
 assert page.locator('#rutina-auth-gate-login').bounding_box()['height']>=44
 page.locator('#rutina-auth-gate-login').click();assert page.locator('#auth-title').inner_text()=='Sign in'
 page.locator('#auth-close').click()
 page.goto(url+'/beneficios.html',wait_until='domcontentloaded');ready(page)
 english=page.locator('main h1').inner_text()
 switch(page,'es');spanish=page.locator('main h1').inner_text();assert english!=spanish,(english,spanish)
 switch(page,'en')
 page.goto(url+'/terminos.html',wait_until='domcontentloaded');ready(page)
 original=page.locator('main').inner_text()
 switch(page,'es');assert page.locator('main').inner_text()==original
 switch(page,'en')
 assert not errors,errors
 print('Snapshot name untouched, ES/EN persists through profile/login and routine, public page translated, legal original unchanged',flush=True)
 ctx.close()
 # Plans: English display and comparison change without changing amounts
 # or firing payment/engagement writes; switch back while preserving range.
 ctx,page,writes,errors=context('premium.html',lang='en',width=1280)
 page.locator('#plan-monthly').wait_for()
 page.locator('#plan-guide:visible').wait_for()
 page.locator('#plan-guide summary').click()
 assert page.locator('#plan-monthly h3').inner_text().strip()=='Monthly',repr(page.locator('#plan-monthly h3').inner_text())
 price=page.locator('#plan-monthly .premium-price strong').inner_text()
 page.locator('#plan-months').evaluate("(el)=>{el.value='12';el.dispatchEvent(new Event('input'));}")
 assert 'lowest total cost' in page.locator('#plan-advice').inner_text(),repr(page.locator('#plan-advice').inner_text())
 totals=page.locator('[data-total]').all_text_contents()
 switch(page,'es')
 assert page.locator('#plan-monthly h3').inner_text().strip()=='Mensual'
 assert page.locator('#plan-months').input_value()=='12'
 assert page.locator('[data-total]').all_text_contents()==totals and page.locator('#plan-monthly .premium-price strong').inner_text()==price
 assert 'menor desembolso' in page.locator('#plan-advice').inner_text()
 switch(page,'en')
 screenshot(page,'en-premium-desktop.png')
 assert not [x for x in writes if 'engagement' in x or 'payment' in x],writes
 assert not errors,errors
 print('Premium plan titles/comparison and amounts preserved on ES↔EN, consent refused',flush=True)
 ctx.close()
 # Signed profile data matching known text is never rewritten.
 ctx,page,writes,errors=context('cuenta.html',lang='en',signed=True)
 page.wait_for_function("document.getElementById('cuenta-name').textContent==='Dormir'")
 switch(page,'es');assert page.locator('#cuenta-name').inner_text()=='Dormir'
 switch(page,'en');assert page.locator('#cuenta-name').inner_text()=='Dormir'
 assert not errors,errors
 print('Signed profile name preserved despite matching dictionary key',flush=True)
 ctx.close()
 # Real file build with simulated raw WebView. Same storage and current state
 # across bundled page paths; native app menu retains exact number of items.
 ctx,page,writes,errors=context(native=True)
 switch(page,'en')
 assert page.locator('.app-bottom-tab[data-app-tab=home]').get_attribute('aria-label')=='Home'
 page.locator('#nav-toggle').click()
 assert page.locator('.app-menu-action').all_text_contents()==['Permissions','FAQ']
 page.keyboard.press('Escape')
 page.locator('[data-app-tab=routine]').click(); page.wait_for_url('file:**/rutina.html');ready(page)
 assert page.locator('main h1').inner_text()=='Organize your week.'
 page.locator('[data-app-tab=profile]').click();page.wait_for_url('file:**/cuenta.html');ready(page)
 assert page.locator('main h1').inner_text()=='My account'
 assert page.locator('.app-bottom-nav [aria-current=page]').get_attribute('aria-label')=='Profile'
 switch(page,'es')
 page.locator('[data-app-tab=home]').click();page.wait_for_url('file:**/index.html');ready(page)
 assert page.locator('.hero h1').inner_text().startswith('Duerme')
 assert not errors,errors
 print('Native file:// multi-page preference and icon aria labels passed',flush=True)
 ctx.close()
 # Verify independent fresh browser/device languages, manual override & auto restore.
 for locale,lang,expected in [
  ('pt-BR','pt','Durma, medite e concentre-se com som'),
  ('fr-CA','fr','Dormez, méditez et concentrez-vous avec le son'),
  ('de-DE','de','Schlafen, meditieren und konzentrieren mit Klang'),
  ('it-IT','it','Dormi, medita e concentrati con il suono'),
  ('ja-JP','es','Duerme, medita y concéntrate con el sonido'),
 ]:
  ctx,page,writes,errors=context(locale=locale)
  assert page.locator('html').get_attribute('lang')==lang
  assert page.locator('.hero h1').inner_text()==expected
  assert page.locator('.vy-language-toggle').input_value()=='auto'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  switch(page,'en')
  page.reload(wait_until='domcontentloaded');ready(page)
  assert page.locator('html').get_attribute('lang')=='en'
  page.locator('.vy-language-toggle').select_option('auto')
  assert page.locator('html').get_attribute('lang')==lang
  page.goto(url+'/terminos.html',wait_until='domcontentloaded');ready(page)
  assert page.locator('main').get_attribute('lang')=='es'
  assert not errors,errors
  ctx.close()
 print('Auto language: real pt-BR, fr-CA, de-DE, it-IT, ja-JP and manual override passed',flush=True)
 ctx,page,writes,errors=context(native=True,locale='pt-BR')
 assert page.locator('html').get_attribute('lang')=='pt'
 assert page.locator('.app-bottom-tab[data-app-tab=home]').get_attribute('aria-label')=='Início'
 assert page.locator('.app-bottom-tab[data-app-tab=routine]').get_attribute('aria-label')=='Rotina'
 ctx.close()
 for locale,lang,accept in [('es-CL','es','Aceptar estadísticas'),('en-US','en','Accept statistics'),('pt-BR','pt','Aceitar estatísticas'),('fr-FR','fr','Accepter les statistiques'),('de-DE','de','Statistiken akzeptieren'),('it-IT','it','Accetta statistiche')]:
  ctx,page,writes,errors=context('beneficios.html',locale=locale,cookies=True)
  assert page.locator('#vyn-consent-banner').is_visible()
  assert page.locator('#vyn-consent-accept').inner_text()==accept
  assert page.locator('.vyn-consent-text').inner_text().count('.')<=2
  assert page.locator('#vyn-consent-banner .vyn-consent-link').count()==1
  assert page.locator('#vyn-consent-reject').is_visible() and page.locator('#vyn-consent-no-reminder').is_visible()
  page.locator('#vyn-consent-reject').click()
  assert not [x for x in writes if 'engagement' in x],writes
  ctx.close()
 print('Native pt-BR and concise cookie notice in all six languages, no analytics on decline passed',flush=True)
 b.close()
srv.shutdown()
