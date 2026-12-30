"""Real local Vite build; no production API or session access.
Native WebView simulated via wrapper/raw bridge and file navigation.
"""
import json
import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'dist'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'

def fixtures(path):
 if '/auth/me' in path:
  return {'email':'synthetic@example.invalid','display_name':'Synthetic','is_admin':True, 'email_verified':True}
 if '/logout' in path: return {}
 if '/billing/' in path: return {'is_premium':False}
 return []

def context(b,kind='native',role='guest',file=False,width=390):
 ctx=b.new_context(locale="es-CL",viewport={'width':width,'height':844},service_workers='block',
    user_agent='Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36')
 role_profile = {'email':'synthetic@example.invalid','display_name':'Synthetic','is_admin':role=='admin','email_verified':True}
 requests=[]
 def route(r):
  request=r.request; path=urlparse(request.url).path
  if '/api/' in path:
   requests.append(path)
   r.fulfill(status=200,content_type='application/json',body=json.dumps(role_profile if '/auth/me' in path else fixtures(path)))
  elif request.url.startswith(url) or request.url.startswith('file:'):
   r.continue_()
  else:
   r.abort()
 ctx.route('**/*',route)
 init = """try { localStorage.setItem('ob-quickstart-v1','true'); localStorage.setItem('vyneural-welcome-premium-v1','1');
 localStorage.setItem('vyneural-cookie-consent-v5','rejected_durable');localStorage.setItem('vyneural-cookie-consent-v3','rejected');
 localStorage.setItem('vyneural-cookie-no-reminder-v3','1'); } catch {}"""
 if role!='guest':
  init += "localStorage.setItem('vyneural_access_token','synthetic-access-token');"
 if kind=='native' and not file:
  init += "window.AndroidBridge={version:'test',postMessage:()=>({status:'OK',ok:true,data:{}})};"
 if file:
  # Raw WebView bridge, all API paths resolved asynchronously with synthetic
  # fixtures, no fetches. The app links stay relative under file://.
  init += """window.AndroidBridgeNative={
   getVersion:()=> 'test',
   getPlatformInfo:()=>JSON.stringify({platform:'android'}),
   postMessage:(raw)=>{
    try{const m=JSON.parse(raw);
    if(m.command==='API_REQUEST'){
     const a=m.payload;let data= a.path.includes('/auth/me')?PROFILE:a.path.includes('/billing/')?{is_premium:false}:[];
     queueMicrotask(()=>window.__vyneuralApiResponse(a.id,JSON.stringify({status:200,body:JSON.stringify(data)})));
     return JSON.stringify({status:'ACCEPTED'});
    }
    return JSON.stringify({status:'OK',data:{}});
    }catch{return JSON.stringify({status:'ERROR'});}
   }
  };""".replace('PROFILE',json.dumps(role_profile))
 if kind=='pwa':
  init += """const original=window.matchMedia.bind(window);
  window.matchMedia=(q)=>q==='(display-mode: standalone)'?{matches:true,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:original(q);"""
 ctx.add_init_script(init)
 page=ctx.new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'index.html').as_uri() if file else url+'/index.html',wait_until='domcontentloaded')
 page.wait_for_selector('#auth-nav-slot',state='attached',timeout=20000)
 # Wait for quick loader to finish instead of forcing visual state.
 page.wait_for_timeout(3000)
 for label in ['Continuar gratis','Explorar','No volver a preguntar']:
  a=page.get_by_text(label,exact=True)
  if a.count() and a.first.is_visible(): a.first.click(timeout=7000)
 return ctx,page,requests,errors

def openmenu(page):
 btn=page.locator('#nav-toggle')
 btn.click()
 assert btn.get_attribute('aria-expanded')=='true'
def menu_labels(page):
 return page.locator('#site-links .app-menu-action').all_text_contents()
