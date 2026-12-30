import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldPromptStatistics,hasStatisticsConsent,statisticsPromptState,writeStatisticsChoice,STATISTICS_CONSENT_KEY,STATISTICS_VISIT_KEY} from '../src/core/stats-consent.js';
test('new visitors see a choice; an explicit same-visit refusal suppresses it',()=>{
 assert.equal(shouldPromptStatistics({choice:null,noReminder:false,shownInVisit:false}),true);
 assert.equal(shouldPromptStatistics({choice:null,noReminder:false,shownInVisit:true}),false);
 assert.equal(shouldPromptStatistics({choice:'rejected',noReminder:false,shownInVisit:true}),false);
});
test('temporary refusal can be asked again only on a new visit; persistent refusal and acceptance are respected',()=>{
 assert.equal(shouldPromptStatistics({choice:'rejected',noReminder:false,shownInVisit:false}),true);
 assert.equal(shouldPromptStatistics({choice:'rejected',noReminder:true,shownInVisit:false}),false);
 assert.equal(shouldPromptStatistics({choice:'accepted',noReminder:false,shownInVisit:false}),false);
});


test('renewal requires a new explicit v5 choice; durable refusal survives',()=>{
 const v2='vyneural-cookie-consent-v2',v3='vyneural-cookie-consent-v3',v4='vyneural-cookie-consent-v4',v5=STATISTICS_CONSENT_KEY, flag='vyneural-cookie-no-reminder-v3';
 const storage=values=>({getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]});
 const visit=storage({'vyneural-cookie-prompt-visit-v4':'1'});
 for(const key of [v2,v3,v4]){
   const old=storage({[key]:'accepted'});
   assert.equal(hasStatisticsConsent(old),false);
   assert.equal(shouldPromptStatistics(statisticsPromptState(old,visit)),true);
   assert.equal(shouldPromptStatistics(statisticsPromptState(old,storage({[STATISTICS_VISIT_KEY]:'1'}))),true);
   assert.equal(hasStatisticsConsent(old),false);
   const temporary=storage({[key]:'rejected'});
   assert.equal(shouldPromptStatistics(statisticsPromptState(temporary,visit)),false);
   assert.equal(shouldPromptStatistics(statisticsPromptState(temporary,storage({}))),true);
   const durable=storage({[key]:'rejected',[flag]:'1'});
   assert.equal(shouldPromptStatistics(statisticsPromptState(durable,visit)),false);
 }
 assert.equal(shouldPromptStatistics(statisticsPromptState(storage({[v4]:'accepted',[v3]:'rejected',[flag]:'1'}),visit)),false);
 assert.equal(shouldPromptStatistics(statisticsPromptState(storage({}),storage({[STATISTICS_VISIT_KEY]:'1'}))),true);
 const current=storage({[v4]:'accepted'});writeStatisticsChoice(current,'accepted');
 assert.equal(hasStatisticsConsent(current),true);assert.equal(shouldPromptStatistics(statisticsPromptState(current,visit)),false);
 current.setItem(v3,'rejected');current.setItem(v4,'rejected');assert.equal(hasStatisticsConsent(current),true);
 writeStatisticsChoice(current,'rejected',true);assert.equal(current.getItem(v5),'rejected_durable');
 current.setItem(v4,'accepted');assert.equal(hasStatisticsConsent(current),false);assert.equal(shouldPromptStatistics(statisticsPromptState(current,visit)),false);
 writeStatisticsChoice(current,'rejected');assert.equal(shouldPromptStatistics(statisticsPromptState(current,visit)),true);
 visit.setItem(STATISTICS_VISIT_KEY,'1');assert.equal(shouldPromptStatistics(statisticsPromptState(current,visit)),false);
 assert.equal(hasStatisticsConsent({getItem(){throw Error('storage unavailable')}}),false);
});
