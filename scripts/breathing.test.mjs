import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREATHING_PROTOCOLS, DEFAULT_BREATHING, normalizeBreathing, breathingPhase,
  breathingProtocol, createBreathingClock, protocolRhythm,
} from '../src/core/breathing.js';
import { sanitizeSession } from '../src/core/session-store.js';
import { normalizeSnapshot, snapshotFrequencyPayload, snapshotFromFrequency, snapshotHref, decodeSnapshot } from '../src/core/session-snapshot.js';

const snapshot = { base: 432, beat: 6, name: 'Mi mezcla', state: 'meditacion', duration: 600, ambient: ['lluvia'], breathing: 'brief-hold' };

// The original eight IDs/timings are a v1 portable format contract.
const expectedProtocols = [
  ['steady-3', [3,0,3,0]], ['steady-4', [4,0,4,0]],
  ['steady-5', [5,0,5,0]], ['long-exhale', [4,0,6,0]],
  ['gentle-exhale', [3,0,5,0]], ['brief-hold', [4,2,6,0]],
  ['gentle-box', [3,1,4,1]], ['box-4', [4,4,4,4]],
  ['breeze-2-4', [2,0,4,0]], ['flow-3-4', [3,0,4,0]],
  ['tide-4-5', [4,0,5,0]], ['horizon-5-6', [5,0,6,0]],
  ['descent-3-6', [3,0,6,0]], ['soft-box-3', [3,3,3,3]],
];

test('all legacy and new cookbook timings remain exact and distinctly selectable', () => {
  assert.equal(DEFAULT_BREATHING, 'steady-4');
  assert.deepEqual(BREATHING_PROTOCOLS.map(p=>p.id), expectedProtocols.map(([id])=>id));
  assert.equal(new Set(BREATHING_PROTOCOLS.map(p => p.name)).size, 14);
  assert.equal(new Set(expectedProtocols.map(([,timings])=>timings.join('-'))).size, 14);
  const order = ['inhale','hold','exhale','rest'];
  for (const [id,timings] of expectedProtocols) {
    const p = breathingProtocol(id);
    assert.equal(normalizeBreathing(id), id);
    assert.deepEqual(p.phases.map(phase=>[phase.id,phase.seconds]), order.map((key,i)=>[key,timings[i]]).filter(([,n])=>n>0));
    assert.ok(Object.isFrozen(p) && Object.isFrozen(p.phases) && p.phases.every(Object.isFrozen));
    let start=0;
    for (const phase of p.phases) {
      assert.equal(breathingPhase(id,start).id,phase.id);
      assert.equal(breathingPhase(id,start).remaining,phase.seconds);
      assert.equal(breathingPhase(id,start+phase.seconds*1000-1).id,phase.id);
      start+=phase.seconds*1000;
    }
    assert.equal(breathingPhase(id,start).id,'inhale');
    assert.equal(breathingPhase(id,start).cycles,1);
  }
});

test('fixed gentle protocols have valid phases, bounded holds and distinct IDs', () => {
  assert.equal(BREATHING_PROTOCOLS.length, 14);
  assert.equal(new Set(BREATHING_PROTOCOLS.map(p => p.id)).size, 14);
  for (const p of BREATHING_PROTOCOLS) {
    assert.equal(p.phases[0].id, 'inhale');
    assert.ok(p.phases.some(phase => phase.id === 'exhale'));
    assert.equal(p.cycle, p.phases.reduce((sum, phase) => sum + phase.seconds, 0));
    assert.ok(p.phases.every(phase => phase.seconds > 0));
    assert.ok(p.phases.filter(phase => ['hold', 'rest'].includes(phase.id)).every(phase => phase.seconds <= 4));
    assert.ok(protocolRhythm(p).includes('Inhala'));
  }
});

test('phase boundaries and cycle rollover are deterministic, including zero hold', () => {
  const phase = (ms) => breathingPhase('brief-hold', ms);
  assert.equal(phase(0).id, 'inhale');
  assert.equal(phase(3999).remaining, 1);
  assert.equal(phase(4000).id, 'hold');
  assert.equal(phase(5999).id, 'hold');
  assert.equal(phase(6000).id, 'exhale');
  assert.equal(phase(9000).progress, 0.5);
  assert.equal(phase(11999).remaining, 1);
  assert.equal(phase(12000).id, 'inhale');
  assert.equal(phase(12000).cycles, 1);
  assert.equal(breathingPhase('box-4', 12000).id, 'rest');
  assert.equal(breathingPhase('steady-4', 4000).id, 'exhale');
  assert.equal(breathingPhase(null, 0), null);
  assert.equal(breathingPhase('steady-4', NaN), null);
});

test('active clock freezes on pause, resumes exactly and resets after hidden/stop without drift', () => {
  let now = 0;
  const clock = createBreathingClock(() => now);
  clock.resume();
  now = 4500;
  clock.pause();
  assert.equal(clock.elapsed(), 4500);
  now = 25000;
  assert.equal(clock.elapsed(), 4500);
  clock.resume();
  clock.resume();
  now = 26500;
  assert.equal(clock.elapsed(), 6000);
  assert.equal(breathingPhase('brief-hold', clock.elapsed()).id, 'exhale');
  clock.reset();
  assert.equal(clock.elapsed(), 0);
  clock.pause();
  now = 30000;
  assert.equal(clock.elapsed(), 0);
});

test('v1 snapshots, cloud frequency payload and native/web share links retain only the fixed recipe', () => {
  for (const [id] of expectedProtocols) {
    const recipe = {...snapshot, breathing:id};
    const expected = normalizeSnapshot(recipe);
    assert.equal(expected.v, 1);
    assert.equal(expected.breathing, id);
    assert.equal(sanitizeSession({state:'meditacion',breathing:id}).breathing, id);
    assert.deepEqual(snapshotFromFrequency(snapshotFrequencyPayload(recipe, recipe.name)), expected);
    for (const opts of [{ absolute: true }, { local: true }, {}]) {
      const href = snapshotHref(recipe, opts);
      const link = new URL(href, 'https://www.vyneural.cl/');
      assert.deepEqual(decodeSnapshot(link.searchParams.get('session')), expected);
      assert.equal(link.searchParams.has('autostart'), false);
    }
  }
});

test('old recipes and malformed or hostile breathing metadata are disabled safely', () => {
  for (const value of [null, undefined, true, 'constructor', '<script>', { inhale: 1000 }, ['steady-3']]) {
    assert.equal(normalizeBreathing(value), null);
    assert.equal(breathingProtocol(value), null);
    assert.equal('breathing' in normalizeSnapshot({ ...snapshot, breathing: value }), false);
  }
  assert.equal('breathing' in normalizeSnapshot({base: 220, beat: 4}), false);
  assert.equal('breathing' in sanitizeSession({state: 'meditacion'}), false);
  assert.deepEqual(sanitizeSession({state: 'meditacion', breathing: 'tampered'}), {state: 'meditacion', breathing: null});
  assert.deepEqual(sanitizeSession({state: 'meditacion', breathing: 'steady-5'}), {state: 'meditacion', breathing: 'steady-5'});
});
