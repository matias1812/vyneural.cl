import test from 'node:test';
import assert from 'node:assert/strict';
import { canRollbackNewStart, createPlaybackStartFailureReporter, nativePlayRefused } from '../src/core/playback-start-reliability.js';

test('one failure per explicit attempt; no startup, pause, recovery, API or system event measurement', () => {
  const emitted = [];
  const emit = source => { emitted.push(source); return true; };
  for (const source of ['ui', 'ui-play', 'ui-repeat', 'keyboard']) {
    const report = createPlaybackStartFailureReporter(source, emit);
    assert.ok(report('audio_web'));
    assert.equal(report('audio_native'), false);
  }
  for (const source of ['api','lock-screen','page-reload-sync','background','recovery','pause','autostart',null]) {
    const report = createPlaybackStartFailureReporter(source, emit);
    assert.equal(report('audio_web'), false);
    assert.equal(report('audio_native'), false);
  }
  const report = createPlaybackStartFailureReporter('ui', emit);
  assert.equal(report('raw error'), false);
  assert.ok(report('audio_native'));
  assert.deepEqual(emitted,['audio_web','audio_web','audio_web','audio_web','audio_native']);
  assert.doesNotThrow(() => createPlaybackStartFailureReporter('ui', () => { throw Error('stats unavailable'); })('audio_web'));
});

test('only confirmed native pre-dispatch rejection; not pending, partial failure, unknown or OS interruption', () => {
  const cmd='START_BACKGROUND_AUDIO';
  for (const error of ['NOT_SUPPORTED','INVALID','DENIED']) assert.ok(nativePlayRefused({ok:false,error},cmd));
  for (const error of ['BRIDGE_ERROR','TIMEOUT','other']) assert.equal(nativePlayRefused({ok:false,error},cmd),false);
  assert.ok(nativePlayRefused({ok:true,response:JSON.stringify({command:cmd,status:'DENIED'})},cmd));
  assert.ok(nativePlayRefused({ok:true,response:{command:'RESUME_BACKGROUND_AUDIO',status:'DENIED'}},'RESUME_BACKGROUND_AUDIO'));
  for (const response of [undefined,null,'{broken','DENIED',{}, {status:'DENIED'}, {status:'DENIED',command:'PAUSE_BACKGROUND_AUDIO'}, {status:'OK',command:cmd}, {status:'BRIDGE_ERROR',command:cmd}, Promise.resolve({status:'DENIED',command:cmd})]) {
    assert.equal(nativePlayRefused({ok:true,pending:true,response},cmd),false);
  }
  assert.equal(nativePlayRefused({ok:false,error:'DENIED'},'PAUSE_BACKGROUND_AUDIO'),false);
});

test('rollback can only discard a fresh explicit attempt; existing paused sessions and autonomous paths stay intact', () => {
  assert.ok(canRollbackNewStart({source:'ui',wasPlaying:false,previousSessionStart:0}));
  assert.ok(canRollbackNewStart({source:'ui-repeat',wasPlaying:false,previousSessionStart:0}));
  assert.equal(canRollbackNewStart({source:'ui',wasPlaying:false,previousSessionStart:1234}),false);
  assert.equal(canRollbackNewStart({source:'ui',wasPlaying:true,previousSessionStart:0}),false);
  assert.equal(canRollbackNewStart({source:'api',wasPlaying:false,previousSessionStart:0}),false);
  assert.equal(canRollbackNewStart({source:'lock-screen',wasPlaying:false,previousSessionStart:0}),false);
});
