import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyValue, pricingPitch, comparePlanCosts } from '../src/core/premium-pricing.js';

const plans = {monthly:{amount:2990,days:30},annual:{amount:19990,days:365},lifetime:{amount:49990,days:null}};
test('monthly uses actual daily equivalent, not a false comparison with twice the duration', () => {
  assert.equal(monthlyValue(plans.monthly).daily, 'Menos de $100 al día');
  assert.equal(pricingPitch('monthly', plans).comparison, undefined);
  assert.equal(pricingPitch('monthly', plans).detail, 'Renueva cada 30 días');
});
test('annual and lifetime compare the cost for horizons both plans actually cover', () => {
  assert.equal(pricingPitch('annual',plans).comparison,35880);
  assert.equal(pricingPitch('annual',plans).badge,'Ahorra 44%');
  assert.match(pricingPitch('annual',plans).comparisonLabel,/360 días/);
  assert.match(pricingPitch('annual',plans).detail,/365 días/);
  assert.equal(pricingPitch('lifetime',plans).comparison,71760);
  assert.equal(pricingPitch('lifetime',plans).badge,'Ahorra 30%');
  assert.match(pricingPitch('lifetime',plans).comparisonLabel,/720 días/);
});
test('invalid and unfavorable comparison never creates a fake discount', () => {
  assert.equal(monthlyValue({amount:0,days:30}),null);
  assert.equal(monthlyValue({amount:Infinity,days:30}),null);
  assert.equal(pricingPitch('annual',{...plans,annual:{amount:48000,days:365}}).comparison,undefined);
  assert.equal(pricingPitch('annual',{...plans,annual:{amount:1000,days:15}}).comparison,undefined);
});
test('every option covers the exact same minimum requested horizon, full charges only', () => {
  const one = comparePlanCosts(plans,1);
  assert.equal(one.targetDays,30);
  assert.deepEqual(one.options.map(r=>[r.key,r.payments,r.total,r.coveredDays]),[['monthly',1,2990,30],['annual',1,19990,365],['lifetime',1,49990,null]]);
  assert.deepEqual(one.cheapestKeys,['monthly']);
  const twelve = comparePlanCosts(plans,12);
  assert.equal(twelve.targetDays,360);
  assert.deepEqual(twelve.options.map(r=>[r.total,r.coveredDays]),[[35880,360],[19990,365],[49990,null]]);
  assert.deepEqual(twelve.cheapestKeys,['annual']);
  const thirteen = comparePlanCosts(plans,13);
  assert.equal(thirteen.targetDays,390);
  assert.equal(thirteen.options[1].payments,2);
  assert.equal(thirteen.options[1].coveredDays,730);
  assert.deepEqual(comparePlanCosts(plans,36).cheapestKeys,['lifetime']);
});
test('uses live billing duration and prices, rejects unknown, ties disclosed', () => {
  const other = {monthly:{amount:100,days:28},annual:{amount:200,days:56},lifetime:{amount:200,days:null}};
  const tied = comparePlanCosts(other,2);
  assert.equal(tied.targetDays,56);
  assert.deepEqual(tied.cheapestKeys,['monthly','annual','lifetime']);
  for(const invalid of [null,{}, {...plans,monthly:{amount:0,days:30}},
      {...plans,annual:{amount:13000,days:null}}, {...plans,lifetime:{amount:1,days:30}}]) {
    assert.equal(comparePlanCosts(invalid,12), null);
  }
  for(const periods of [0,-1,37,NaN,1.5]) assert.equal(comparePlanCosts(plans,periods),null);
});
