"""Local public journey; never uses production APIs, credentials or purchases."""
import json,os
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'dist'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def do_GET(self):
  path=urlsplit(self.path).path
  if path!='/' and '.' not in path.rsplit('/',1)[-1] and (root/(path.strip('/')+'.html')).is_file():
   self.path=path+'.html'
  return super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
out=os.environ.get('FUNNEL_ARTIFACT_DIR')
if out: Path(out).mkdir(parents=True,exist_ok=True)
plans={'monthly':{'amount':2990,'days':30},'annual':{'amount':19990,'days':365},'lifetime':{'amount':49990,'days':None}}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 for width,lang in [(1280,'es'),(390,'en')]:
  ctx=browser.new_context(locale="es-CL",viewport={'width':width,'height':844},service_workers='block',reduced_motion='reduce',is_mobile=width<500,has_touch=width<500)
  writes=[];errors=[]
  def route(r):
   req=r.request; path=urlsplit(req.url).path
   if '/api/' in path:
    if req.method!='GET': writes.append(path)
    obj={'plans':plans} if path.endswith('/payments/plans') else {'active':False} if path.endswith('/oneclick/status') else []
    r.fulfill(status=200,json=obj)
   elif req.url.startswith(url):r.continue_()
   else:r.abort()
  ctx.route('**/*',route)
  ctx.add_init_script("""try{
   localStorage.setItem('ob-quickstart-v1','true');localStorage.setItem('vyneural-welcome-premium-v1','1');
   localStorage.setItem('vyneural-cookie-no-reminder-v3','1');sessionStorage.setItem('vyneural-cookie-prompt-visit-v5','1');
   for(const v of [2,3,4,5])localStorage.setItem('vyneural-cookie-consent-v'+v,'rejected');
   localStorage.setItem('vyneural-ui-language-v1',LANG);
  }catch{}""".replace('LANG',json.dumps(lang)))
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  for path,state in [('dormir','sueno'),('meditar','meditacion'),('estudiar','estudio')]:
   page.goto(url+'/'+path)
   guide=page.locator('.page-hero .journey-next a')
   guide.wait_for()
   assert guide.get_attribute('href')=='/como-usar'
   page.wait_for_function("document.documentElement.dataset.uiLanguage === "+json.dumps(lang))
   assert guide.inner_text()==('¿Es tu primera vez? Mira la guía rápida' if lang=='es' else 'First time? Read the quick guide')
   assert parse_qs(urlsplit(page.locator('.page-hero .hero-cta').get_attribute('href')).query)['state']==[state]
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  guide.click();page.wait_for_url('**/como-usar')
  free=page.locator('.page-cta a.hero-cta');free.wait_for();page.wait_for_function("document.documentElement.dataset.uiLanguage === "+json.dumps(lang))
  assert free.inner_text()==('Probar una sesión gratis' if lang=='es' else 'Try a free session')
  assert page.locator('.page-cta .journey-next a').get_attribute('href')=='/premium'
  if out: page.locator('.page-cta').scroll_into_view_if_needed();page.wait_for_function("getComputedStyle(document.querySelector('.page-cta')).opacity === '1'");page.screenshot(path=str(Path(out)/f'guide-{lang}.png'))
  free.click();page.wait_for_url('**/#estados')
  page.locator('#states-grid .card').first.wait_for()
  page.locator('#loader').wait_for(state='detached',timeout=15000)
  assert page.locator('.hero-cta-row a').first.inner_text()==('Escuchar gratis ↓' if lang=='es' else 'Listen free ↓')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert not page.evaluate("window.__vyneural.state().playing")
  assert not page.locator('#idle-premium').is_visible()
  assert not page.locator('#welcome-premium-modal').count()
  if out:page.locator('.hero').scroll_into_view_if_needed();page.screenshot(path=str(Path(out)/f'home-{lang}.png'))
  if lang=='es' and os.environ.get('FUNNEL_REAL_LISTEN')=='1':
   page.locator('#play-btn').click()
   page.wait_for_function('window.__vyneural.state().playing === true')
   assert not page.locator('#idle-premium').is_visible()
   page.wait_for_timeout(34000)
   page.evaluate('window.__vyneural.stop()')
   history=page.evaluate("JSON.parse(localStorage.getItem('ob-history-v1') || '[]')")
   assert any(row.get('seconds',0)>=30 for row in history),history
   page.locator('#idle-premium:visible').wait_for()
   assert not page.locator('#welcome-premium-modal').count()
   page.reload();page.locator('#idle-premium:visible').wait_for();page.locator('#loader').wait_for(state='detached',timeout=15000);assert not page.locator('#welcome-premium-modal').count()
   if out: page.evaluate('scrollTo(0,0)'); page.screenshot(path=str(Path(out)/'returning-inline.png'))
   print('Real local 30-second playback unlocks contextual idle offer only after stop; no tracking consent.',flush=True)
  page.goto(url+'/como-usar');premium=page.locator('.page-cta .journey-next a');premium.click();page.wait_for_url('**/premium')
  page.locator('.premium-journey-grid').wait_for()
  assert page.locator('.premium-journey-grid article').count()==2
  assert page.locator('.premium-free-link').get_attribute('href')=='/'
  assert page.locator('.premium-journey-actions .hero-cta').get_attribute('href')=='#premium-plans'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  if out:page.wait_for_function("getComputedStyle(document.querySelector('.page-hero')).opacity === '1'");page.screenshot(path=str(Path(out)/f'premium-{lang}.png'))
  assert not writes,writes
  assert not errors,errors
  ctx.close()
 browser.close()
srv.shutdown()
print('Public TOFU→guide→free listening (paused) or Premium: Spanish desktop + English mobile, checked links, no horizontal overflow, no API writes without consent.')
