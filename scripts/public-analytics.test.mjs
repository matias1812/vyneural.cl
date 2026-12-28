import test from 'node:test';
import assert from 'node:assert/strict';
import { ANALYTICS_CONSENT_KEY, publicPath, filterPublicAnalytics, initPublicAnalytics, safePublicReferrer } from '../src/core/public-analytics.js';
const base = 'https://www.vyneural.cl/';
const storage = (value) => ({getItem: key => key === ANALYTICS_CONSENT_KEY ? value : 'accepted'});
const event = {type:'pageview',url:base+'?token=secret#private'};
const ctx=(choice,referrer='')=>({storage:storage(choice),base,referrer});

test('analytics are opt-in, independent of old consent or storage errors',()=>{
  for(const choice of [null,'rejected',''])assert.equal(filterPublicAnalytics(event,ctx(choice)),null);
  assert.equal(filterPublicAnalytics(event,{...ctx('accepted'),storage:{getItem(){throw Error('blocked')}}}),null);
});
test('public fixed paths only, redact query and fragment; no custom events',()=>{
  assert.deepEqual(filterPublicAnalytics(event,ctx('accepted')),{type:'pageview',url:base});
  for(const path of ['admin','cuenta','restablecer','verificar','confirmar-correo','pago-retorno','oneclick-retorno','rutina','profile/123','preset/private']) {
    assert.equal(publicPath(base+path,base),null,path);
  }
  assert.equal(publicPath('https://other.example/beneficios',base),null);
  assert.equal(publicPath(base+'beneficios.html?gclid=abc',base),base+'beneficios');
  assert.equal(filterPublicAnalytics({...event,type:'event'},ctx('accepted')),null);
  assert.equal(filterPublicAnalytics({type:'vital',url:base+'premium#abc'},ctx('accepted')).url,base+'premium');
});
test('referrer must not contain secret parameters or private internal paths',()=>{
  assert.equal(safePublicReferrer(base+'restablecer?token=x',base),false);
  assert.equal(safePublicReferrer(base+'cuenta',base),false);
  assert.equal(safePublicReferrer('https://search.example/path?email=x',base),false);
  assert.equal(safePublicReferrer('https://search.example/users/private',base),false);
  assert.equal(safePublicReferrer('https://search.example/',base),true);
  assert.equal(filterPublicAnalytics(event,ctx('accepted',base+'cuenta')),null);
});
test('inject once only after consent; callback refuses all future sends if revoked',()=>{
  let choice=null, counts=[0,0], filters=[];
  const doc=new EventTarget();doc.referrer='';
  const win=new EventTarget();Object.assign(win,{location:{href:base},localStorage:{getItem:k=>k===ANALYTICS_CONSENT_KEY?choice:'accepted'}});
  initPublicAnalytics({doc,win,injectAnalytics:p=>{counts[0]++;filters.push(p.beforeSend)},injectVitals:p=>{counts[1]++;filters.push(p.beforeSend)}});
  assert.deepEqual(counts,[0,0]);
  choice='accepted';doc.dispatchEvent(new Event('vyneural:cookie-consent-changed'));
  assert.deepEqual(counts,[1,1]);assert.equal(filters[0](event).url,base);
  doc.dispatchEvent(new Event('vyneural:cookie-consent-changed'));assert.deepEqual(counts,[1,1]);
  choice='rejected';doc.dispatchEvent(new Event('vyneural:cookie-consent-changed'));
  assert.equal(filters[0](event),null);assert.equal(filters[1]({type:'vital',url:base}),null);
});
test('native Android and sensitive pages never download public metrics scripts',()=>{
  for(const [href,native] of [[base+'cuenta',false],[base+'confirmar-correo?token=x',false],[base,true],['file:///android_asset/bineural/index.html',true]]){
    let calls=0;const doc=new EventTarget();doc.referrer='';
    const win=new EventTarget();Object.assign(win,{location:{href},localStorage:storage('accepted'),AndroidBridgeNative:native});
    initPublicAnalytics({doc,win,injectAnalytics:()=>calls++,injectVitals:()=>calls++});
    assert.equal(calls,0,href);
  }
});
