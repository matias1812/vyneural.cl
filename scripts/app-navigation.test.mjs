import test from 'node:test';
import assert from 'node:assert/strict';
import { hasAppNavigation, appMenuActions, appHref, appTabForPath, APP_TABS } from '../src/ui/app-navigation-model.js';

test('actual shell detection ignores Android UA and PWA', () => {
  assert.equal(hasAppNavigation({ protocol: 'https:', pathname: '/', userAgent: 'Android' }), false);
  assert.equal(hasAppNavigation({ protocol: 'https:', pathname: '/', standalone: true }), false);
  assert.equal(hasAppNavigation({ protocol: 'https:', pathname: '/', bridge: {} }), false);
  assert.equal(hasAppNavigation({ protocol: 'https:', pathname: '/', bridge: { postMessage() {} } }), true);
  assert.equal(hasAppNavigation({ protocol: 'file:', pathname: '/android_asset/bineural/index.html' }), true);
  assert.equal(hasAppNavigation({ protocol: 'file:', pathname: '/Downloads/index.html' }), false);
});

test('all native routes are bundled relative files; tab indicates only exact home, routine, profile', () => {
  const base = new URL('file:///android_asset/bineural/index.html');
  for (const tab of APP_TABS) {
    const url = new URL(appHref(tab.file), base);
    assert.equal(url.protocol, 'file:');
    assert.equal(url.pathname, '/android_asset/bineural/' + tab.file);
    assert.equal(appTabForPath(url.pathname), tab.id);
  }
  assert.equal(appTabForPath('/'), 'home');
  assert.equal(appTabForPath('/cuenta'), 'profile');
  assert.equal(appTabForPath('/admin.html'), null);
  assert.equal(appTabForPath('/premium'), null);
  assert.equal(new URL(appHref('preguntas-frecuentes.html'), base).href,
    'file:///android_asset/bineural/preguntas-frecuentes.html');
});

test('native hamburger exact items and strict authorization', () => {
  assert.deepEqual(appMenuActions({loggedIn: false,isAdmin: false}), ['permissions','faq']);
  assert.deepEqual(appMenuActions({loggedIn: false,isAdmin: true}), ['permissions','faq']);
  assert.deepEqual(appMenuActions({loggedIn: true,isAdmin: false}), ['permissions','faq','logout']);
  assert.deepEqual(appMenuActions({loggedIn: true,isAdmin: 'true'}), ['permissions','faq','logout']);
  assert.deepEqual(appMenuActions({loggedIn: true,isAdmin: true}), ['admin','permissions','faq','logout']);
});
