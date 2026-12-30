// Local presentation preference only. No network, tracking, or account data.
import { additionalTranslation } from './language-expanded-catalog.js';
export const LANGUAGE_KEY = 'vyneural-ui-language-v1';
export const SUPPORTED_LANGUAGES = Object.freeze(['es','en','pt','fr','de','it']);
const supported = value => {
  const tag = typeof value === 'string' ? value.trim().toLowerCase().replace(/_/g,'-').split('-')[0] : '';
  return SUPPORTED_LANGUAGES.includes(tag) ? tag : null;
};
export const normalizeLanguage = value => supported(value) || 'es';
export function detectLanguage(source = typeof navigator !== 'undefined' ? navigator : {}) {
  for (const value of [...(Array.isArray(source.languages) ? source.languages : []), source.language]) {
    const locale = supported(value);
    if (locale) return locale;
  }
  return 'es';
}
const normalizePreference = value => supported(value) || 'auto';
function readPreference() {
  try { return normalizePreference(localStorage.getItem(LANGUAGE_KEY)); }
  catch { return 'auto'; }
}
let preference = readPreference();
let language = preference === 'auto' ? detectLanguage() : preference;
const listeners = new Set();
export function getLanguage() { return language; }
export function getLanguagePreference() { return preference; }
export function translateText(spanish, english, locale = language, variants) {
  if (locale === 'es') return spanish;
  if (locale === 'en') return english ?? spanish;
  return variants?.[locale] ?? additionalTranslation(english,locale) ?? spanish;
}
export function tr(spanish, english, variants) { return translateText(spanish, english, language, variants); }
export function onLanguageChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function applyLanguage(value) {
  const nextPreference = normalizePreference(value);
  const next = nextPreference === 'auto' ? detectLanguage() : nextPreference;
  if (next === language && nextPreference === preference) return;
  preference = nextPreference;
  language = next;
  for (const listener of listeners) {
    try { listener(language); } catch (err) { console.error('Language update failed', err); }
  }
}
export function setLanguage(value) {
  const next = normalizePreference(value);
  try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* in-memory */ }
  applyLanguage(next);
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === LANGUAGE_KEY || e.key === null) applyLanguage(readPreference());
  });
  window.addEventListener('languagechange', () => { if (preference === 'auto') applyLanguage('auto'); });
}
