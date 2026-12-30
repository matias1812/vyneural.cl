import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_KEY, normalizeLanguage, detectLanguage, getLanguagePreference, getLanguage, setLanguage, onLanguageChange, tr } from '../src/core/language.js';
import { knownTranslation, staticText } from '../src/core/language-catalog.js';
import { PROFILES } from '../src/models/profiles.js';
import { profileTitle, profileDescription } from '../src/core/preset-language.js';
import { BREATHING_PROTOCOLS, breathingPhase } from '../src/core/breathing.js';
import { breathingTitle, breathingPhaseLabel, breathingPhaseHint, translatedProtocolRhythm } from '../src/core/breathing-language.js';

test('local preference is allowlisted and translates only requested UI strings',()=>{
  assert.equal(normalizeLanguage('de'),'de');
  setLanguage('es');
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
  assert.equal(knownTranslation('43 estados de frecuencia'),'43 frequency states');
  setLanguage('es');
  assert.equal(staticText('Generador'),'Generador');
  assert.deepEqual(seen,['en','es']);
  off();delete globalThis.localStorage;
});
test('all profile presentation keys are available, original data remains exact',()=>{
  const original=JSON.stringify(PROFILES);
  setLanguage('en');
  assert.equal(PROFILES.length,43);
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
  assert.equal(breathingTitle(BREATHING_PROTOCOLS.find(p=>p.id==='brief-hold')),'Quiet pause');
  const phase=breathingPhase('brief-hold',4500);
  assert.equal(phase.id,'hold');
  assert.equal(phase.remaining,2);
  assert.equal(breathingPhaseLabel(phase),'Hold');
  assert.equal(JSON.stringify(BREATHING_PROTOCOLS),original);
  setLanguage('es');assert.equal(breathingPhaseLabel(phase),'Mantén');
});

test('all fourteen breathing choices have distinct bilingual titles and exact phase timing labels',()=>{
  const english = ['Gentle pulse','Balance','Serenity','Steady calm','Gentle wave','Quiet pause','Cadence','Classic box','Breeze','Flow','Tide','Horizon','Descent','Gentle box'];
  const spanish = ['Pulso suave','Equilibrio','Serenidad','Calma sostenida','Ola serena','Pausa tranquila','Cadencia','Cuadrada clásica','Brisa','Flujo','Marea','Horizonte','Descenso','Cuadrada suave'];
  for (const [language,names,inhale,exhale] of [['es',spanish,'Inhala','Exhala'],['en',english,'Inhale','Exhale']]) {
    setLanguage(language);
    const titles=BREATHING_PROTOCOLS.map(breathingTitle);
    assert.deepEqual(titles,names);
    assert.equal(new Set(titles).size,14);
    for (const p of BREATHING_PROTOCOLS) {
      const rhythm=translatedProtocolRhythm(p);
      assert.ok(rhythm.startsWith(inhale));
      assert.ok(rhythm.includes(exhale));
      assert.deepEqual([...rhythm.matchAll(/(\d+) s/g)].map(m=>Number(m[1])),p.phases.map(q=>q.seconds));
    }
    const hold=breathingPhase('soft-box-3',3000);
    assert.match(breathingPhaseHint(hold),language==='es'?/cómodo; respira/:/comfortable; breathe/);
  }
  setLanguage('es');
});


test('automatic resolution handles locale priorities, regions and unknown values',()=>{
  assert.equal(detectLanguage({languages:['ja-JP','pt-BR','en-US']}),'pt');
  assert.equal(detectLanguage({languages:['zh-Hans'],language:'fr-CA'}),'fr');
  assert.equal(detectLanguage({language:'it-IT'}),'it');
  assert.equal(detectLanguage({languages:['xx','ja-JP']}),'es');
  for(const [locale,home] of [['pt','Início'],['fr','Accueil'],['de','Startseite'],['it','Home']]){
    setLanguage(locale);
    assert.equal(getLanguagePreference(),locale);
    assert.equal(tr('Inicio','Home'),home);
    assert.equal(tr('Texto original','Unknown phrase'),'Texto original');
    assert.equal(new Set(BREATHING_PROTOCOLS.map(breathingTitle)).size,14);
  }
  setLanguage('auto');
  assert.equal(getLanguagePreference(),'auto');
  assert.equal(getLanguage(),detectLanguage());
  setLanguage('es');
});

test('public article catalog is lazy, reusable, and preserves core labels',async()=>{
  const {loadPublicTranslations}=await import('../src/core/language-catalog.js');
  const {PUBLIC_TRANSLATIONS}=await import('../src/core/language-public-catalog.js');
  const article=PUBLIC_TRANSLATIONS.find(([key,value])=>key.length>60&&!knownTranslation(key)&&Boolean(value));
  assert.ok(article,'a long-form public article is not loaded on the core route');
  const home=knownTranslation('Inicio');
  const pending=loadPublicTranslations();
  assert.equal(loadPublicTranslations(),pending);
  await pending;
  assert.equal(knownTranslation(article[0]),article[1]);
  assert.equal(knownTranslation('Inicio'),home);
});
