import test from 'node:test';
import assert from 'node:assert/strict';
import { nativeUpdatePromptLanguage } from '../src/core/native-update-gate.js';
const idle = {playing:false,sessionStarted:false,routine:false,jam:false,hidden:false,listening:false,overlay:false,language:'es'};
test('native banner query refuses every busy or hidden state, including paused and joined Jam', () => {
  for (const flag of ['playing','sessionStarted','routine','jam','hidden','listening','overlay']) {
    assert.equal(nativeUpdatePromptLanguage({...idle,[flag]:true}),null,flag);
  }
});
test('idle query returns presentation language and never an arbitrary value', () => {
  assert.equal(nativeUpdatePromptLanguage(idle),'es');
  for (const language of ['es','en','pt','fr','de','it']) assert.equal(nativeUpdatePromptLanguage({...idle,language}),language);
  assert.equal(nativeUpdatePromptLanguage({...idle,language:'unknown'}),null);
});
