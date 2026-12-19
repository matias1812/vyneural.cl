import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeter } from '../src/core/listening.js';

test('rendered time excludes pauses, keeps fractions and reports deltas once', () => {
  let clock = 3;
  const events = [];
  const m = createMeter(() => clock, (...args)=>events.push(args), ()=>'s');
  m.start(true);
  clock = 33.7;
  m.tick();
  m.tick();
  clock = 38.1;
  m.pause();
  clock = 105;
  m.tick();
  m.start(false);
  clock = 108;
  m.end(true);
  assert.equal(m.seconds(),38);
  assert.deepEqual(events.map(x=>x[2]), [0,30,5,0,3]);
  assert.equal(events.at(-1)[0], 'completed');
});

test('clock reset and muted intervals cannot add elapsed wall time', () => {
  let clock = 100;
  const m = createMeter(()=>clock, ()=>{}, ()=>'a');
  m.start(true);
  clock = 0;
  m.tick();
  clock = 5;
  m.tick();
  clock = undefined;
  m.tick();
  clock = 60;
  m.tick();
  clock = 62;
  m.end(false);
  assert.equal(m.seconds(),7);
});
