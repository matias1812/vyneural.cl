import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldPromptStatistics} from '../src/core/stats-consent.js';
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
