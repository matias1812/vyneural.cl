import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceReviewPreference, normalizeReviewPreference, publicReviewPayload, REVIEW_COOLDOWN_MS, PLAY_REVIEW_URL } from '../src/core/app-review.js';
const now = 1800000000000;
const next = (state, seconds, time = now, native = true) => advanceReviewPreference(state, { elapsedSeconds: seconds, now: time, native });
test('native only, two meaningful completed sessions', () => {
  assert.equal(next(null, 120, now, false).state.count, 0);
  assert.equal(next(null, 119).state.count, 0);
  assert.equal(next(null, Infinity).state.count, 0);
  const first = next(null, 120);
  assert.equal(first.show, false);
  assert.equal(first.state.count, 1);
  const second = next(first.state, 300);
  assert.equal(second.show, true);
  assert.equal(second.state.lastShown, now);
});
test('cooldown and finished preference, including clock rollback', () => {
  const initial = { count: 2, lastShown: now, finished: false };
  assert.equal(next(initial, 300, now + REVIEW_COOLDOWN_MS - 1).show, false);
  assert.equal(next(initial, 300, now - 1000).show, false);
  assert.equal(next(initial, 300, now + REVIEW_COOLDOWN_MS).show, true);
  assert.equal(next({...initial, finished: true}, 300, now + REVIEW_COOLDOWN_MS).show, false);
  assert.deepEqual(normalizeReviewPreference({count: 999, lastShown: -1, finished: 1}), {count:2,lastShown:0,finished:false});
});
test('all ratings use the same informed-consent and verification rules', () => {
  for (let rating=1; rating<=5; rating++) {
    assert.deepEqual(publicReviewPayload({rating,content:' crítica honesta ',consent:true,verified:true}),{rating,content:'crítica honesta'});
    assert.equal(publicReviewPayload({rating,content:' opinión ',consent:false,verified:true}),null);
    assert.equal(publicReviewPayload({rating,content:' opinión ',consent:true,verified:false}),null);
  }
  for (const rating of [0,6,NaN,1.5,'5']) assert.equal(publicReviewPayload({rating,content:'opinión',consent:true,verified:true}),null);
  for (const content of ['  a  ','   ','x'.repeat(1001),null]) assert.equal(publicReviewPayload({rating:5,content,consent:true,verified:true}),null);
  assert.equal(PLAY_REVIEW_URL,'https://play.google.com/store/apps/details?id=com.vyneural.bineural');
});
