import test from 'node:test';
import assert from 'node:assert/strict';
import { FIXED_TONE_ID, FIXED_TONE_HZ, FIXED_TONE_SOURCE_GAIN, isFixedTone } from '../src/core/fixed-tone.js';
import { getProfileById } from '../src/models/profiles.js';
import { snapshotHref } from '../src/core/session-snapshot.js';

test('fixed 3737 Hz is Premium-only diotic sine and no medical claim',()=>{
 const p=getProfileById(FIXED_TONE_ID);
 assert.equal(p.base,FIXED_TONE_HZ);assert.equal(p.beat,0);assert.equal(p.stimulus.modulation,'sine');assert.equal(p.premiumOnly,true);assert.equal(p.fixedTone,true);assert.ok(FIXED_TONE_SOURCE_GAIN<=.06);
 assert.equal(isFixedTone(3737,0),true);assert.equal(isFixedTone(3737,1),false);assert.equal(isFixedTone(3736.9,0),false);
 assert.match(p.desc,/Sin efectos específicos demostrados/);
});
test('new fixed preset shares a gated catalog ID, not a free session nor autoplay',()=>{
 const url=new URL(snapshotHref({state:FIXED_TONE_ID,name:'3737',base:3737,beat:0,wave:'sine',condition:'pure-tone',duration:30},{absolute:true}));
 assert.equal(url.searchParams.get('state'),FIXED_TONE_ID);assert.equal(url.searchParams.has('session'),false);assert.equal(url.searchParams.has('autostart'),false);
 const ordinary=new URL(snapshotHref({state:'meditacion',name:'Meditation',base:210,beat:6,wave:'sine'},{absolute:true}));assert.equal(ordinary.searchParams.has('session'),true);
});
