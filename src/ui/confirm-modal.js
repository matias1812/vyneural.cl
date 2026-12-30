// src/ui/confirm-modal.js
// Modal de confirmación/aviso propio del sitio — reemplaza confirm()/alert()
// nativos del navegador en el flujo de pagos (ver premium.js::buyPlan,
// cuenta.js::wireOneclickButtons). Mismo patrón de inyección perezosa que
// ui/premium-gate.js::openPremiumRequired, y mismas clases CSS que ya usa
// ese modal y el de desactivar cuenta (cuenta.html) — cero CSS nuevo.

function modalHTML() {
  return `
  <dialog class="auth-modal" id="confirm-modal">
    <div class="auth-card">
      <button type="button" class="auth-close" id="confirm-modal-close" aria-label="Cerrar">✕</button>
      <h3 id="confirm-modal-title"></h3>
      <p id="confirm-modal-text" class="rutina-hint"></p>
      <button type="button" class="auth-submit" id="confirm-modal-ok"></button>
    </div>
  </dialog>`;
}

let injected = false;
let resolveCurrent = null;

function inject() {
  if (injected) return;
  injected = true;
  const wrap = document.createElement('div');
  wrap.innerHTML = modalHTML();
  document.body.appendChild(wrap.firstElementChild);
  const modal = document.getElementById('confirm-modal');
  // A real <dialog> (not a plain positioned div) is required so this stacks
  // correctly in the browser's top layer above another already-open native
  // <dialog> — e.g. Jam's own <dialog> (session-jam.js). A styled div here
  // would render BEHIND that dialog regardless of z-index and be completely
  // unclickable, confirmed live: elementFromPoint at the button's own
  // coordinates resolved to content inside the Jam dialog, not this modal.
  const finish = (result) => {
    if (resolveCurrent) {
      const resolve = resolveCurrent;
      resolveCurrent = null;
      resolve(result);
    }
    if (modal.open) modal.close();
  };
  modal.querySelector('#confirm-modal-close').addEventListener('click', () => finish(false));
  modal.querySelector('#confirm-modal-ok').addEventListener('click', () => finish(true));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) finish(false);
  });
  // Native Escape/backdrop-cancel on <dialog> fires 'close' without going
  // through finish() first — resolve false there too so the promise never
  // hangs, without double-resolving when finish() already handled it.
  modal.addEventListener('close', () => {
    if (resolveCurrent) finish(false);
  });
}

function show({ title, text, confirmLabel, danger }) {
  inject();
  if (resolveCurrent) {
    // Ya había un modal de este tipo esperando resolución (no debería pasar
    // en el uso normal, siempre un botón a la vez) — se resuelve en falso
    // antes de reemplazarlo, para no dejar la promesa anterior colgada.
    const prev = resolveCurrent;
    resolveCurrent = null;
    prev(false);
  }
  const modal = document.getElementById('confirm-modal');
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-text').textContent = text;
  const ok = document.getElementById('confirm-modal-ok');
  ok.textContent = confirmLabel;
  ok.classList.toggle('cuenta-btn-danger', !!danger);
  if (!modal.open) modal.showModal();
  return new Promise((resolve) => {
    resolveCurrent = resolve;
  });
}

/** Reemplaza confirm(): true si se tocó el botón de acción, false si se
 * cerró con la X, un click afuera o Escape. */
export function confirmModal({ title, text, confirmLabel = 'Confirmar', danger = false }) {
  return show({ title, text, confirmLabel, danger });
}

/** Reemplaza alert(): un solo botón, no hay decisión que tomar — el valor
 * de retorno no importa, se puede ignorar (`await notifyModal(...)`). */
export function notifyModal({ title, text, confirmLabel = 'Entendido' }) {
  return show({ title, text, confirmLabel, danger: false });
}
