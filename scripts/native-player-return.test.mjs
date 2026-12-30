import test from 'node:test';
import assert from 'node:assert/strict';
import { keepNativePlayerReachable } from '../src/platform/native-player-return.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(predicate) {
  const start = performance.now();
  while (!predicate() && performance.now() - start < 3000) await wait(25);
  assert.ok(predicate());
}

test('native exit corrects late layout loss then respects deliberate input', async () => {
  const oldWindow = globalThis.window, oldDocument = globalThis.document;
  const win = new EventTarget(), doc = new EventTarget();
  const child = {};
  let hit = false, scrolls = 0, eligible = true;
  doc.hidden = false;
  doc.elementFromPoint = () => hit ? child : null;
  const control = {
    isConnected: true,
    getBoundingClientRect: () => ({ x: 10, y: 10, width: 44, height: 44 }),
    contains: node => node === child,
    scrollIntoView: options => {
      assert.deepEqual(options, { block: 'center', inline: 'nearest', behavior: 'instant' });
      scrolls++; hit = true;
    },
  };
  globalThis.window = win;
  globalThis.document = doc;
  let cancel;
  try {
    cancel = keepNativePlayerReachable(control, () => eligible);
    await until(() => scrolls === 1);
    await wait(160);
    assert.equal(scrolls, 1, 'already reachable: no repeated scroll');
    hit = false;
    await until(() => scrolls === 2);
    win.dispatchEvent(new Event('wheel'));
    hit = false;
    await wait(220);
    assert.equal(scrolls, 2, 'user input: no snap-back');
    cancel();
    eligible = false;
    cancel = keepNativePlayerReachable(control, () => eligible);
    await wait(150);
    assert.equal(scrolls, 2, 'new fullscreen or overlay: no scroll');
  } finally {
    cancel?.();
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
  }
});
