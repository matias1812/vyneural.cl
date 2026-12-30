"""Repeatable local Lighthouse comparison, no live account or analytics requests.

Usage: py scripts/lighthouse-local.py --root perf-baseline --output perf-results/base
Requires pinned Lighthouse CLI installed separately, Chrome path in CHROME_PATH.
Both versions use identical public fixtures, gzip static responses and cold profiles.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import argparse, gzip, json, mimetypes, os, statistics, subprocess
from urllib.parse import urlparse, unquote
parser=argparse.ArgumentParser()
parser.add_argument('--root',required=True)
parser.add_argument('--output',required=True)
parser.add_argument('--runs',type=int,default=3)
parser.add_argument('--profile',choices=['mobile','desktop','both'],default='both')
parser.add_argument('--lighthouse',default='perf-tools/node_modules/lighthouse/cli/index.js')
args=parser.parse_args()
root=Path(args.root).resolve()
output=Path(args.output).resolve();output.mkdir(parents=True,exist_ok=True)
lh=Path(args.lighthouse).resolve()
if not lh.is_file() or not (root/'index.html').is_file():raise SystemExit('Missing Lighthouse or built site')
cached={}
for file in root.rglob('*'):
    if file.is_file() and file.suffix.lower() in ('.js','.css','.html','.svg','.json','.webmanifest','.txt'):
        raw=file.read_bytes()
        cached[file]=(raw,gzip.compress(raw,compresslevel=6,mtime=0))

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
    def do_GET(self):
        path=urlparse(self.path).path
        if path.startswith('/api/'):
            # Public fixture only. No production/source data or account writes.
            payload={'items':[],'summary':{'total':0,'average':0,'distribution':{}}} if path=='/api/v1/comments' else {'detail':'Unavailable in local fixture'}
            raw=json.dumps(payload).encode()
            self.send_response(200 if path=='/api/v1/comments' else 404)
            self.send_header('Content-Type','application/json')
            self.send_header('Content-Length',len(raw))
            self.end_headers();self.wfile.write(raw);return
        safe=(root/unquote(path).lstrip('/')).resolve()
        if safe==root:safe=root/'index.html'
        if safe in cached:
            compressed='gzip' in self.headers.get('Accept-Encoding','')
            body=cached[safe][1 if compressed else 0]
            self.send_response(200)
            self.send_header('Content-Type',mimetypes.guess_type(safe.name)[0] or 'application/octet-stream')
            self.send_header('Content-Length',len(body))
            if compressed:self.send_header('Content-Encoding','gzip')
            self.send_header('Cache-Control','no-cache')
            self.send_header('Vary','Accept-Encoding')
            self.end_headers();self.wfile.write(body);return
        super().do_GET()

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/'
profiles=['mobile','desktop'] if args.profile=='both' else [args.profile]
try:
    result={}
    for profile in profiles:
        metrics=[]
        for i in range(1,args.runs+1):
            filename=output/f'{profile}-{i}.json'
            cmd=['node',str(lh),url,'--quiet','--output=json',f'--output-path={filename}',
                 '--only-categories=performance,accessibility,best-practices,seo','--throttling-method=simulate',
                 '--chrome-flags=--headless=new --no-sandbox --enable-unsafe-swiftshader','--no-enable-error-reporting']
            if profile=='desktop':cmd.append('--preset=desktop')
            if i==1:cmd.append('--save-assets')
            print('START',profile,i,flush=True)
            subprocess.run(cmd,check=True,timeout=240)
            report=json.loads(filename.read_text(encoding='utf-8'))
            if report.get('runtimeError'):raise RuntimeError(report['runtimeError'])
            audits=report['audits']
            data={'score':round(report['categories']['performance']['score']*100),
                  'FCP':audits['first-contentful-paint']['numericValue'],
                  'LCP':audits['largest-contentful-paint']['numericValue'],
                  'TBT':audits['total-blocking-time']['numericValue'],
                  'SI':audits['speed-index']['numericValue'],
                  'CLS':audits['cumulative-layout-shift']['numericValue'],
                  'accessibility':round(report['categories']['accessibility']['score']*100),
                  'best-practices':round(report['categories']['best-practices']['score']*100),
                  'seo':round(report['categories']['seo']['score']*100)}
            print(profile,i,data,flush=True);metrics.append(data)
        median={k:statistics.median(m[k] for m in metrics) for k in metrics[0]}
        result[profile]={'runs':metrics,'median':median}
        print('MEDIAN',profile,median,flush=True)
        (output/'summary.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
finally:srv.shutdown()
