import test from 'node:test';
import assert from 'node:assert/strict';
import {monthlyValue, pricingPitch} from '../src/core/premium-pricing.js';

const plans = {monthly:{amount:2990,days:30},annual:{amount:19990,days:365},lifetime:{amount:49990,days:null}};
test('monthly uses its actual daily equivalent and no invented previous price', () => {
  assert.equal(monthlyValue(plans.monthly).daily, 'Menos de $100 al día');
  assert.equal(pricingPitch('monthly',plans).comparison,null);
});
test('annual and lifetime compare with actual monthly totals', () => {
  assert.equal(pricingPitch('annual',plans).comparison,35880);
  assert.equal(pricingPitch('annual',plans).badge,'Ahorra 44%');
  assert.equal(pricingPitch('lifetime',plans).comparison,71760);
  assert.equal(pricingPitch('lifetime',plans).badge,'Ahorra 30%');
});
test('invalid and unfavorable comparison never creates a fake discount', () => {
  assert.equal(monthlyValue({amount:0,days:30}),null);
  assert.equal(monthlyValue({amount:Infinity,days:30}),null);
  assert.equal(pricingPitch('annual',{...plans,annual:{amount:48000,days:365}}).comparison,undefined);
});
