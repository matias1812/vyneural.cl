import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSnapshot, encodeSnapshot, decodeSnapshot, snapshotHref, snapshotFrequencyPayload, snapshotFromFrequency, shareIdentifier } from '../src/core/session-snapshot.js';

const session = {
  state: 'personalizado', name: 'Concentración', base: 2146.7, beat: 7.83,
  wave: 'triangle', condition: 'binaural', duration: 1250, volume: .42,
  ambient: ['lluvia', 'fuego'], ambientVolume: .51,
  layerVolumes: { lluvia: .23, fuego: .87, rio: .1, bosque: .3, pajaros: .4, oceano: .5 },
};

test('the share URL retains exact session settings across platforms', () => {
  const url = new URL(snapshotHref(session, { absolute: true }));
  assert.equal(url.origin, 'https://www.vyneural.cl');
  assert.deepEqual(decodeSnapshot(url.searchParams.get('session')), normalizeSnapshot(session));
  assert.match(snapshotHref(session, { local: true }), /^\.\/index\.html\?session=/);
  assert.equal(url.searchParams.has('autostart'), false);
});

test('saving to a frequency preserves the full mixture, duration and exact values', () => {
  const saved = snapshotFrequencyPayload(session, 'Mi sesión');
  assert.equal(saved.duration, 1250);
  assert.equal(saved.carrier_frequency, 2146.7);
  assert.equal(saved.beat_frequency, 7.83);
  assert.deepEqual(snapshotFromFrequency(saved), normalizeSnapshot({ ...session, name: 'Mi sesión' }));
});

test('invalid or oversized links cannot inject playback state', () => {
  assert.equal(decodeSnapshot('bad JSON'), null);
  assert.equal(decodeSnapshot('x'.repeat(4001)), null);
  assert.equal(normalizeSnapshot({ ...session, base: Infinity }), null);
  const clean = decodeSnapshot(encodeSnapshot({ ...session, ambient: ['fuego', 'unknown'], volume: 9, token: 'secret' }));
  assert.deepEqual(clean.ambient, ['fuego']);
  assert.equal(clean.volume, .6);
  assert.equal('token' in clean, false);
});


test('shared links carry an opaque identifier without changing playback settings', () => {
  const shareId = '4efb5570-9d5c-4937-aa91-17c9e3a92af4';
  const url = new URL(snapshotHref(session, { absolute: true, shareId }));
  assert.equal(shareIdentifier(url.searchParams.get('share_id')), shareId);
  assert.deepEqual(decodeSnapshot(url.searchParams.get('session')), normalizeSnapshot(session));
  assert.equal(new URL(snapshotHref(session, { absolute: true, shareId: 'not-an-id' })).searchParams.has('share_id'), false);
  assert.equal(new URL(snapshotHref(session, { absolute: true })).searchParams.has('share_id'), false);
});
