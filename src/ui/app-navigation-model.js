// Navigation rules shared by the native shell and its auth menu.
// Android user-agent alone is deliberately not a native-shell signal.
import { detectNativeBridge } from '../platform/native-bridge.js';

export function hasAppNavigation(env) {
  const address = env || (typeof location !== 'undefined' ? location : {});
  const bridge = env ? detectNativeBridge({ bridge: env.bridge ?? null }) : detectNativeBridge();
  return !!bridge || (address.protocol === 'file:' &&
    /^\/android_asset\/bineural\//.test(address.pathname || ''));
}

export const APP_TABS = Object.freeze([
  { id: 'home', label: 'Inicio', file: 'index.html' },
  { id: 'routine', label: 'Rutina', file: 'rutina.html' },
  { id: 'profile', label: 'Perfil', file: 'cuenta.html' },
]);

export function appHref(file) {
  // Fixed, bundled filenames; avoid a web URL or an absolute file:/// path.
  return './' + file;
}

export function appTabForPath(pathname) {
  const file = String(pathname || '/').replace(/\/+$/, '').split('/').pop();
  if (!file || file === 'index' || file === 'index.html') return 'home';
  return APP_TABS.find(tab => file === tab.file || file === tab.file.replace(/\.html$/, ''))?.id || null;
}

export function appMenuActions({ loggedIn, isAdmin }) {
  return [
    ...(loggedIn && isAdmin === true ? ['admin'] : []),
    'permissions',
    'faq',
    ...(loggedIn ? ['logout'] : []),
  ];
}
