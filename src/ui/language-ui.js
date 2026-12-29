import { getLanguage, setLanguage, onLanguageChange, tr } from '../core/language.js';
import { knownTranslation } from '../core/language-catalog.js';
import './language-ui.css';

// Each entry is a reference to initial, authored markup (or an explicitly
// passed trusted UI template). No MutationObserver, no scanning of user
// inputs, chat, comments, history, names, returned API data or arbitrary DOM.
const capturedText = new WeakSet();
const capturedAttributes = new WeakMap();
let entries = [];
const authoredLang = new WeakMap();
const excluded = 'script,style,svg,textarea,[contenteditable],#auth-nav-slot,.app-bottom-nav,.auth-menu-who,[data-i18n-skip]';
function eligible(el) {
  return el && !el.closest(excluded) &&
    !(el.closest('option') && !el.closest('option').hasAttribute('value'));
}
function addEntry(node, attribute, original, translated) {
  const match = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const english = attribute ? translated : match[1] + translated + match[3];
  if (english === original) return;
  entries.push({ node, attribute, original, english, last: original });
}
function applyEntry(entry) {
  const {node,attribute,original,english,last} = entry;
  if (!node.isConnected) return;
  const value = attribute ? node.getAttribute(attribute) : node.data;
  // The app may have replaced a static loading label or introduced user data.
  // Never overwrite a value other than the authored text or our last update.
  if (value !== last && value !== original) return;
  const next = getLanguage() === 'en' ? english : original;
  if (value !== next) {
    if (attribute) node.setAttribute(attribute,next);
    else node.data = next;
  }
  entry.last = next;
  if (!attribute) {
    const el=node.parentElement;
    // Mark short text-only translated elements for screen readers, never
    // relabel an entire mixed-language document or a user-supplied field.
    if(el && el.children.length===0 && [...el.childNodes].every(child=>child===node||!child.textContent.trim())){
      if(!authoredLang.has(el))authoredLang.set(el,el.getAttribute('lang'));
      if(getLanguage()==='en')el.setAttribute('lang','en');
      else if(authoredLang.get(el)===null)el.removeAttribute('lang');
      else el.setAttribute('lang',authoredLang.get(el));
    }
  }
}
function repaint() {
  entries=entries.filter(entry=>entry.node.isConnected);
  for (const e of entries) applyEntry(e);
}
onLanguageChange(repaint);

/** Capture authored static template only; caller must never pass user data. */
export function captureTrustedLabels(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const start = entries.length;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (capturedText.has(node) || !eligible(node.parentElement)) continue;
    const translated = knownTranslation(node.data);
    if (!translated) continue;
    capturedText.add(node);
    addEntry(node, null, node.data, translated);
  }
  for (const node of [root, ...root.querySelectorAll('[title],[aria-label],[placeholder]')]) {
    if (!eligible(node)) continue;
    let seen = capturedAttributes.get(node);
    if (!seen) { seen = new Set(); capturedAttributes.set(node,seen); }
    for (const attr of ['title','aria-label','placeholder']) {
      if (seen.has(attr) || !node.hasAttribute(attr)) continue;
      const original = node.getAttribute(attr);
      const translated = knownTranslation(original);
      if (!translated) continue;
      seen.add(attr);
      addEntry(node,attr,original,translated);
    }
  }
  for (let i=start;i<entries.length;i++) applyEntry(entries[i]);
}
export const currentPage = path => {
  const suffix = String(path || '/').replace(/\/+$/, '').split('/').pop();
  return suffix ? suffix.replace(/\.html$/,'') : 'index';
};
const CORE = new Set(['index','cuenta','rutina','premium']);
// Public info page translations are opted in only once their authored text
// is in the local catalog. Legal/contractual/medical pages remain Spanish.
const PUBLIC = new Set(['beneficios','sobre-nosotros','preguntas-frecuentes','estudiar','dormir','meditar','solfeggio','que-son-las-ondas-binaurales','como-usar','descargar','codigo-abierto','hoja-de-ruta']);
export function initLanguageUI() {
  const header = document.querySelector('.site-nav');
  if (header?.querySelector('.vy-language-toggle')) return;
  const page = currentPage(location.pathname);
  for (const root of document.querySelectorAll('.site-nav, .site-footer, .skip-link')) captureTrustedLabels(root);
  if (CORE.has(page) || PUBLIC.has(page)) captureTrustedLabels(document.querySelector('main') || document.querySelector('.wrap'));
  if (page === 'index') {
    for (const selector of ['#loader','#quickstart','#history-modal','#permissions-modal','#summary-modal','#pending-modal','#lamp-color-dialog','#experiment-modal','#alarm-modal']) {
      captureTrustedLabels(document.querySelector(selector));
    }
  }
  // Capture the authored privacy notice in both languages, without touching
  // consent choices, telemetry or policy links.
  captureTrustedLabels(document.getElementById('cookie-banner'));
  if (!header) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'vy-language-toggle';
  toggle.innerHTML = '<span data-lang="es">ES</span><span aria-hidden="true">/</span><span data-lang="en">EN</span>';
  header.querySelector('.site-brand')?.insertAdjacentElement('afterend',toggle);
  if (!toggle.isConnected) header.append(toggle);
  const note = document.createElement('p');
  note.className = 'vy-language-note';
  note.setAttribute('lang','en');
  note.textContent = 'English interface · Some details and legal originals remain in Spanish.';
  header.insertAdjacentElement('afterend',note);
  const paint = () => {
    const active=getLanguage();
    document.documentElement.dataset.uiLanguage = active;
    toggle.dataset.active=active;
    toggle.setAttribute('aria-label',tr('Cambiar a inglés (interfaz)', 'Switch to Spanish'));
    toggle.setAttribute('title',tr('Traducir interfaz al inglés', 'Switch to Spanish'));
    note.hidden=active!=='en';
  };
  toggle.addEventListener('click',()=>setLanguage(getLanguage()==='en'?'es':'en'));
  onLanguageChange(paint);
  paint();
}
