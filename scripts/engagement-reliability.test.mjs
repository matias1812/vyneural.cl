import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const map = new Map();
globalThis.localStorage = {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),get length(){return map.size},key:i=>[...map.keys()][i]??null};
globalThis.window = new EventTarget();
globalThis.document = new EventTarget();
Object.defineProperty(globalThis.document,'visibilityState',{value:'visible',configurable:true});
window.location={pathname:'/'};
Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});
globalThis.matchMedia=()=>({matches:false});
const oldInterval=globalThis.setInterval;
globalThis.setInterval=(...args)=>{const t=oldInterval(...args);t.unref();return t};
const {setAccessToken,getAccessToken}=await import('../src/api/client.js');
const {signal,flush,enabled,sessionSignal,activityPing}=await import('../src/engagement.js');
const activityConsent='vyneural-cookie-consent-v3',consent='vyneural-cookie-consent-v2',device='vy-measure-device',diag='vy-measure-diagnostics-v3';
const queue=()=>JSON.parse(localStorage.getItem('vy-measure-v3:'+localStorage.getItem(device)+':queue')||'[]');
const token=u=>'header.'+Buffer.from(JSON.stringify({sub:u})).toString('base64url')+'.signature';
const response=(status,data)=>({status,text:async()=>JSON.stringify(data)});
let requests=[],handler;
globalThis.fetch=async(url,opts)=>{const r={url,headers:opts.headers,body:JSON.parse(opts.body??'null'),keepalive:opts.keepalive};requests.push(r);return handler(r)};
function reset(){document.dispatchEvent(new Event('vyneural:cookie-consent-changed'));map.clear();setAccessToken(null);requests=[];navigator.onLine=true;handler=r=>response(200,{accepted:r.body.length});}
function accept(){localStorage.setItem(consent,'accepted');document.dispatchEvent(new Event('vyneural:cookie-consent-changed'));}
function deny(){localStorage.setItem(consent,'rejected');document.dispatchEvent(new Event('vyneural:cookie-consent-changed'));}
const tick=()=>new Promise(r=>setTimeout(r,30));
function event(source='theta'){signal('heartbeat',source,'',randomUUID(),10)}
test('anonymous, account isolation, bad-row recovery, durable consent and native transport',async()=>{
 reset();assert.equal(enabled(),false);event();await tick();assert.equal(requests.length,0);assert.equal(localStorage.getItem(device),null);
 deny();event();await tick();assert.equal(requests.length,0);assert.equal(localStorage.getItem(device),null);
 // Existing audio consent still works; new activity requires explicit v3.
 accept();await tick();activityPing();await tick();assert.equal(requests.length,0);
 // No account, no token: positive seconds, proper header, keepalive, clear queue.
 event();await tick();assert.equal(requests.length,1);assert.equal(requests[0].headers.Authorization,undefined);assert.ok(requests[0].headers['X-Vy-Device']);assert.equal(requests[0].body[0].seconds,10);assert.equal(requests[0].keepalive,true);assert.equal(queue().length,0);
 // Offline anonymous events must remain anonymous after a login.
 navigator.onLine=false;event();assert.equal(queue().length,1);const A=randomUUID(),B=randomUUID();setAccessToken(token(A));navigator.onLine=true;await flush();assert.equal(requests.at(-1).headers.Authorization,undefined);assert.equal(queue().length,0);
 // Accounts may not inherit each other's offline backlog.
 navigator.onLine=false;event();assert.equal(queue()[0].owner,A);setAccessToken(token(B));navigator.onLine=true;await flush();assert.equal(queue().length,1);event();await tick();assert.equal(requests.at(-1).headers.Authorization,'Bearer '+token(B));assert.equal(queue().length,1);assert.equal(queue()[0].owner,A);setAccessToken(token(A));await flush();assert.equal(requests.at(-1).headers.Authorization,'Bearer '+token(A));assert.equal(queue().length,0);
 // A registered event with an expired access token gets 401 and retries
 // as the same account after the normal auth refresh; never becomes anonymous.
 localStorage.setItem('vyneural_refresh_token','synthetic-refresh-token');
 const renewed=token(A)+'-renewed';let rejected=false;
 handler=r=>{if(r.url.includes('/auth/refresh'))return response(200,{access_token:renewed,refresh_token:'synthetic-next-refresh'});
   if(!rejected){rejected=true;return response(401,{detail:'expired'});}return response(200,{accepted:r.body.length});};
 event();await tick();assert.equal(queue().length,0);assert.equal(requests.at(-1).headers.Authorization,'Bearer '+renewed);assert.equal(getAccessToken(),renewed);
 handler=r=>response(200,{accepted:r.body.length});
 // A specific permanently rejected row must not block unaffected rows.
 setAccessToken(null);navigator.onLine=false;event('invalid_source');event('theta');navigator.onLine=true;
 handler=r=>r.body.some(x=>x.source==='invalid_source')?response(422,{detail:r.body.flatMap((x,i)=>x.source==='invalid_source'?[{loc:['body',i,'source'],input:'must not leak'}]:[])}):response(200,{accepted:r.body.length});
 await flush();assert.equal(queue().length,1);assert.equal(queue()[0].event.source,'theta');await flush();assert.equal(queue().length,0);assert.equal(JSON.parse(localStorage.getItem(diag)).invalid,1);
 // Global 422 or network errors leave the entire valid batch intact.
 navigator.onLine=false;event();navigator.onLine=true;handler=()=>response(422,{detail:'Missing header'});await flush();assert.equal(queue().length,1);
 handler=()=>response(500,{});await flush();assert.equal(queue().length,1);
 handler=r=>response(200,{accepted:r.body.length});await flush();assert.equal(queue().length,0);
 // Revoking during an in-flight request must not recreate a device or queue.
 navigator.onLine=false;event();navigator.onLine=true;let release;handler=()=>new Promise(r=>release=r);const pending=flush();await tick();deny();release(response(200,{accepted:1}));await pending;assert.equal(localStorage.getItem(device),null);assert.equal(localStorage.getItem(diag),null);
 // Existing unowned queue becomes anonymous even when currently signed in.
 const dev=randomUUID();localStorage.setItem(device,dev);localStorage.setItem('vy-measure-v2:'+dev+':queue',JSON.stringify([{event_id:randomUUID(),session:randomUUID(),at:new Date().toISOString(),kind:'heartbeat',source:'theta',platform:'web',plan:'',seconds:3}]));setAccessToken(token(A));handler=r=>response(200,{accepted:r.body.length});accept();await tick();assert.equal(requests.at(-1).headers.Authorization,undefined);assert.equal(localStorage.getItem('vy-measure-v2:'+dev+':queue'),null);
 // Actual API bridge adapter forwards Android platform, consent and UUID.
 const bridgeRequests=[];
 window.AndroidBridgeNative={postMessage(payload){const {command,payload:p}=JSON.parse(payload);if(command==='API_REQUEST'){bridgeRequests.push(p);queueMicrotask(()=>window.__vyneuralApiResponse(p.id,JSON.stringify({status:200,body:JSON.stringify({accepted:p.body.length})})));return JSON.stringify({status:'ACCEPTED'});}return '{}';}};
 setAccessToken(null);event();await tick();assert.equal(bridgeRequests.length,1);assert.equal(bridgeRequests[0].body[0].platform,'android');assert.ok(bridgeRequests[0].headers['X-Vy-Device']);assert.equal(bridgeRequests[0].headers.Authorization,undefined);assert.equal(queue().length,0);delete window.AndroidBridgeNative;
 // PWA classification is distinct.
 globalThis.matchMedia=(q)=>({matches:q.includes('standalone')});event();await tick();assert.equal(requests.at(-1).body[0].platform,'pwa');
 // Ongoing playback continues after login without sharing a session ID.
 const sid=randomUUID(),listen=sessionSignal();listen('started','theta','',sid,0);await tick();
 const beforeSwitch=requests.at(-1).body[0];assert.equal(beforeSwitch.session,sid);
 setAccessToken(token(A));listen('heartbeat','theta','',sid,9);await tick();
 const newSegment=requests.at(-1).body[0];assert.equal(newSegment.kind,'started');assert.notEqual(newSegment.session,sid);assert.equal(newSegment.seconds,0);
 listen('heartbeat','theta','',sid,6);await tick();assert.equal(requests.at(-1).body[0].session,newSegment.session);assert.equal(requests.at(-1).body[0].seconds,6);
 setAccessToken(null);
 // New visit activity is visible-page only and throttled, not a playback.
 localStorage.setItem(activityConsent,'accepted');activityPing();await tick();
 assert.equal(requests.at(-1).body[0].kind,'activity_ping');assert.equal(requests.at(-1).body[0].seconds,0);assert.equal(requests.at(-1).body[0].source,'site');
 const n=requests.length;activityPing();await tick();assert.equal(requests.length,n);
 localStorage.removeItem('vy-measure-activity-v3');Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});activityPing();await tick();assert.equal(requests.length,n);
 Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});window.location.pathname='/admin';activityPing();await tick();assert.equal(requests.length,n);
 window.location.pathname='/';localStorage.setItem(activityConsent,'rejected');deny();activityPing();await tick();assert.equal(requests.length,n);assert.equal(localStorage.getItem(device),null);
});
