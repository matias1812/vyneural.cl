import { APP_TABS, appHref, appTabForPath } from './app-navigation-model.js';
import './app-navigation.css';
import { onLanguageChange } from '../core/language.js';
import { staticText } from '../core/language-catalog.js';

const ICONS = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  routine: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5 2 2 4-4"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
};

export function closeAppMenu() {
  const menu = document.getElementById('site-links');
  const toggle = document.getElementById('nav-toggle');
  menu?.classList.remove('open');
  toggle?.setAttribute('aria-expanded', 'false');
  if (toggle) {
    toggle.textContent = '☰';
    toggle.setAttribute('aria-label', staticText('Abrir menú'));
  }
}

// Called only for the packaged Android shell. Account role-dependent
// contents are maintained by auth.js, not duplicated here.
export function initAppNavigation() {
  if (document.body.classList.contains('has-app-navigation')) return;
  const header = document.querySelector('.site-nav');
  const menu = document.getElementById('site-links');
  const toggle = document.getElementById('nav-toggle');
  if (!header || !menu || !toggle) return;

  document.documentElement.classList.add('in-app');
  document.body.classList.add('has-app-navigation');
  // The original web brand remains, but its link must stay in the bundled app.
  const brand = header.querySelector('.site-brand');
  if (brand) brand.href = appHref('index.html');
  // Remove public web links, preserving the auth-owned slot if already mounted.
  [...menu.children].filter(child => child.id !== 'auth-nav-slot').forEach(child => child.remove());
  menu.setAttribute('aria-label', staticText('Menú de la aplicación'));
  toggle.setAttribute('aria-controls', 'site-links');
  // The shared site listener toggles aria-expanded before this listener.
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-label', staticText(menu.classList.contains('open') ? 'Cerrar menú' : 'Abrir menú'));
  });

  const bar = document.createElement('nav');
  bar.className = 'app-bottom-nav';
  bar.setAttribute('aria-label', staticText('Navegación de la aplicación'));
  const active = appTabForPath(location.pathname);
  for (const tab of APP_TABS) {
    const link = document.createElement('a');
    link.className = 'app-bottom-tab';
    link.href = appHref(tab.file);
    link.setAttribute('aria-label', staticText(tab.label));
    link.title = staticText(tab.label);
    link.dataset.appTab = tab.id;
    if (tab.id === active) link.setAttribute('aria-current', 'page');
    link.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[tab.id]}</svg>`;
    bar.append(link);
  }
  document.body.append(bar);
  onLanguageChange(() => {
    menu.setAttribute('aria-label', staticText('Menú de la aplicación'));
    bar.setAttribute('aria-label', staticText('Navegación de la aplicación'));
    toggle.setAttribute('aria-label', staticText(menu.classList.contains('open') ? 'Cerrar menú' : 'Abrir menú'));
    for (const tab of APP_TABS) {
      const link=bar.querySelector(`[data-app-tab="${tab.id}"]`);
      link.setAttribute('aria-label',staticText(tab.label));
      link.title=staticText(tab.label);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      closeAppMenu();
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) closeAppMenu();
  });

  // During text entry the Android system keyboard should have all available
  // space. Range sliders, checkboxes, and ordinary buttons do not hide tabs.
  const updateInputFocus = () => {
    const el = document.activeElement;
    const typing = el?.matches?.('textarea, [contenteditable]:not([contenteditable="false"]), input:not([type]), input:is([type="text"],[type="email"],[type="password"],[type="search"],[type="url"],[type="tel"],[type="number"])');
    document.body.classList.toggle('app-nav-input-focus', !!typing && el.getClientRects().length > 0);
    if (typing) closeAppMenu();
  };
  document.addEventListener('focusin', updateInputFocus);
  document.addEventListener('focusout', () => setTimeout(updateInputFocus, 0));
  window.visualViewport?.addEventListener('resize', updateInputFocus);
}
