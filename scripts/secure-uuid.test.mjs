import test from 'node:test';
import assert from 'node:assert/strict';
import { secureUuid } from '../src/core/secure-uuid.js';
import { createMeter } from '../src/core/listening.js';

test('native randomUUID preferred; RFC 4122 v4 fallback is securely filled',()=>{
  const real='12345678-1111-4bbb-8ccc-123456789abc';
  assert.equal(secureUuid({randomUUID:()=>real,getRandomValues:()=>{throw Error('no need')}}),real);
  assert.equal(secureUuid({getRandomValues:bytes=>bytes.fill(255)}),'ffffffff-ffff-4fff-bfff-ffffffffffff');
  assert.equal(secureUuid({randomUUID:()=>{throw Error('unsupported')},getRandomValues:bytes=>bytes.fill(0)}),'00000000-0000-4000-8000-000000000000');
});
test('without secure random no measurement identifier is fabricated; local meter still measures',()=>{
  assert.equal(secureUuid(null),null);
  assert.equal(secureUuid({}),null);
  assert.equal(secureUuid({getRandomValues(){throw Error('unavailable')}}),null);
  let clock=100;
  const sent=[];
  const meter=createMeter(()=>clock,(...args)=>sent.push(args),()=>secureUuid(null));
  meter.start(true);
  clock+=5;
  meter.pause();
  clock+=9;
  meter.start(false);
  clock+=3;
  meter.end(false);
  assert.equal(meter.seconds(),8);
  assert.deepEqual(sent,[]);
});
