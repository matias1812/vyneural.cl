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
const {signal,flush,enabled,sessionSignal,activityPing,accountSignal,playbackStartFailed}=await import('../src/engagement.js');
const currentConsent='vyneural-cookie-consent-v5',activityConsent='vyneural-cookie-consent-v3',consent='vyneural-cookie-consent-v2',device='vy-measure-device',diag='vy-measure-diagnostics-v3';
const queue=()=>JSON.parse(localStorage.getItem('vy-measure-v3:'+localStorage.getItem(device)+':queue')||'[]');
const token=u=>'header.'+Buffer.from(JSON.stringify({sub:u})).toString('base64url')+'.signature';
const response=(status,data)=>({status,text:async()=>JSON.stringify(data)});
let requests=[],handler;
globalThis.fetch=async(url,opts)=>{const r={url,headers:opts.headers,body:JSON.parse(opts.body??'null'),keepalive:opts.keepalive};requests.push(r);return handler(r)};
function reset(){document.dispatchEvent(new Event('vyneural:cookie-consent-changed'));map.clear();setAccessToken(null);requests=[];navigator.onLine=true;handler=r=>response(200,{accepted:r.body.length});}
function accept(){localStorage.setItem(currentConsent,'accepted');document.dispatchEvent(new Event('vyneural:cookie-consent-changed'));}
function deny(){localStorage.setItem(currentConsent,'rejected');document.dispatchEvent(new Event('vyneural:cookie-consent-changed'));}
const tick=()=>new Promise(r=>setTimeout(r,30));
function event(source='theta'){signal('heartbeat',source,'',randomUUID(),10)}
test('anonymous, account isolation, bad-row recovery, durable consent and native transport',async()=>{
 reset();assert.equal(enabled(),false);event();await tick();assert.equal(requests.length,0);assert.equal(localStorage.getItem(device),null);
 deny();event();await tick();assert.equal(requests.length,0);assert.equal(localStorage.getItem(device),null);
 // All earlier choices require v5 renewal.
 localStorage.removeItem(currentConsent);localStorage.setItem(consent,'accepted');localStorage.setItem(activityConsent,'accepted');event();activityPing();await tick();assert.equal(requests.length,0);
 accept();await tick();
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

test('account funnel requires explicit v5 consent, never carries PII or links identities',async()=>{
 reset();localStorage.setItem(activityConsent,'accepted');
 const signup=[
  ['signup_invite_shown','signup_hero'],
  ['signup_invite_clicked','signup_favorites'],
  ['signup_invite_shown','signup_summary'],
  ['signup_viewed','account'],['signup_submitted','account'],['signup_acknowledged','account'],
 ];
 for(const [kind,source] of [...signup,['login_succeeded','account']]) assert.equal(accountSignal(kind,source),false);
 await tick();assert.equal(requests.length,0);assert.equal(localStorage.getItem(device),null);
 localStorage.setItem('vyneural-cookie-consent-v5','accepted');
 for(const [kind,source] of signup){assert.ok(accountSignal(kind,source));await tick();}
 assert.equal(accountSignal('login_succeeded'),false);
 assert.equal(requests.length,signup.length);
 assert.equal(accountSignal('signup_invite_clicked','account'),false);
 assert.equal(accountSignal('signup_invite_shown','not_a_placement'),false);
 assert.equal(accountSignal('signup_viewed','signup_hero'),false);
 Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
 assert.equal(accountSignal('signup_invite_shown','signup_favorites'),false);
 Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});
 await tick();assert.equal(requests.length,signup.length);
 // These events use independent random IDs rather than carrying an email,
 // form contents, coupon, a URL, or a signup→account correlation key.
 const payloads=requests.flatMap(r=>r.body);
 assert.deepEqual(payloads.map(x=>[x.kind,x.source]),signup);
 assert.equal(new Set(payloads.map(x=>x.session)).size,signup.length);
 for(const [i,e] of payloads.entries()){
  assert.deepEqual(Object.keys(e).sort(),['at','event_id','kind','plan','platform','seconds','session','source'].sort());
  assert.equal(e.source,signup[i][1]);assert.equal(e.plan,'');assert.equal(e.seconds,0);
  assert.equal(e.session,e.event_id);assert.equal(requests[i].headers.Authorization,undefined);
 }
 // An older queued click may use account, but new clicks cannot omit placement.
 const dev=localStorage.getItem(device),eid=randomUUID();
 localStorage.setItem('vy-measure-v3:'+dev+':queue',JSON.stringify([{owner:null,event:{event_id:eid,session:eid,at:new Date().toISOString(),kind:'signup_invite_clicked',source:'account',platform:'web',plan:'',seconds:0}}]));
 await flush();assert.equal(requests.at(-1).body[0].source,'account');
 const A=randomUUID();setAccessToken(token(A));
 for(const [kind,source] of signup)assert.equal(accountSignal(kind,source),false);
 assert.ok(accountSignal('login_succeeded'));await tick();
 assert.equal(requests.at(-1).headers.Authorization,'Bearer '+token(A));
 assert.equal(requests.at(-1).body[0].kind,'login_succeeded');
 const n=requests.length;
 signal('login_succeeded','account','monthly',null,0);
 signal('login_succeeded','site');
 signal('login_succeeded','account','',randomUUID(),0);
 signal('login_succeeded','account','',null,1);
 window.location.pathname='/admin';assert.equal(accountSignal('login_succeeded'),false);
 window.location.pathname='/';localStorage.setItem('vyneural-cookie-consent-v5','rejected');
 assert.equal(accountSignal('login_succeeded'),false);await tick();assert.equal(requests.length,n);
});

