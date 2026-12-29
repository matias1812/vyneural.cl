import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_KEY, normalizeLanguage, getLanguage, setLanguage, onLanguageChange, tr } from '../src/core/language.js';
import { knownTranslation, staticText } from '../src/core/language-catalog.js';
import { PROFILES } from '../src/models/profiles.js';
import { profileTitle, profileDescription } from '../src/core/preset-language.js';
import { BREATHING_PROTOCOLS, breathingPhase } from '../src/core/breathing.js';
import { breathingTitle, breathingPhaseLabel } from '../src/core/breathing-language.js';

test('local preference is allowlisted and translates only requested UI strings',()=>{
  assert.equal(normalizeLanguage('de'),'es');
  assert.equal(normalizeLanguage(null),'es');
  const storage=new Map();
  globalThis.localStorage={setItem:(key,value)=>storage.set(key,value)};
  const seen=[];const off=onLanguageChange(x=>seen.push(x));
  setLanguage('en');
  assert.equal(storage.get(LANGUAGE_KEY),'en');
  assert.equal(getLanguage(),'en');
  assert.equal(tr('Inicio','Home'),'Home');
  assert.equal(staticText('  Generador\n'),'Generator');
  assert.equal(staticText('unknown user text'),'unknown user text');
  assert.equal(knownTranslation('42 estados de frecuencia'),'42 frequency states');
  setLanguage('es');
  assert.equal(staticText('Generador'),'Generador');
  assert.deepEqual(seen,['en','es']);
  off();delete globalThis.localStorage;
});
test('all profile presentation keys are available, original data remains exact',()=>{
  const original=JSON.stringify(PROFILES);
  setLanguage('en');
  assert.equal(PROFILES.length,42);
  for(const p of PROFILES){
    assert.equal(typeof profileTitle(p),'string');
    assert.ok(profileDescription(p).length>0);
  }
  assert.equal(profileTitle(PROFILES.find(p=>p.id==='especial-432')),'432 Hz · Rest');
  assert.equal(JSON.stringify(PROFILES),original);
  setLanguage('es');
  assert.equal(profileTitle(PROFILES.find(p=>p.id==='especial-432')),'432 Hz · Descanso');
});
test('breathing recipe and phase timing remain language-independent',()=>{
  const original=JSON.stringify(BREATHING_PROTOCOLS);
  setLanguage('en');
  assert.equal(breathingTitle(BREATHING_PROTOCOLS.find(p=>p.id==='brief-hold')),'Brief hold');
  const phase=breathingPhase('brief-hold',4500);
  assert.equal(phase.id,'hold');
  assert.equal(phase.remaining,2);
  assert.equal(breathingPhaseLabel(phase),'Hold');
  assert.equal(JSON.stringify(BREATHING_PROTOCOLS),original);
  setLanguage('es');assert.equal(breathingPhaseLabel(phase),'Mantén');
});
