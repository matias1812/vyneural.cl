import { getLanguage, getLanguagePreference, setLanguage, onLanguageChange, tr, translateText } from '../core/language.js';
import { knownTranslation, loadPublicTranslations } from '../core/language-catalog.js';
import './language-ui.css';
import './select-theme.css';
import './select-theme.js';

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
  const next = translateText(original, english);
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
      if(getLanguage()!=='es')el.setAttribute('lang',next===original?'es':getLanguage());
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
    if (!node.data.trim() || capturedText.has(node) || !eligible(node.parentElement)) continue;
    const translated = knownTranslation(node.data);
    if (!translated) {
      // Untouched original Spanish prose is explicitly marked, not silently presented as translated.
      const el=node.parentElement;
      if(el.children.length===0 && /\p{L}/u.test(node.data) && !el.hasAttribute('lang')) el.setAttribute('lang','es');
      continue;
    }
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
  if (getLanguage()!=='es') for (let i=start;i<entries.length;i++) applyEntry(entries[i]);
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
  if (header?.querySelector('.vy-language-toggle[data-ready]')) return;
  const page = currentPage(location.pathname);
  for (const root of document.querySelectorAll('.site-nav, .site-footer, .skip-link')) captureTrustedLabels(root);
  const pageContent=document.querySelector('main') || document.querySelector('.wrap');
  if (CORE.has(page)) captureTrustedLabels(pageContent);
  else if (PUBLIC.has(page)) {
    // Only an information page needs the full article catalog. Capture the
    // authored article once it is ready, in whatever locale is active then.
    loadPublicTranslations().then(()=>captureTrustedLabels(pageContent))
      .catch(()=>captureTrustedLabels(pageContent));
  }
  if (page === 'index') {
    for (const selector of ['#loader','#quickstart','#history-modal','#permissions-modal','#summary-modal','#pending-modal','#lamp-color-dialog','#experiment-modal','#alarm-modal']) {
      captureTrustedLabels(document.querySelector(selector));
    }
  }
  // Capture the authored privacy notice in both languages, without touching
  // consent choices, telemetry or policy links.
  captureTrustedLabels(document.getElementById('vyn-consent-banner'));
  if (!header) return;
  const toggle = header.querySelector('.vy-language-toggle') || document.createElement('select');
  toggle.dataset.ready='';
  toggle.replaceChildren();
  toggle.className = 'vy-language-toggle';
  toggle.setAttribute('data-i18n-skip','');
  const options = [['auto','Auto'],['es','Español'],['en','English'],['pt','Português'],['fr','Français'],['de','Deutsch'],['it','Italiano']];
  for(const [code,label] of options){
    const option=document.createElement('option');
    option.value=code;
    option.textContent=label;
    if(code!=='auto')option.lang=code;
    toggle.append(option);
  }
  if (!toggle.isConnected) header.querySelector('.site-brand')?.insertAdjacentElement('afterend',toggle);
  if (!toggle.isConnected) header.append(toggle);
  const note = document.createElement('p');
  note.className = 'vy-language-note';
  header.insertAdjacentElement('afterend',note);
  const originalTitle = document.title;
  const titleMap = {
    index:['Vyneural · Ondas binaurales','Vyneural · Binaural beats',{pt:'Vyneural · Batimentos binaurais',fr:'Vyneural · Battements binauraux',de:'Vyneural · Binaurale Beats',it:'Vyneural · Battiti binaurali'}],
    cuenta:['Mi cuenta | Vyneural','My account | Vyneural',{pt:'Minha conta | Vyneural',fr:'Mon compte | Vyneural',de:'Mein Konto | Vyneural',it:'Il mio account | Vyneural'}],
    rutina:['Mi rutina | Vyneural','My routine | Vyneural',{pt:'Minha rotina | Vyneural',fr:'Ma routine | Vyneural',de:'Meine Routine | Vyneural',it:'La mia routine | Vyneural'}],
  };
  if(!CORE.has(page)&&!PUBLIC.has(page))document.querySelector('main, .wrap')?.setAttribute('lang','es');
  const paint = () => {
    const active=getLanguage();
    document.documentElement.lang=active;
    document.documentElement.dataset.uiLanguage = active;
    toggle.value=getLanguagePreference();
    toggle.dataset.active=active;
    const autoOption=toggle.options[0];
    autoOption.textContent='Auto · '+active.toUpperCase();
    autoOption.setAttribute('aria-label',tr('Automático','Automatic')+' · '+active.toUpperCase());
    autoOption.lang=active;
    toggle.setAttribute('aria-label',tr('Idioma','Language'));
    toggle.setAttribute('title',tr('Idioma','Language'));
    note.lang=active;
    note.textContent=tr('Algunos detalles y textos legales originales permanecen en español.','Some details and legal originals remain in Spanish.');
    note.hidden=active==='es';
    document.title=active==='es'?originalTitle:(titleMap[page]?tr(...titleMap[page]):originalTitle);
  };
  toggle.addEventListener('change',()=>setLanguage(toggle.value));
  onLanguageChange(paint);
  paint();
}
