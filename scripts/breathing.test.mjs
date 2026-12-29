import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREATHING_PROTOCOLS, normalizeBreathing, breathingPhase,
  breathingProtocol, createBreathingClock, protocolRhythm,
} from '../src/core/breathing.js';
import { sanitizeSession } from '../src/core/session-store.js';
import { normalizeSnapshot, snapshotFrequencyPayload, snapshotFromFrequency, snapshotHref, decodeSnapshot } from '../src/core/session-snapshot.js';

const snapshot = { base: 432, beat: 6, name: 'Mi mezcla', state: 'meditacion', duration: 600, ambient: ['lluvia'], breathing: 'brief-hold' };

test('fixed gentle protocols have valid phases, bounded holds and distinct IDs', () => {
  assert.equal(BREATHING_PROTOCOLS.length, 8);
  assert.equal(new Set(BREATHING_PROTOCOLS.map(p => p.id)).size, 8);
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
  const expected = normalizeSnapshot(snapshot);
  assert.equal(expected.v, 1);
  assert.equal(expected.breathing, 'brief-hold');
  assert.deepEqual(snapshotFromFrequency(snapshotFrequencyPayload(snapshot, snapshot.name)), expected);
  for (const opts of [{ absolute: true }, { local: true }, {}]) {
    const href = snapshotHref(snapshot, opts);
    const link = new URL(href, 'https://www.vyneural.cl/');
    assert.deepEqual(decodeSnapshot(link.searchParams.get('session')), expected);
    assert.equal(link.searchParams.has('autostart'), false);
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
