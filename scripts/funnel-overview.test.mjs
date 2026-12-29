import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFunnelOverview } from '../src/funnel-overview.js';

const values = stages => stages.map(stage => stage.metrics.map(x=>x.value));
test('three stages use independent real counters, not inferred conversion',()=>{
 const report={visitors:20,anonymous_visitors:14,listeners:8,registrations:3,buyers:1,
   funnel:{premium_viewed:4,checkout_started:2},session_growth:{received_links:5,stages:{session_repeated:{users:2,events:7}}}};
 const before=JSON.stringify(report);
 const stages=buildFunnelOverview(report);
 assert.deepEqual(stages.map(s=>s.id),['tofu','mofu','bofu']);
 assert.deepEqual(values(stages),[[20,14,5],[8,2,3],[4,2,1]]);
 assert.equal(JSON.stringify(report),before);
 assert.deepEqual(stages.map(s=>s.target),['audience','engagement','commerce']);
});
test('unavailable is not zero, sparse known funnel signal can be zero',()=>{
 assert.deepEqual(values(buildFunnelOverview()),[[null,null,null],[null,null,null],[null,null,null]]);
 assert.deepEqual(values(buildFunnelOverview({visitors:0,listeners:0,registrations:0,buyers:0,funnel:{},session_growth:{received_links:0,stages:{session_repeated:{users:0}}}})),[[0,null,0],[0,0,0],[0,0,0]]);
 assert.deepEqual(values(buildFunnelOverview({visitors:-1,listeners:'7',buyers:1.1,funnel:{premium_viewed:NaN,checkout_started:-4}})),[[null,null,null],[null,null,null],[null,null,null]]);
});

import { automaticOfferEligible } from '../src/core/funnel-eligibility.js';
test('automatic web offers wait for local effective playback, leaving native unchanged',()=>{
 assert.equal(automaticOfferEligible([]),false);
 assert.equal(automaticOfferEligible([{min:20}]),false);
 assert.equal(automaticOfferEligible([{seconds:29,min:1},{seconds:1}]),false);
 assert.equal(automaticOfferEligible([{seconds:30}]),true);
 assert.equal(automaticOfferEligible([{seconds:-30},{seconds:'100'},{seconds:Infinity}]),false);
 assert.equal(automaticOfferEligible(null,true),true);
});