def check_tabs(page,active):
 nav=page.locator('.app-bottom-nav')
 nav.wait_for()
 tabs=nav.locator('a')
 assert tabs.count()==3
 assert tabs.all_text_contents()==['','',''], tabs.all_text_contents()
 assert [x.get_attribute('aria-label') for x in tabs.all()]==['Inicio','Rutina','Perfil']
 assert nav.locator('a[aria-current="page"]').get_attribute('data-app-tab')==active
 assert page.locator('.site-nav .site-brand').is_visible() and 'Vyneural' in page.locator('.site-nav .site-brand').inner_text()
 assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1')
 for t in tabs.all():
  box=t.bounding_box()
  assert box['height']>=44 and box['width']>=44
 # The support FAB must never be covered by the tab bar.
 fab=page.locator('.support-fab')
 if fab.count() and fab.is_visible():
  a=fab.bounding_box(); b=nav.bounding_box()
  assert a['y']+a['height']<=b['y']+1,(a,b)
 return nav

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,
   args=['--no-sandbox','--mute-audio','--allow-file-access-from-files','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 # Native guest: actual mobile tab navigation, menu, permission modal,
 # profile login, keyboard focus, immersive, and safe area.
 ctx,page,requests,errors=context(browser)
 nav=check_tabs(page,'home')
 page.evaluate("document.documentElement.style.setProperty('--safe-bottom','24px')")
 page.wait_for_timeout(100)
 assert nav.bounding_box()['height']>=80
 assert float(page.evaluate("getComputedStyle(document.body).paddingBottom.slice(0,-2)"))>=80
 openmenu(page); assert menu_labels(page)==['Permisos','FAQ']; assert page.locator('#nav-toggle').get_attribute('aria-label')=='Cerrar menú'
 if os.environ.get('APP_NAV_SCREENSHOT_DIR'):
  out=Path(os.environ['APP_NAV_SCREENSHOT_DIR']);out.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(out/'app-nav-guest-menu.png'))
 page.keyboard.press('Escape')
 assert page.locator('#nav-toggle').get_attribute('aria-expanded')=='false'
 assert page.locator('#nav-toggle').get_attribute('aria-label')=='Abrir menú'
 if os.environ.get('APP_NAV_SCREENSHOT_DIR'):page.screenshot(path=str(out/'app-nav-home.png'))
 openmenu(page); page.locator('[data-app-menu-action=permissions]').click()
 page.locator('#permissions-modal').wait_for(state='visible'); page.locator('#permissions-close').click()
 page.evaluate("document.body.classList.add('immersive')")
 assert not nav.is_visible(); page.evaluate("document.body.classList.remove('immersive')")
 nav.wait_for()
 nav.locator('[data-app-tab=routine]').click()
 page.wait_for_url('**/rutina.html'); nav=check_tabs(page,'routine')
 assert page.locator('#rutina-auth-gate-login').is_visible()
 nav.locator('[data-app-tab=profile]').click()
 page.wait_for_url('**/cuenta.html'); nav=check_tabs(page,'profile')
 page.locator('#cuenta-login-btn').click(); page.locator('#auth-email').focus()
 page.wait_for_timeout(200); assert not nav.is_visible()
 page.locator('#auth-close').click()
 nav.wait_for()
 openmenu(page); page.locator('[data-app-menu-action=faq]').click()
 page.wait_for_url('**/preguntas-frecuentes.html')
 assert page.locator('.app-bottom-nav [aria-current=page]').count()==0
 page.locator('[data-app-tab=home]').click()
 page.wait_for_url('**/index.html');check_tabs(page,'home')
 assert not errors,errors
 print('Native guest: tabs, safe bottom inset, permission modal, FAQ, login/keyboard and immersive passed',flush=True)
 ctx.close()
 # Role-dependent menu, including actual logout. Fresh context per role.
 for role,expected in [('member',['Permisos','FAQ','Cerrar sesión']),('admin',['Panel de admin','Permisos','FAQ','Cerrar sesión'])]:
  ctx,page,requests,errors=context(browser,role=role)
  page.wait_for_function("document.querySelectorAll('.app-menu-action').length === "+str(len(expected)))
  openmenu(page); assert menu_labels(page)==expected,menu_labels(page)
  if role=='admin':
   assert page.locator('[data-app-menu-action=admin]').get_attribute('href')=='./admin.html'
  # No name or email in native hamburger; this is on Profile.
  assert 'Synthetic' not in page.locator('#site-links').inner_text()
  page.locator('[data-app-menu-action=logout]').click()
  page.wait_for_function("document.querySelectorAll('.app-menu-action').length === 2")
  openmenu(page); assert menu_labels(page)==['Permisos','FAQ']
  assert not errors,errors
  print(f'Native {role}: role list and logout passed',flush=True)
  ctx.close()
 # Android browser and installed PWA keep the existing web menu unchanged.
 for kind in ['web','pwa']:
  ctx,page,requests,errors=context(browser,kind=kind)
  assert page.locator('.app-bottom-nav').count()==0
  openmenu(page)
  assert page.locator('#site-links').get_by_text('Sobre nosotros',exact=True).is_visible()
  assert page.locator('#site-links').get_by_text('Iniciar sesión',exact=True).is_visible()
  assert not errors,errors
  print(f'{kind}: unchanged traditional nav',flush=True);ctx.close()
 # Desktop retains the original row of public navigation links.
 ctx,page,requests,errors=context(browser,kind='web',width=1440)
 assert page.locator('.app-bottom-nav').count()==0 and not page.locator('#nav-toggle').is_visible()
 assert page.locator('#site-links').get_by_text('Sobre nosotros',exact=True).is_visible()
 assert page.locator('#site-links').get_by_text('Iniciar sesión',exact=True).is_visible()
 assert not errors,errors
 print('Desktop web: original navigation row unchanged',flush=True);ctx.close()
 # Simulated raw WebView on actual file:// build: relative links retained
 # and load the actual bundled html, without URLs escaping to host/browser.
 ctx,page,requests,errors=context(browser,file=True)
 nav=check_tabs(page,'home')
 nav.locator('[data-app-tab=routine]').click()
 page.wait_for_url('file:**/rutina.html'); nav=check_tabs(page,'routine')
 nav.locator('[data-app-tab=profile]').click()
 page.wait_for_url('file:**/cuenta.html');nav=check_tabs(page,'profile')
 openmenu(page); assert menu_labels(page)==['Permisos','FAQ']
 page.locator('[data-app-menu-action=faq]').click()
 page.wait_for_url('file:**/preguntas-frecuentes.html')
 assert page.url.startswith('file:')
 assert not errors,errors
 print('Raw bridge file:// asset navigation passed',flush=True)
 ctx.close();browser.close()
server.shutdown()
