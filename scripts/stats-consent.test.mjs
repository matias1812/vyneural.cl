import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldPromptStatistics,hasStatisticsConsent} from '../src/core/stats-consent.js';
test('new visitors see a choice; the same visit never repeats it',()=>{
 assert.equal(shouldPromptStatistics({choice:null,noReminder:false,shownInVisit:false}),true);
 assert.equal(shouldPromptStatistics({choice:null,noReminder:false,shownInVisit:true}),false);
 assert.equal(shouldPromptStatistics({choice:'rejected',noReminder:false,shownInVisit:true}),false);
});
test('temporary refusal can be asked again only on a new visit; persistent refusal and acceptance are respected',()=>{
 assert.equal(shouldPromptStatistics({choice:'rejected',noReminder:false,shownInVisit:false}),true);
 assert.equal(shouldPromptStatistics({choice:'rejected',noReminder:true,shownInVisit:false}),false);
 assert.equal(shouldPromptStatistics({choice:'accepted',noReminder:false,shownInVisit:false}),false);
});

test('latest explicit choice dominates legacy consent, old scopes stay restricted',()=>{
 const v2='vyneural-cookie-consent-v2',v3='vyneural-cookie-consent-v3',v4='vyneural-cookie-consent-v4';
 const storage=values=>({getItem:key=>values[key]??null});
 for(const scope of ['audio','activity','current']){
   assert.equal(hasStatisticsConsent(storage({[v4]:'accepted'}),scope),true);
   assert.equal(hasStatisticsConsent(storage({[v4]:'accepted',[v3]:'rejected',[v2]:'rejected'}),scope),true);
   assert.equal(hasStatisticsConsent(storage({[v4]:'rejected',[v3]:'accepted',[v2]:'accepted'}),scope),false);
   assert.equal(hasStatisticsConsent(storage({}),scope),false);
   assert.equal(hasStatisticsConsent({getItem(){throw Error('storage unavailable')}},scope),false);
 }
 assert.equal(hasStatisticsConsent(storage({[v2]:'accepted'}),'audio'),true);
 assert.equal(hasStatisticsConsent(storage({[v2]:'accepted'}),'activity'),false);
 assert.equal(hasStatisticsConsent(storage({[v3]:'accepted'}),'activity'),true);
 assert.equal(hasStatisticsConsent(storage({[v3]:'accepted'}),'current'),false);
});
