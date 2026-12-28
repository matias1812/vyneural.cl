"""Render the actual built admin panel with synthetic API responses only."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_port)
data={'listeners':3,'sessions':4,'completed':1,'seconds':180,'avg':45,'median':40,'frequency':1.33,'active':{'1':1,'7':3,'30':3},
 'daily':[0,1,2],'platforms':{'web':60,'android':120},'hours':{'10':60},'bands':{'theta':180},'retention':{},'funnel':{},'registrations':1,'paid_24h':0,'conversion':None,'buyers':0,'revenue':{},'mrr':0,'arr':0,'sources':{},'plans':{},'profiles':0,'confirmed':0,'offers':0,'missing':0,'chats':0,'open':0,'assisted':0,'rating':None,'reply':None,'mail':{'delivered':0,'opened':0,'clicked':0,'unsubscribed':0},'automation':False,
 'visitors':5,'anonymous_visitors':3,'registered_visitors':2,'anonymous_listeners':2,'registered_listeners':1,'anonymous_sessions':3,'registered_sessions':1,'anonymous_seconds':90,'registered_seconds':90,
 'audience_platforms':{'web':{'visitors':3,'anonymous_visitors':2,'registered_visitors':1,'listeners':1,'sessions':1,'seconds':60},'android':{'visitors':2,'anonymous_visitors':1,'registered_visitors':1,'listeners':2,'sessions':3,'seconds':120},'pwa':{'visitors':0,'anonymous_visitors':0,'registered_visitors':0,'listeners':0,'sessions':0,'seconds':0}}}
fake_user={'id':'00000000-0000-4000-8000-000000000001','email':'synthetic@example.invalid','display_name':'Usuario de prueba','created_at':'2026-12-01T12:00:00Z','is_premium':False,'last_login_at':'2026-12-28T12:30:45Z','last_seen_at':'2026-12-28T13:30:21Z','last_seen_platform':'android','last_activity_at':'2026-12-28T13:01:33Z','last_activity_platform':'web','last_activity_kind':'heartbeat'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1440,'height':900},service_workers='block')
 def intercept(route):
  req=route.request
  if '/api/' in req.url:
   assert req.method=='GET',f'unexpected write {req.url}'
   if '/auth/me' in req.url:obj={'is_admin':True,'email':'synthetic@example.invalid'}
   elif '/admin/analytics/engagement' in req.url:obj=data
   elif '/admin/users?' in req.url:obj={'items':[fake_user],'has_more':False}
   elif '/admin/spotlight' in req.url:obj=None
   else:route.fulfill(status=404,content_type='application/json',body='{}');return
   route.fulfill(status=200,content_type='application/json',body=json.dumps(obj))
  elif not req.url.startswith(url):route.abort()
  else:route.continue_()
 ctx.route('**/*',intercept)
 page=ctx.new_page();page.goto(url+'/admin.html');growth=page.locator('#growth-report')
 growth.get_by_role('heading',name='Audiencia consentida').wait_for()
 assert growth.get_by_text('Visitantes únicos',exact=True).is_visible()
 assert growth.get_by_role('heading',name='Android',exact=True).is_visible()
 assert growth.get_by_text('Oyentes sin cuenta',exact=True).is_visible()
 page.locator('a[data-admin-view="users"]').click();row=page.locator('.admin-user-row').first;row.wait_for();text=row.inner_text()
 assert 'Última actividad medida' in text and '10:01:33' in text and 'Web' in text and 'Audio efectivo' in text,text
 assert 'Último reporte de dispositivo' in text and '10:30:21' in text,text
 assert 'última autorización' in text,text
 print('Synthetic admin audience sections, anonymous/registered splits, platform and time with seconds verified.')
 b.close()
srv.shutdown()
