"""Built admin PDF export smoke test; strictly local synthetic fixtures, no real data."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from tempfile import TemporaryDirectory
from subprocess import check_output
from shutil import which
from playwright.sync_api import sync_playwright
import json, os

root = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
summary = {'total_revenue': 11900, 'payment_count': 1, 'by_channel': {'webpay': {'revenue':11900,'count':1}}, 'by_plan':{'monthly':{'revenue':11900,'count':1}}, 'refunded_count':0,'refunded_amount':0}
accounting = {'summary':{'total_gross':11900,'total_net':10000,'total_iva':1900,'total_commission':0,'total_company_net':10000},'f29':{'code_538_net_sales':10000,'code_504_iva_debit':1900,'total_referral_commissions':0},'sales':[{'date':'2026-12-01T12:00:00Z','client_email':'fixture@example.invalid','plan':'monthly','referral_code':None,'gross':11900,'net':10000,'iva':1900,'commission':0,'company_net':10000,'status':'authorized'}], 'consulting_invoices':[]}

def intercept(route):
    req = route.request
    if '/api/' in req.url:
        assert req.method == 'GET', f'unexpected write {req.method}'
        if '/auth/me' in req.url: obj = {'is_admin':True,'email':'fixture@example.invalid'}
        elif '/admin/sales/summary' in req.url: obj = summary
        elif '/admin/accounting/monthly?' in req.url: obj = accounting
        else:
            route.fulfill(status=404,content_type='application/json',body='{}')
            return
        route.fulfill(status=200,content_type='application/json',body=json.dumps(obj))
    elif req.url.startswith(url): route.continue_()
    else: route.abort()

with TemporaryDirectory() as out, sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx = browser.new_context(locale="es-CL",viewport={'width':1440,'height':900},service_workers='block',accept_downloads=True)
    ctx.route('**/*',intercept)
    page = ctx.new_page(); errors = []; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'/admin.html')
    page.locator('#admin-content:not(.hidden)').wait_for()
    def export(button, name, terms):
        with page.expect_download(timeout=15000) as event:
            page.locator(button).click()
        download = event.value
        assert download.suggested_filename.startswith(name), download.suggested_filename
        pdf = Path(out)/download.suggested_filename
        download.save_as(pdf)
        binary=pdf.read_bytes()
        assert binary.startswith(b'%PDF-') and len(binary)>2000
        if which('pdftotext'):
            text=check_output(['pdftotext',str(pdf),'-'],text=True)
        else:
            from pypdf import PdfReader
            text='\n'.join(page.extract_text() or '' for page in PdfReader(pdf).pages)
        for term in terms: assert term in text, (term,text[:500])
        print(name, 'valid PDF,',len(binary),'bytes; required text present')
    page.locator('a[data-admin-view="sales"]').click()
    export('#admin-sales-pdf','vyneural-informe-contable',['Vyneural SpA','Total recaudado','11.900','Canal','Plan'])
    page.locator('a[data-admin-view="accounting"]').click()
    export('#admin-accounting-pdf','contabilidad-',['Vyneural SpA','fixture@example.invalid','Formulario 29','1.900'])
    page.locator('a[data-admin-view="operations"]').click()
    page.locator('#admin-contract-field-CLIENTE_NOMBRE').fill('Cliente Ficticio de Prueba')
    export('#admin-contract-download','contrato-services-',['Vyneural SpA','Cliente Ficticio de Prueba'])
    page.locator('#admin-contract-type').select_option('affiliate')
    page.locator('#admin-contract-field-AFILIADO_NOMBRE').fill('Afiliado Ficticio de Prueba')
    export('#admin-contract-download','contrato-affiliate-',['Vyneural SpA','Afiliado Ficticio de Prueba'])
    assert not errors, errors
    browser.close()
server.shutdown()