test('coarse playback-start failure is v5-only, valid-provider-only, zero-seconds, identity-safe',async()=>{
 reset();localStorage.setItem(activityConsent,'accepted');
 assert.equal(playbackStartFailed('audio_web'),false);
 localStorage.setItem('vyneural-cookie-consent-v5','rejected');
 assert.equal(playbackStartFailed('audio_web'),false);
 await tick();assert.equal(requests.length,0);assert.equal(localStorage.getItem(device),null);
 localStorage.setItem('vyneural-cookie-consent-v5','accepted');
 assert.equal(playbackStartFailed('audio_unknown'),false);
 assert.equal(playbackStartFailed('raw error message'),false);
 signal('playback_start_failed','audio_web','monthly',null,0);
 signal('playback_start_failed','audio_web','',randomUUID(),0);
 signal('playback_start_failed','audio_web','',null,1);
 assert.ok(playbackStartFailed('audio_web'));await tick();
 assert.equal(requests.length,1);
 let event=requests[0].body[0];
 assert.deepEqual(Object.keys(event).sort(),['at','event_id','kind','plan','platform','seconds','session','source'].sort());
 assert.equal(event.kind,'playback_start_failed');assert.equal(event.source,'audio_web');assert.equal(event.seconds,0);assert.equal(event.plan,'');assert.equal(event.session,event.event_id);
 assert.equal(requests[0].headers.Authorization,undefined);
 setAccessToken('malformed');assert.equal(playbackStartFailed('audio_web'),false);
 const A=randomUUID();setAccessToken(token(A));assert.ok(playbackStartFailed('audio_native'));await tick();
 assert.equal(requests.length,2);event=requests.at(-1).body[0];
 assert.equal(event.source,'audio_native');assert.equal(event.seconds,0);assert.equal(event.plan,'');assert.equal(requests.at(-1).headers.Authorization,'Bearer '+token(A));
 window.location.pathname='/admin';assert.equal(playbackStartFailed('audio_web'),false);
 window.location.pathname='/';localStorage.setItem(activityConsent,'rejected');localStorage.setItem('vyneural-cookie-consent-v5','rejected');deny();
 assert.equal(playbackStartFailed('audio_web'),false);await tick();assert.equal(requests.length,2);assert.equal(localStorage.getItem(device),null);
});

test('v5-only and discordant choices measure correctly; cross-tab refusal purges queued data',async()=>{
 reset();const current='vyneural-cookie-consent-v5';
 localStorage.setItem(current,'accepted');assert.equal(enabled(),true);
 activityPing();await tick();assert.equal(requests.at(-1).body[0].kind,'activity_ping');
 localStorage.setItem(activityConsent,'rejected');localStorage.setItem(consent,'rejected');
 event();await tick();assert.equal(requests.at(-1).body[0].kind,'heartbeat');
 const account=randomUUID();setAccessToken(token(account));event();await tick();
 assert.equal(requests.at(-1).headers.Authorization,'Bearer '+token(account));
 navigator.onLine=false;event();assert.equal(queue().length,1);
 localStorage.setItem(consent,'accepted');localStorage.setItem(activityConsent,'accepted');localStorage.setItem(current,'rejected');
 const e=new Event('storage');Object.defineProperty(e,'key',{value:current});window.dispatchEvent(e);
 assert.equal(enabled(),false);assert.equal(localStorage.getItem(device),null);assert.equal(localStorage.getItem(diag),null);
 const sent=requests.length;navigator.onLine=true;event();activityPing();await flush();await tick();assert.equal(requests.length,sent);
});

test('renewal during playback never sends seconds spanning the unconsented interval',async()=>{
 reset();localStorage.setItem('vyneural-cookie-consent-v4','accepted');
 const emit=sessionSignal(), sid=randomUUID();emit('started','theta','',sid,0);emit('heartbeat','theta','',sid,20);await tick();assert.equal(requests.length,0);
 accept();emit('heartbeat','theta','',sid,10);await tick();assert.equal(requests.at(-1).body[0].kind,'started');assert.equal(requests.at(-1).body[0].seconds,0);assert.notEqual(requests.at(-1).body[0].session,sid);
 emit('heartbeat','theta','',sid,4);await tick();assert.equal(requests.at(-1).body[0].seconds,4);
});
