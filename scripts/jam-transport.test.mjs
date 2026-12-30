import assert from 'node:assert/strict';
import test from 'node:test';
import {jamTimeline,jamClockOffset} from '../src/core/jam-transport.js';
const state={snapshot:{duration:60,breathing:'long-exhale'},start_at_ms:2000,pause_at_ms:9000,expires_at_ms:100000,elapsed_at_start:5};
test('schedule holds before start, starts at deadline and pauses at exact server time',()=>{
 assert.deepEqual(jamTimeline(state,1999),{playing:false,elapsed:5,next:2000});
 assert.deepEqual(jamTimeline(state,2000),{playing:true,elapsed:5,next:9000});
 assert.deepEqual(jamTimeline(state,9000),{playing:false,elapsed:12,next:100000});
});
test('expiry and duration end prevent continued sound',()=>{
 assert.equal(jamTimeline(state,100000).playing,false);
 const finite={...state,pause_at_ms:null,elapsed_at_start:59}; assert.equal(jamTimeline(finite,3000).playing,false); assert.equal(jamTimeline(finite,3000).elapsed,60);
});
test('clock offset uses request midpoint',()=>assert.equal(jamClockOffset(10000,90,110),9900));
