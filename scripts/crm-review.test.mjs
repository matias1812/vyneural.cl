import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCrmReview} from '../src/crm-review.js';

const byId=(review,id)=>review.find(item=>item.id===id);
const report={
  profiles:10,confirmed:4,offers:0,missing:2,open:1,
  funnel:{checkout_started:3,checkout_error:1,offer_viewed:10},
  growth_funnel:{
    playback_start_failures:{overall:{anonymous:{failed_events:2},registered:{failed_events:0}}},
    playback_activation:{overall:{anonymous:{eligible:3,activated:1},registered:{eligible:24,activated:8}}},
    listening_return:{basis:'first_audio_day_in_window',overall:{anonymous:{1:{eligible:1,returned:0}},registered:{1:{eligible:0,returned:0}}}}
  }
};
test('prioritize concrete observed problems, then permission guard',()=>{
  const r=buildCrmReview(report);
  assert.deepEqual(r.slice(0,4).map(v=>v.id),['audio','offer','support','consent']);
  assert.equal(byId(r,'consent').status,'guard');
  assert.match(byId(r,'consent').action,/No enviar ofertas/);
  assert.equal(byId(r,'offer').evidence.at(-1).value,'1');
  assert.equal(byId(r,'offer').evidence[1].value,'0'); // sparse explicit funnel
  assert.equal(byId(r,'activation').status,'observe');
  assert.deepEqual(byId(r,'activation').evidence.map(v=>v.value),['1 / 3','8 / 24']);
  assert.equal(byId(r,'return').status,'sample');
  assert.equal(byId(r,'return').evidence.at(-1).value,'0 / 0');
  assert.ok(r.every(item=>!item.evidence.some(v=>v.value.includes('%'))));
});
test('missing data are unknown, not zero; real zero distinct from unavailable',()=>{
  const r=buildCrmReview({});
  assert.ok(r.every(task=>task.status==='unknown'));
  assert.equal(byId(r,'audio').evidence[0].value,'—');
  assert.equal(byId(r,'return').evidence[0].value,'— / —');
  assert.equal(byId(r,'offer').evidence[0].value,'—');
  assert.equal(byId(r,'consent').evidence[0].value,'—');
  const zero=buildCrmReview({profiles:0,confirmed:0,offers:0,missing:0,open:0,funnel:{}});
  assert.equal(byId(zero,'consent').status,'guard');
  assert.equal(byId(zero,'consent').evidence[0].value,'0');
  assert.equal(byId(zero,'offer').status,'sample');
  assert.ok(byId(zero,'support').action.includes('cola completa'));
});
test('reject contradictory/malformed data and incompatible cohorts',()=>{
  const invalid=buildCrmReview({
    profiles:2,confirmed:5,offers:9,open:'2',funnel:{checkout_error:null},
    growth_funnel:{
      playback_activation:{overall:{anonymous:{eligible:3,activated:4},registered:{eligible:-1,activated:0}}},
      listening_return:{basis:'unrelated',overall:report.growth_funnel.listening_return.overall},
      playback_start_failures:{overall:{anonymous:{failed_events:0}}}
    }});
  assert.equal(byId(invalid,'consent').status,'unknown');
  assert.equal(byId(invalid,'support').status,'unknown');
  assert.equal(byId(invalid,'offer').status,'unknown');
  assert.equal(byId(invalid,'activation').status,'unknown');
  assert.equal(byId(invalid,'return').evidence[0].value,'— / —');
  assert.equal(byId(invalid,'audio').status,'unknown');
  assert.equal(byId(invalid,'audio').evidence[0].value,'0');
  assert.equal(byId(invalid,'audio').evidence[1].value,'—');
});
test('eligible marketing preference is not automatic send authorization',()=>{
  const r=buildCrmReview({profiles:10,confirmed:6,offers:3,missing:1});
  assert.equal(byId(r,'consent').status,'observe');
  assert.match(byId(r,'consent').action,/Validar permiso vigente/);
  assert.equal(byId(r,'consent').evidence[1].value,'3');
});
