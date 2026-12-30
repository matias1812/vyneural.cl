import test from 'node:test';
import assert from 'node:assert/strict';
import { statisticsPermissionState, setStatisticsPermission, STATISTICS_DIAGNOSTICS_KEY as diagnostic } from '../src/core/statistics-permission.js';
import { STATISTICS_CONSENT_KEY as key } from '../src/core/stats-consent.js';
const storage=(values={})=>({getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]});
test('permission status uses v5 exclusively; older durable rejection and temporary refusal are explicit',()=>{
 assert.equal(statisticsPermissionState(storage({'vyneural-cookie-consent-v4':'accepted'})).mode,'pending');
 assert.equal(statisticsPermissionState(storage({'vyneural-cookie-consent-v4':'accepted','vyneural-cookie-no-reminder-v3':'1'})).mode,'off');
 assert.equal(statisticsPermissionState(storage({[key]:'rejected'})).mode,'visit');
 assert.equal(statisticsPermissionState(storage({[key]:'rejected_durable','vyneural-cookie-consent-v4':'accepted'})).mode,'off');
 assert.equal(statisticsPermissionState({getItem(){throw Error('blocked')}}).mode,'unavailable');
});
test('explicit accept and durable revoke reuse the canonical choice, preserve unrelated settings',()=>{
 const s=storage({'vyneural-cookie-consent-v4':'accepted','vyneural-cookie-no-reminder-v3':'1','vyneural_perms_disabled':'true','ob-favs-v1':'[]'});
 assert.equal(setStatisticsPermission(s,true),true);assert.deepEqual(statisticsPermissionState(s),{mode:'active',delivery:'none'});
 assert.equal(s.getItem('vyneural-cookie-no-reminder-v3'),null);
 assert.equal(setStatisticsPermission(s,false),true);assert.equal(s.getItem(key),'rejected_durable');assert.equal(s.getItem('vyneural-cookie-consent-v4'),'rejected');
 assert.equal(s.getItem('vyneural-cookie-no-reminder-v3'),'1');assert.equal(s.getItem('vyneural_perms_disabled'),'true');assert.equal(s.getItem('ob-favs-v1'),'[]');
});
test('delivery state reports only confirmed/queued/retry, never exposes raw rows',()=>{
 const dev='fixture',s=storage({[key]:'accepted','vy-measure-device':dev});
 assert.equal(statisticsPermissionState(s).delivery,'none');
 s.setItem('vy-measure-v3:'+dev+':queue','[{}]');assert.equal(statisticsPermissionState(s).delivery,'queued');
 s.setItem(diagnostic,'{"lastStatus":0}');assert.equal(statisticsPermissionState(s).delivery,'retry');
 s.setItem(diagnostic,'{"lastStatus":200}');assert.equal(statisticsPermissionState(s).delivery,'queued');
 s.setItem('vy-measure-v3:'+dev+':queue','[]');assert.equal(statisticsPermissionState(s).delivery,'sent');
 s.setItem(key,'rejected_durable');assert.deepEqual(statisticsPermissionState(s),{mode:'off',delivery:'none'});
});
test('on write failure, rejection removes accepted canonical key where possible without claiming persistence',()=>{
 const s=storage({[key]:'accepted'});s.setItem=()=>{throw Error('quota')};
 assert.equal(setStatisticsPermission(s,false),false);assert.equal(s.getItem(key),null);assert.equal(statisticsPermissionState(s).mode,'pending');
});
