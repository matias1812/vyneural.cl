// View estimates, not eye-tracking: consented, visible, at least half in
// viewport and not covered by another dialog or sticky surface. Every use
// owns its observer; rerenders/expiry explicitly release stale elements.
import { enabled } from '../engagement.js';

const MODAL = 'dialog,[role="dialog"],[aria-modal="true"]';
const OPEN_MODAL = 'dialog[open],[role="dialog"]:not([hidden]):not(.hidden),[aria-modal="true"]:not([hidden]):not(.hidden)';

function rendered(node) {
  if (!node?.isConnected || !node.getClientRects().length || node.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
  for (let item = node; item; item = item.parentElement) {
    const style = getComputedStyle(item);
    if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) <= .01) return false;
  }
  return true;
}
function viewable(element, blockers) {
  if (!rendered(element) || blockers.some(dialog => !dialog.contains(element))) return false;
  const rect = element.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0)) return false;
  let hits = 0;
  for (const xpart of [.2, .5, .8]) {
    for (const ypart of [.2, .5, .8]) {
      const x = rect.left + rect.width * xpart;
      const y = rect.top + rect.height * ypart;
      if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) continue;
      const top = document.elementFromPoint(x, y);
      if (top === element || element.contains(top)) hits++;
    }
  }
  return hits >= 5;
}

export function watchVisibleOffer(elements, onVisible) {
  if (typeof IntersectionObserver !== 'function' || typeof document.elementFromPoint !== 'function' || !elements.length) return () => {};
  const ratios = new Map();
  let observer, mutations, frame, ended = false;
  const listeners = new AbortController();
  const canMeasure = () => !ended && enabled() && document.visibilityState === 'visible';
  const stop = () => {
    observer?.disconnect(); observer = null;
    mutations?.disconnect(); mutations = null;
    ratios.clear();
    if (frame != null) cancelAnimationFrame(frame);
    frame = null;
  };
  const dispose = () => { ended = true; stop(); listeners.abort(); };
  function evaluate() {
    frame = null;
    if (!observer || !canMeasure()) return;
    try {
      const blockers = Array.from(document.querySelectorAll(OPEN_MODAL)).filter(rendered);
      for (const element of elements) {
        if ((ratios.get(element) || 0) >= .5 && viewable(element, blockers) && onVisible() === true) {
          dispose();
          return;
        }
      }
    } catch { /* An unavailable metric must never block viewing or payment. */ }
  }
  function schedule() {
    if (!observer || frame != null || !canMeasure()) return;
    frame = requestAnimationFrame(evaluate);
  }
  function refresh() {
    if (!canMeasure()) { stop(); return; }
    if (!elements.some(e => e.isConnected)) { dispose(); return; }
    if (!observer) {
      try {
        const next = new IntersectionObserver(records => {
          if (observer !== next) return;
          for (const record of records) ratios.set(record.target, record.isIntersecting ? record.intersectionRatio : 0);
          schedule();
        }, { threshold: [0, .5] });
        observer = next;
        for (const element of elements) observer.observe(element);
        if (typeof MutationObserver === 'function') {
          const relevant = node => node.nodeType === 1 && (node.matches(MODAL) || node.querySelector(MODAL));
          mutations = new MutationObserver(records => {
            if (!elements.some(e => e.isConnected)) { dispose(); return; }
            if (records.some(r => {
              if (r.type === 'childList') return [...r.addedNodes, ...r.removedNodes].some(relevant);
              return r.target.id === 'vyn-consent-banner' || relevant(r.target) || elements.some(e => r.target.contains(e));
            })) schedule();
          });
          mutations.observe(document.body, { subtree: true, childList: true, attributes: true,
            attributeFilter: ['hidden','class','open','aria-hidden','inert'] });
        }
      } catch { stop(); return; }
    }
    schedule();
  }
  const options = { signal: listeners.signal };
  document.addEventListener('vyneural:cookie-consent-changed', refresh, options);
  document.addEventListener('visibilitychange', refresh, options);
  document.addEventListener('scroll', schedule, { ...options, capture: true, passive: true });
  document.addEventListener('transitionend', schedule, { ...options, capture: true });
  document.addEventListener('animationend', schedule, { ...options, capture: true });
  window.addEventListener('resize', schedule, { ...options, passive: true });
  window.addEventListener('pageshow', refresh, options);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === 'vyneural-cookie-consent-v2' || event.key === 'vyneural-cookie-consent-v3' || event.key === 'vyneural-cookie-consent-v5') refresh();
  }, options);
  refresh();
  return dispose;
}
