// Local presentation preference only. No network, tracking, or account data.
export const LANGUAGE_KEY = 'vyneural-ui-language-v1';
export function normalizeLanguage(value) { return value === 'en' ? 'en' : 'es'; }
function readLanguage() {
  try { return normalizeLanguage(localStorage.getItem(LANGUAGE_KEY)); }
  catch { return 'es'; }
}
let language = readLanguage();
const listeners = new Set();
export function getLanguage() { return language; }
export function tr(spanish, english) { return language === 'en' ? english : spanish; }
export function onLanguageChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function applyLanguage(value) {
  const next = normalizeLanguage(value);
  if (next === language) return;
  language = next;
  for (const listener of listeners) {
    try { listener(language); } catch (err) { console.error('Language update failed', err); }
  }
}
export function setLanguage(value) {
  const next = normalizeLanguage(value);
  try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* in-memory until the next visit */ }
  applyLanguage(next);
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === LANGUAGE_KEY || e.key === null) applyLanguage(readLanguage());
  });
}
