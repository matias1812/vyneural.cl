// Best-effort geometric visibility: 50% intersection and a majority of
// sampled button points hit the button itself (rather than a sticky bar or
// overlay). Not eye tracking or proof a person actually saw/read the invitation.
import { accountInviteMeasurementEnabled, accountSignal } from '../engagement.js';

const MODAL = 'dialog,[role="dialog"],[aria-modal="true"]';
const ACTIVE_MODAL = 'dialog[open],[role="dialog"]:not([hidden]):not(.hidden),[aria-modal="true"]:not([hidden]):not(.hidden)';

function visiblyRendered(element) {
  if (!element?.isConnected || !element.getClientRects().length) return false;
  for (let node = element; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) <= .01) return false;
  }
  return true;
}

function isViewable(button, blockers) {
  if (button.disabled || !visiblyRendered(button) || button.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
  // A summary's own CTA is allowed inside that modal; background invitations
  // cannot count under an open auth/quickstart/other modal even if its geometry
  // still intersects the viewport.
  if (blockers.some(modal => !modal.contains(button))) return false;
  const rect = button.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  let hits = 0;
  for (const fx of [.2, .5, .8]) {
    for (const fy of [.2, .5, .8]) {
      const x = rect.left + rect.width * fx;
      const y = rect.top + rect.height * fy;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const top = document.elementFromPoint(x, y);
      if (top && (top === button || button.contains(top))) hits++;
    }
  }
  return hits >= 5;
}

export function wireInviteImpressions(placements) {
  // No substitute measurement on old browsers. Explicit CTA clicks still
  // work and are separately recorded by account-invite.js.
  if (typeof IntersectionObserver !== 'function' || typeof document.elementFromPoint !== 'function') {
    return { refresh() {} };
  }
  const entries = placements.map(({ host, source }) => ({ button: host.querySelector('[data-account-signup]'), source }))
    .filter(({ button }) => button);
  const seen = new Set(); // placement names, memory only, per document
  const ratios = new Map();
  let observer = null;
  let mutations = null;
  let frame = null;
  // No persistent visit ID or newly generated identifier is needed to dedup
  // the impressions. The existing engagement queue only runs after consent.
  function stop() {
    observer?.disconnect();
    observer = null;
    mutations?.disconnect();
    mutations = null;
    ratios.clear();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  function evaluate() {
    frame = null;
    if (!observer || !accountInviteMeasurementEnabled()) return;
    try {
      const blockers = Array.from(document.querySelectorAll(ACTIVE_MODAL)).filter(visiblyRendered);
      for (const { button, source } of entries) {
        if (seen.has(source) || (ratios.get(button) || 0) < .5 || !isViewable(button, blockers)) continue;
        if (accountSignal('signup_invite_shown', source)) {
          seen.add(source);
          observer.unobserve(button);
          ratios.delete(button);
        }
      }
      if (seen.size === entries.length) stop();
    } catch { /* An impression must never compromise the product. */ }
  }
  function schedule() {
    if (!observer || frame !== null || !accountInviteMeasurementEnabled()) return;
    // Let the same-tick update to consent banner / modal visibility settle.
    frame = requestAnimationFrame(evaluate);
  }
  function mayAffectView(record) {
    const target = record.target;
    const hasModal = node => node.nodeType === 1 && (node.matches(MODAL) || node.querySelector(MODAL));
    if (record.type === 'childList') {
      return [...record.addedNodes, ...record.removedNodes].some(hasModal);
    }
    return target.nodeType === 1 && (
      target.id === 'vyn-consent-banner' || target.matches(MODAL) || target.querySelector(MODAL) ||
      entries.some(({ button }) => target === button || target.contains(button))
    );
  }
  function refresh() {
    if (!accountInviteMeasurementEnabled() || seen.size === entries.length) {
      stop();
      return;
    }
    if (!observer) {
      try {
        const fresh = new IntersectionObserver(records => {
          if (observer !== fresh) return;
          for (const record of records) ratios.set(record.target, record.isIntersecting ? record.intersectionRatio : 0);
          schedule();
        }, { threshold: [0, .5] });
        observer = fresh;
        for (const { button, source } of entries) if (!seen.has(source)) observer.observe(button);
        if (typeof MutationObserver === 'function') {
          mutations = new MutationObserver(records => {
            if (records.some(mayAffectView)) schedule();
          });
          mutations.observe(document.body, {
            subtree: true, childList: true, attributes: true,
            attributeFilter: ['class','hidden','open','aria-hidden','inert'],
          });
        }
      } catch { stop(); return; }
    }
    schedule();
  }
  document.addEventListener('vyneural:cookie-consent-changed', refresh);
  document.addEventListener('vyneural:auth', refresh);
  document.addEventListener('visibilitychange', refresh);
  // Catch scroll inside the summary modal as well as viewport scroll; a modal
  // can disappear without causing an IntersectionObserver threshold crossing.
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  document.addEventListener('transitionend', schedule, true);
  document.addEventListener('animationend', schedule, true);
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === 'vyneural-cookie-consent-v5' || event.key === 'vyneural-cookie-consent-v3') refresh();
  });
  refresh();
  return { refresh };
}
