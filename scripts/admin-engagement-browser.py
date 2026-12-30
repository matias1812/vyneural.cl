"""Render the actual built admin panel with synthetic API responses only."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,copy
root=Path(__file__).resolve().parents[1]/'dist'
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_port)
data={'listeners':3,'sessions':4,'completed':1,'seconds':180,'avg':45,'median':40,'frequency':1.33,'active':{'1':1,'7':3,'30':3},
 'daily':[0,1,2],'platforms':{'web':60,'android':120},'hours':{'10':60},'bands':{'theta':180},'retention':{},'funnel':{},'registrations':1,'paid_24h':0,'conversion':None,'buyers':0,'revenue':{},'mrr':0,'arr':0,'sources':{},'plans':{},'profiles':0,'confirmed':0,'offers':0,'missing':0,'chats':0,'open':0,'assisted':0,'rating':None,'reply':None,'mail':{'delivered':0,'opened':0,'clicked':0,'unsubscribed':0},'automation':False,
 'visitors':5,'anonymous_visitors':3,'registered_visitors':2,'anonymous_listeners':2,'registered_listeners':1,'anonymous_sessions':3,'registered_sessions':1,'anonymous_seconds':90,'registered_seconds':90,
 'audience_platforms':{'web':{'visitors':3,'anonymous_visitors':2,'registered_visitors':1,'listeners':1,'sessions':1,'seconds':60},'android':{'visitors':2,'anonymous_visitors':1,'registered_visitors':1,'listeners':2,'sessions':3,'seconds':120},'pwa':{'visitors':0,'anonymous_visitors':0,'registered_visitors':0,'listeners':0,'sessions':0,'seconds':0}}}
fake_user={'id':'00000000-0000-4000-8000-000000000001','email':'synthetic@example.invalid','display_name':'Usuario de prueba','created_at':'2026-12-01T12:00:00Z','is_premium':False,'last_login_at':'2026-12-28T12:30:45Z','last_seen_at':'2026-12-28T13:30:21Z','last_seen_platform':'android','last_activity_at':'2026-12-28T13:01:33Z','last_activity_platform':'web','last_activity_kind':'heartbeat'}
signed_stages={'visitors':2,'listeners':1,'signup_invite_clicked':0,'signup_viewed':0,'signup_submitted':0,'signup_acknowledged':0,'login_succeeded':1}
guest_stages={'visitors':3,'listeners':2,'signup_invite_clicked':2,'signup_viewed':2,'signup_submitted':1,'signup_acknowledged':1,'login_succeeded':0}
complete=copy.deepcopy(data)
complete.update({
 'growth_funnel': {'overall':{'anonymous':guest_stages,'registered':signed_stages},
   'registrations':{'total':1,'activated':1,'activation_pct':100,'by_platform':{'web':1,'pwa':0,'android':1}},
   'platforms':{'web':{'anonymous':guest_stages,'registered':signed_stages}}},
 'revenue':{'USD':42,'CLP':15000},
 'session_growth':{'stages':{'session_shared':{'events':3,'users':2,'eligible':1,'converted':1,'rate':100},
    'shared_playback':{'events':2,'users':1,'eligible':1,'converted':0,'rate':0},
    'session_repeated':{'events':1,'users':1,'eligible':1,'converted':0,'rate':0},
    'session_saved':{'events':1}},'received_links':2,'converted':1,'rate':100,'eligible':1,'window_days':7,
    'channels':{'session_whatsapp':1,'session_copy':1,'session_native':1},
    'platforms':{'web':{'session_shared':3,'shared_playback':2,'session_repeated':1}}}
})
with_invites=copy.deepcopy(complete)
with_invites['growth_funnel']['overall']['anonymous']['signup_invite_shown']=3
with_invites['growth_funnel']['invites']={
 'overall':{'hero':{'shown':3,'clicked':2},'favorites':{'shown':1,'clicked':0},
            'summary':{'shown':0,'clicked':1},'legacy':{'shown':0,'clicked':2}},
 'platforms':{'web':{'hero':{'shown':3,'clicked':2},'favorites':{'shown':1,'clicked':0},
                     'summary':{'shown':0,'clicked':1},'legacy':{'shown':0,'clicked':1}},
              'android':{'hero':{'shown':None,'clicked':0}}}
}
zero_invites=copy.deepcopy(with_invites)
zero_invites['growth_funnel']['overall']['anonymous']['signup_invite_shown']=0
zero_invites['growth_funnel']['invites']['overall']={key:{'shown':0,'clicked':0} for key in ('hero','favorites','summary','legacy')}
zero_invites['growth_funnel']['invites']['platforms']={}
with_reliability=copy.deepcopy(with_invites)
with_reliability['growth_funnel']['playback_activation']={
 'overall':{'anonymous':{'eligible':3,'activated':2,'pct':66.67},
            'registered':{'eligible':1,'activated':0,'pct':0}},
 'platforms':{'web':{'anonymous':{'eligible':2,'activated':1,'pct':50},
                     'registered':{'eligible':0,'activated':0,'pct':None}}},
 'window_hours':24
}
with_reliability['growth_funnel']['listening_return']={
 'overall':{'anonymous':{'1':{'eligible':2,'returned':1,'pct':50},'7':{'eligible':1,'returned':0,'pct':0},'30':{'eligible':0,'returned':0,'pct':None}},
            'registered':{'1':{'eligible':1,'returned':1,'pct':100},'7':{'eligible':0,'returned':0,'pct':None}}},
 'platforms':{'web':{'anonymous':{'1':{'eligible':1,'returned':1,'pct':100}}}},
 'basis':'first_audio_day_in_window'
}
# Existing retention-from-signup remains distinct from returns-from-audio.
with_reliability['retention']={'1':{'eligible':4,'returned':1,'pct':25}}
zero_reliability=copy.deepcopy(with_reliability)
zero_reliability['growth_funnel']['playback_activation']['overall']={k:{'eligible':0,'activated':0,'pct':None} for k in ('anonymous','registered')}
zero_reliability['growth_funnel']['playback_activation']['platforms']={}
zero_reliability['growth_funnel']['listening_return']['overall']={k:{str(n):{'eligible':0,'returned':0,'pct':None} for n in (1,7,30)} for k in ('anonymous','registered')}
zero_reliability['growth_funnel']['listening_return']['platforms']={}
with_reliability['growth_funnel']['playback_start_failures']={
 'overall':{'anonymous':{'failed_identities':1,'failed_events':2},'registered':{'failed_identities':0,'failed_events':0}},
 'platforms':{'web':{'anonymous':{'failed_identities':1,'failed_events':2}}},
 'sources':{'audio_web':{'anonymous':{'failed_identities':1,'failed_events':2}},
            'audio_native':{'anonymous':{'failed_identities':0,'failed_events':0}}}
}
zero_reliability['growth_funnel']['playback_start_failures']={
 'overall':{k:{'failed_identities':0,'failed_events':0} for k in ('anonymous','registered')},
 'platforms':{},'sources':{}
}
def test_reliability(page,growth,zero=False,out=None):
 activation=growth.locator('.admin-playback-activation')
 returning=growth.locator('.admin-listening-return')
 activation.get_by_role('heading',name='Escucha en las primeras 24 h observadas').wait_for()
 assert activation.get_by_text('No implica que sea su primera visita',exact=False).is_visible()
 expect_guest=['0','0','—'] if zero else ['3','2','66,67%']
 expect_signed=['0','0','—'] if zero else ['1','0','0%']
 assert activation.locator('table').first.get_by_role('row',name='Sin cuenta',exact=False).get_by_role('cell').all_text_contents()==expect_guest
 assert activation.locator('table').first.get_by_role('row',name='Con cuenta',exact=False).get_by_role('cell').all_text_contents()==expect_signed
 activation.get_by_text('Escucha inicial por plataforma').click()
 pwa=activation.locator('details table').nth(1)
 assert pwa.get_by_role('row',name='Sin cuenta',exact=False).get_by_role('cell').all_text_contents()==['—','—','—']
 if not zero:
  assert activation.locator('details table').first.get_by_role('row',name='Con cuenta',exact=False).get_by_role('cell').all_text_contents()==['0','0','—']
 activation.get_by_text('Escucha inicial por plataforma').click()
 returning.get_by_role('heading',name='Retorno de oyentes medidos').wait_for()
 assert returning.get_by_text('exactamente esos días en horario de Chile',exact=False).is_visible()
 guest=returning.locator('.admin-cohort-table').first
 signed=returning.locator('.admin-cohort-table').nth(1)
 assert guest.get_by_role('row',name='Día 1',exact=False).get_by_role('cell').all_text_contents()==(['0 / 0','—'] if zero else ['1 / 2','50%'])
 assert guest.get_by_role('row',name='Día 7',exact=False).get_by_role('cell').all_text_contents()==(['0 / 0','—'] if zero else ['0 / 1','0%'])
 assert guest.get_by_role('row',name='Día 30',exact=False).get_by_role('cell').all_text_contents()==['0 / 0','—']
 assert signed.get_by_role('row',name='Día 30',exact=False).get_by_role('cell').all_text_contents()==(['0 / 0','—'] if zero else ['— / —','—'])
 returning.get_by_text('Retorno de oyentes por plataforma').click()
 pwa=returning.locator('details .admin-cohort-table').nth(2)
 assert pwa.get_by_role('row',name='Día 1',exact=False).get_by_role('cell').all_text_contents()==['— / —','—']
 returning.get_by_text('Retorno de oyentes por plataforma').click()
 failures=growth.locator('.admin-playback-failures')
 failures.get_by_role('heading',name='Fallos medidos al intentar iniciar audio').wait_for()
 assert 'No hay un denominador de intentos comparable' in failures.inner_text()
 assert not failures.get_by_text('%',exact=False).count()
 assert failures.locator('table').first.get_by_role('row',name='Sin cuenta',exact=False).get_by_role('cell').all_text_contents()==(['0','0'] if zero else ['1','2'])
 assert failures.locator('table').first.get_by_role('row',name='Con cuenta',exact=False).get_by_role('cell').all_text_contents()==['0','0']
 failures.get_by_text('Fallos de arranque por plataforma').click()
 assert failures.locator('details').first.locator('table').nth(1).get_by_role('row',name='Sin cuenta',exact=False).get_by_role('cell').all_text_contents()==['—','—']
 failures.get_by_text('Fallos de arranque por plataforma').click()
 failures.get_by_text('Fallos de arranque por origen de audio').click()
 native=failures.locator('details').last.locator('table').nth(1)
 assert native.get_by_role('row',name='Sin cuenta',exact=False).get_by_role('cell').all_text_contents()==(['—','—'] if zero else ['0','0'])
 failures.get_by_text('Fallos de arranque por origen de audio').click()
 assert growth.get_by_role('heading',name='Retención desde el registro',exact=True).is_visible()
 assert growth.get_by_text('25% (1/4)',exact=True).is_visible()
 if out:
  activation.scroll_into_view_if_needed()
  page.screenshot(path=out,full_page=False)
  returning.scroll_into_view_if_needed()
  page.screenshot(path=str(Path(out).with_name(Path(out).name.replace('reliability','return'))),full_page=False)
  failures.scroll_into_view_if_needed()
  page.screenshot(path=str(Path(out).with_name(Path(out).name.replace('reliability','failure'))),full_page=False)
 assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
 assert page.locator('.admin-playback-activation .admin-growth-table-wrap:visible, .admin-listening-return .admin-growth-table-wrap:visible, .admin-playback-failures .admin-growth-table-wrap:visible').evaluate_all('(nodes)=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)')
def test_invites(page,growth,zero=False,out=None):
 panel=growth.locator('.admin-invite-analytics')
 panel.get_by_role('heading',name='Invitaciones para crear cuenta').wait_for()
 values={'Portada':('3','2'),'Favoritos':('1','0'),'Resumen de sesión':('0','1')}
 for placement,expected in values.items():
  card=panel.get_by_role('article',name=placement)
  assert card.locator('dd').all_text_contents()==list(('0','0') if zero else expected)
 assert panel.get_by_text('no forman una secuencia comprobada',exact=False).is_visible()
 assert panel.get_by_text('El guion indica un dato no disponible',exact=False).is_visible()
 shown=growth.get_by_role('row',name='Ve invitación medida',exact=False).first
 assert shown.get_by_role('cell').all_text_contents()==['0' if zero else '3','—']
 panel.get_by_text('Medición anterior sin ubicación').click()
 assert panel.get_by_role('row',name='Sin ubicación',exact=False).first.get_by_role('cell').all_text_contents()==['0','0' if zero else '2']
 panel.get_by_text('Medición anterior sin ubicación').click()
 panel.get_by_text('Invitaciones por plataforma').click()
 assert panel.get_by_role('heading',name='PWA',exact=True).is_visible()
 pwa=panel.locator('details').last.locator('table').nth(1)
 assert pwa.get_by_role('row',name='Portada',exact=False).get_by_role('cell').all_text_contents()==['—','—']
 if not zero:
  android=panel.locator('details').last.locator('table').nth(2)
  assert android.get_by_role('row',name='Portada',exact=False).get_by_role('cell').all_text_contents()==['—','0']
 panel.get_by_text('Invitaciones por plataforma').click()
 if out:
  panel.scroll_into_view_if_needed()
  page.screenshot(path=out,full_page=False)
 assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')

def test_crm_review(page,growth,out=None):
 review=growth.locator('.admin-crm-review')
 review.get_by_role('heading',name='Prioridades de crecimiento y CRM').wait_for()
 cards=review.locator('.admin-crm-review-card')
 assert cards.count()==6
 assert cards.first.get_attribute('data-review-id')=='audio'
 assert cards.first.get_attribute('data-review-status')=='review'
 assert cards.nth(1).get_attribute('data-review-id')=='consent'
 assert cards.nth(1).get_attribute('data-review-status')=='guard'
 assert cards.nth(1).get_by_text('No enviar ofertas',exact=False).is_visible()
 assert cards.nth(2).is_hidden() and review.locator('.admin-crm-review-card:visible').count()==2
 review.get_by_text('Ver las 4 áreas restantes',exact=True).click()
 assert review.locator('.admin-crm-review-card:visible').count()==6
 review.get_by_role('button',name='Ver detalle: Oferta y compra').click()
 assert page.evaluate('document.activeElement.textContent')=='De la oferta al pago · señales de intención'
 review.get_by_text('Ver las 4 áreas restantes',exact=True).click()
 review.get_by_text('Cómo se ordenan las sugerencias',exact=True).click()
 assert review.get_by_text('no garantiza significancia estadística',exact=False).is_visible()
 review.get_by_text('Cómo se ordenan las sugerencias',exact=True).click()
 assert growth.get_by_text('Estos totales son globales al consultar',exact=False).is_visible()
 assert growth.get_by_text('Las conversaciones abiertas corresponden únicamente',exact=False).is_visible()
 assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
 if out:
  review.scroll_into_view_if_needed()
  page.screenshot(path=out,full_page=False)

def test_new_dashboard(page, growth, out=None):
 growth.get_by_role('heading',name='Señales de intención de crear cuenta').wait_for()
 assert 'mínimo observado' in growth.inner_text()
 for label in ('Pulsa invitación','Abre registro','Envía formulario','Respuesta del servidor','Inicia sesión'):
  assert growth.get_by_text(label,exact=True).first.is_visible()
 assert growth.get_by_text('100%',exact=True).first.is_visible()
 for label in ('Pulsa invitación','Abre registro','Envía formulario','Respuesta del servidor'):
  assert growth.get_by_role('row').filter(has_text=label).first.get_by_role('cell').last.inner_text()=='—'
 assert growth.get_by_text('No se vinculan visitantes anónimos con cuentas.',exact=False).is_visible()
 assert growth.get_by_role('heading',name='Ingresos recurrentes estimados').is_visible()
 assert growth.get_by_role('heading',name='De la sesión a Premium').is_visible()
 assert growth.locator('.admin-trend-cell i').first.evaluate('(e)=>e.style.height')=='0%'
 assert growth.get_by_text('Ver valores diarios exactos').is_visible()
 growth.get_by_text('Ver valores diarios exactos').click()
 growth.get_by_role('row').filter(has_text='Hace 2 días').wait_for()
 growth.get_by_text('Ver valores diarios exactos').click()
 growth.get_by_text('Señales por plataforma').click()
 assert growth.get_by_role('heading',name='Android',exact=True).last.is_visible()
 growth.get_by_text('Señales por plataforma').click()
 page.evaluate('window.scrollTo(0,0)')
 if out: page.screenshot(path=out,full_page=False)

def test_funnel_overview(page,growth,full=False,out=None):
 panel=growth.locator('.admin-funnel-overview')
 panel.get_by_role('heading',name='Embudo de crecimiento').wait_for()
 for name, expected in [('tofu',['5','3','2' if full else '—']),('mofu',['3','1' if full else '—','1']),('bofu',['0','0','0'])]:
  card=panel.locator('[data-stage="'+name+'"]')
  assert card.locator('dd').all_text_contents()==expected,(name,card.locator('dd').all_text_contents())
 for stage,heading in [('tofu','Audiencia y actividad'),('mofu','Escucha y retención'),('bofu','Oferta, pagos e ingresos')]:
  panel.locator('[data-stage="'+stage+'"] button').click()
  assert page.evaluate('document.activeElement.textContent')==heading
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 if out:
  panel.scroll_into_view_if_needed()
  page.screenshot(path=out)

with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(locale="es-CL",viewport={'width':1440,'height':900},service_workers='block',accept_downloads=True)
 actual_data=[data]; admin_access=[True]; admin_requests=[]
 def intercept(route):
  req=route.request
  if '/api/' in req.url:
   assert req.method=='GET',f'unexpected write {req.url}'
   if '/auth/me' in req.url:obj={'is_admin':admin_access[0],'email':'synthetic@example.invalid'}
   elif '/admin/analytics/engagement' in req.url:obj=actual_data[0];admin_requests.append(req.url)
   elif '/admin/users?' in req.url:obj={'items':[fake_user],'has_more':False}
   elif '/admin/spotlight' in req.url:obj=None
   else:route.fulfill(status=404,content_type='application/json',body='{}');return
   route.fulfill(status=200,content_type='application/json',body=json.dumps(obj))
  elif not req.url.startswith(url):route.abort()
  else:route.continue_()
 ctx.route('**/*',intercept)
 page=ctx.new_page();page_errors=[];page.on('pageerror',lambda error:page_errors.append(str(error)));page.goto(url+'/admin.html');growth=page.locator('#growth-report')
 growth.get_by_role('heading',name='Audiencia consentida').wait_for()
 assert growth.get_by_text('Visitantes únicos',exact=True).is_visible()
 test_funnel_overview(page,growth)
 assert growth.get_by_role('heading',name='Android',exact=True).is_visible()
 assert growth.get_by_text('Oyentes sin cuenta',exact=True).is_visible()
 page.locator('a[data-admin-view="users"]').click();row=page.locator('.admin-user-row').first;row.wait_for();text=row.inner_text()
 assert 'Última actividad medida' in text and '10:01:33' in text and 'Web' in text and 'Audio efectivo' in text,text
 assert 'Último reporte de dispositivo' in text and '10:30:21' in text,text
 assert 'última autorización' in text,text
 print('Synthetic admin audience sections, anonymous/registered splits, platform and time with seconds verified.')
 # New data and refresh use the same real /admin route and report API.
 page.locator('a[data-admin-view="growth"]').click()
 growth.get_by_text('Señales de registro y activación aún no disponibles',exact=False).wait_for()
 actual_data[0]=complete
 page.locator('#admin-analytics-days').select_option('90')
 page.locator('#admin-analytics-query').click()
 page.locator('#growth-report[aria-busy="false"]').wait_for()
 assert any('days=90' in request for request in admin_requests)
 out=os.environ.get('ADMIN_SCREENSHOT_DIR')
 if out:Path(out).mkdir(parents=True,exist_ok=True)
 test_new_dashboard(page,growth,str(Path(out)/'admin-desktop.png') if out else None)
 test_funnel_overview(page,growth,full=True,out=str(Path(out)/'admin-funnel-desktop.png') if out else None)
 old_invites=growth.locator('.admin-invite-analytics')
 assert old_invites.get_by_text('El desglose de invitaciones por ubicación todavía no está disponible',exact=False).is_visible()
 assert not old_invites.locator('.admin-invite-card').count()
 assert growth.get_by_role('row',name='Ve invitación medida',exact=False).first.get_by_role('cell').all_text_contents()==['—','—']
 actual_data[0]=zero_invites
 page.locator('#admin-analytics-query').click()
 page.locator('#growth-report[aria-busy="false"]').wait_for()
 test_invites(page,growth,zero=True)
 actual_data[0]=with_invites
 page.locator('#admin-analytics-query').click()
 page.locator('#growth-report[aria-busy="false"]').wait_for()
 test_invites(page,growth,out=str(Path(out)/'admin-cta-desktop.png') if out else None)
 assert growth.get_by_text('La medición de escucha en 24 h todavía no está disponible',exact=False).is_visible()
 assert growth.get_by_text('La medición de retorno de oyentes todavía no está disponible',exact=False).is_visible()
 assert growth.get_by_text('La medición de fallos de arranque todavía no está disponible',exact=False).is_visible()
 assert not growth.locator('.admin-playback-activation table').count()
 actual_data[0]=zero_reliability
 page.locator('#admin-analytics-query').click()
 page.locator('#growth-report[aria-busy="false"]').wait_for()
 test_reliability(page,growth,zero=True)
 actual_data[0]=with_reliability
 page.locator('#admin-analytics-query').click()
 page.locator('#growth-report[aria-busy="false"]').wait_for()
 test_reliability(page,growth,out=str(Path(out)/'admin-reliability-desktop.png') if out else None)
 test_crm_review(page,growth,str(Path(out)/'admin-crm-review-desktop.png') if out else None)
 growth.get_by_role('navigation',name='Secciones del informe').get_by_role('button',name='Registro').click()
 assert page.evaluate('document.activeElement.textContent')=='Registro y activación'
 if out:
  growth.get_by_role('heading',name='Registro y activación').scroll_into_view_if_needed()
  page.screenshot(path=str(Path(out)/'admin-registration.png'))
 # Verify JSON export is the original, complete API response.
 with page.expect_download() as dl: growth.get_by_role('button',name='Descargar informe JSON').click()
 assert dl.value.suggested_filename=='vyneural-90d.json'
 assert json.loads(Path(dl.value.path()).read_text())==with_reliability
 # Context loss must show CSS fallback without impairing interactions.
 page.evaluate('window.scrollTo(0,0)')
 page.locator('.admin-ambient-active').wait_for()
 assert page.locator('#admin-ambient').evaluate('(c)=>c.width<=680 && c.height<=260')
 page.locator('#admin-ambient').evaluate("(c)=>{const gl=c.getContext('webgl');window.__adminTestLose=gl.getExtension('WEBGL_lose_context');window.__adminTestLose.loseContext();}")
 page.locator('.admin-overview-hero:not(.admin-ambient-active)').wait_for()
 assert page.locator('#admin-analytics-query').is_enabled()
 # Restoration during reduced motion must not start animation until preference changes.
 page.emulate_media(reduced_motion='reduce')
 page.evaluate('window.__adminTestLose.restoreContext()')
 page.wait_for_function("!document.querySelector('#admin-ambient').getContext('webgl').isContextLost()")
 assert not page.locator('.admin-ambient-active').count()
 page.emulate_media(reduced_motion='no-preference')
 page.locator('.admin-ambient-active').wait_for()
 # Preserve every route card, with no layout blowout.
 for view,card in [('users','cuenta-admin-users-card'),('sales','cuenta-admin-sales-card'),('accounting','cuenta-admin-accounting-card'),('support','cuenta-admin-support-card'),('operations','cuenta-admin-contracts-card')]:
  page.locator(f'a[data-admin-view="{view}"]').click()
  page.locator('#'+card).wait_for()
  assert not page.locator('#cuenta-admin-analytics-card').is_visible()
  assert page.locator(f'a[data-admin-view="{view}"]').get_attribute('aria-current')=='location'
 assert not page_errors,page_errors
 # New admin context with narrow viewport and reduced motion.
 mobile=b.new_context(locale="es-CL",viewport={'width':360,'height':800},service_workers='block',reduced_motion='reduce')
 mobile.route('**/*',intercept);phone=mobile.new_page();phone.goto(url+'/admin.html')
 test_new_dashboard(phone,phone.locator('#growth-report'),str(Path(out)/'admin-mobile.png') if out else None)
 test_funnel_overview(phone,phone.locator('#growth-report'),full=True,out=str(Path(out)/'admin-funnel-mobile.png') if out else None)
 test_invites(phone,phone.locator('#growth-report'),out=str(Path(out)/'admin-cta-mobile.png') if out else None)
 test_reliability(phone,phone.locator('#growth-report'),out=str(Path(out)/'admin-reliability-mobile.png') if out else None)
 test_crm_review(phone,phone.locator('#growth-report'),str(Path(out)/'admin-crm-review-mobile.png') if out else None)
 assert phone.evaluate('document.documentElement.scrollWidth<=window.innerWidth'),phone.evaluate('document.documentElement.scrollWidth')
 assert not phone.locator('.admin-ambient-active').count()
 assert not phone.locator('#admin-ambient').is_visible()
 for view in ('users','sales','accounting','support','operations'):
  phone.locator(f'a[data-admin-view="{view}"]').click()
  assert phone.evaluate('document.documentElement.scrollWidth<=window.innerWidth'),view
 mobile.close()
 # A blocked/unsupported GPU must not affect metrics or login gate.
 unsupported=b.new_context(locale="es-CL",service_workers='block')
 unsupported.add_init_script("const original=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args)};")
 unsupported.route('**/*',intercept)
 fallback=unsupported.new_page();fallback.goto(url+'/admin.html')
 fallback.locator('#growth-report').get_by_role('heading',name='Audiencia consentida').wait_for()
 assert not fallback.locator('.admin-ambient-active').count()
 unsupported.close()
 # Non-admin must not render report or animate, and must not request admin growth.
 admin_access[0]=False;before=len(admin_requests)
 denied=b.new_context(locale="es-CL",service_workers='block');denied.route('**/*',intercept)
 no=denied.new_page();no.goto(url+'/admin.html');no.locator('#admin-unauthorized:not(.hidden)').wait_for()
 assert not no.locator('#admin-content').is_visible() and not no.locator('.admin-ambient-active').count()
 assert len(admin_requests)==before
 denied.close()
 print('Admin dashboard: legacy/new response, distinct cohort signals, zero-day chart, window filter, JSON export, WebGL lost context and reduced motion, all six navigation views and 360px layout, non-admin gate, legacy/no invitation breakdown, unique invitation counters, zeros versus missing, placement/platform drilldown, listening activation/return cohorts with 0 vs no base, existing signup retention, and platform measurement, explicit pre-dispatch failures by platform/source and no unsupported error ratio verified.')
 b.close()
srv.shutdown()
