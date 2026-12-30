import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROFILES, getProfileById } from '../src/models/profiles.js';
import { carrierBaseFor } from '../src/core/carrier.js';
import { normalizeSnapshot, snapshotHref, decodeSnapshot, snapshotFrequencyPayload, snapshotFromFrequency } from '../src/core/session-snapshot.js';
import { sanitizeSession, sanitizeFavorites } from '../src/core/session-store.js';

const additions = [
  ['especial-111', 111, 4],
  ['especial-174', 174, 3],
  ['especial-285', 285, 10],
  ['especial-432', 432, 2],
];
const legacy = [
  ['schumann', 190, 7.83], ['gateway', 200, 4], ['hemisync', 210, 5.5], ['schumann-armonico', 190, 14.3],
  ['solfeggio396', 396, 3.5], ['solfeggio417', 417, 4.5], ['solfeggio528', 528, 8],
  ['solfeggio639', 639, 9], ['solfeggio741', 741, 13], ['solfeggio852', 852, 4.5], ['solfeggio963', 963, 4],
];

test('Specials preserve existing Premium statuses and default frequencies', () => {
  assert.deepEqual(PROFILES.filter(p => p.premiumOnly).map(p => p.id), [...legacy, ...additions, ['especial-3737']].map(x => x[0]));
  for (const [id, base, beat] of [...legacy, ...additions]) {
    const p = getProfileById(id);
    assert.equal(p.id, id);
    assert.equal(p.premiumOnly, true);
    assert.equal(p.custom, undefined);
    assert.equal(p.base, base);
    assert.equal(p.beat, beat);
    assert.equal(p.stimulus.modulation, 'sine');
  }
  assert.equal(PROFILES[0].id, 'meditacion');
  assert.equal(getProfileById('aprendizaje').beat, 40);
  assert.equal(getProfileById('aprendizaje').premiumOnly, undefined);
  assert.equal(getProfileById('personalizado').custom, true);
});

test('new profiles are unique, categorized in Especiales, with existing icon and explicit carrier/difference', () => {
  assert.equal(new Set(PROFILES.map(p => p.id)).size, PROFILES.length);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const specialList = main.match(/id: 'especiales'.*?stateIds: \[(.*?)\]/)?.[1] || '';
  const ids = [...specialList.matchAll(/'([^']+)'/g)].map(match => match[1]);
  const signatures = PROFILES.filter(p => !p.custom).map(p => `${p.base}/${p.beat}`);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(signatures).size, signatures.length);
  for (const [id, base, beat] of additions) {
    const p = getProfileById(id);
    assert.ok(ids.includes(id));
    assert.ok(main.includes(`'${p.iconKey}': icon(`));
    assert.ok(p.name.includes(`${base} Hz`));
    assert.ok(p.desc.includes(`Base `) && p.desc.includes(`${beat} Hz`));
    assert.equal(p.neuralHypothesis.evidenceLevel, 'No concluyente');
    assert.equal(carrierBaseFor('estandar', base, 220), base);
    assert.equal(carrierBaseFor('solfeggio', base, 220), +(base * 528 / 432).toFixed(1));
    assert.equal(carrierBaseFor('estandar220', base, 220), 220);
  }
});

test('new presets survive local restoration and exact fixed session save/share without autoplay', () => {
  for (const [id, base, beat] of additions) {
    const p = getProfileById(id);
    const record = { state: id, volume: .4, goal: 'especiales', timer: 5, wave: 'sine', ambient: ['lluvia', 'oceano'] };
    assert.deepEqual(sanitizeSession(record), record);
    assert.deepEqual(sanitizeFavorites([id]), [id]);
    const snapshot = { state: id, name: p.name, base, beat, duration: 300, wave: 'sine', condition: 'binaural',
      volume: .4, ambient: ['lluvia', 'oceano'], ambientVolume: .25, layerVolumes: { lluvia: .2, oceano: .3 } };
    const url = new URL(snapshotHref(snapshot, { absolute: true }));
    assert.equal(url.searchParams.has('autostart'), false);
    assert.deepEqual(decodeSnapshot(url.searchParams.get('session')), normalizeSnapshot(snapshot));
    const payload = snapshotFrequencyPayload(snapshot, p.name);
    assert.equal(payload.carrier_frequency, base);
    assert.equal(payload.beat_frequency, beat);
    assert.deepEqual(snapshotFromFrequency(payload), normalizeSnapshot(snapshot));
  }
});


test('homepage catalog counts match actual free and total profiles', () => {
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const free = PROFILES.filter(p => !p.custom && !p.premiumOnly).length;
  assert.ok(home.includes(`${free} presets gratis`));
  assert.ok(home.includes(`${PROFILES.length} estados de frecuencia`));
});
