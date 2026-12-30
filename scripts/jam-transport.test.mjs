import assert from 'node:assert/strict';
import test from 'node:test';
import {jamTimeline,jamClockOffset,jamSessionAt} from '../src/core/jam-transport.js';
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

test('pending revision switches settings and playback anchor at same server instant',()=>{
 const current={snapshot:{duration:60,base:200},start_at_ms:2000,pause_at_ms:null,expires_at_ms:100000,elapsed_at_start:0,config_revision:0,
 pending_config:{revision:1,effective_at_ms:5000,snapshot:{duration:90,base:300},elapsed_at_start:3,start_at_ms:5000,pause_at_ms:null}};
 let old=jamSessionAt(current,4999);
 assert.equal(old.configRevision,0);assert.equal(old.snapshot.base,200);assert.equal(old.next,5000);
 let at=jamSessionAt(current,5000);
 assert.equal(at.configRevision,1);assert.equal(at.snapshot.base,300);assert.equal(at.elapsed,3);assert.equal(at.playing,true);
 let later=jamSessionAt(current,8000);
 assert.equal(later.elapsed,6);assert.equal(later.configRevision,1);
});
test('pending paused or exhausted config never starts audio',()=>{
 const paused={snapshot:{duration:120},start_at_ms:null,pause_at_ms:null,expires_at_ms:10000,elapsed_at_start:10,config_revision:0,
 pending_config:{revision:1,effective_at_ms:2000,snapshot:{duration:5},elapsed_at_start:5,start_at_ms:null,pause_at_ms:null}};
 assert.equal(jamSessionAt(paused,1999).playing,false);
 assert.deepEqual(jamSessionAt(paused,2000),{playing:false,elapsed:5,next:10000,snapshot:{duration:5},configRevision:1});
});
