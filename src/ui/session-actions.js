import { isFixedToneSnapshot } from '../core/fixed-tone.js';
import { getAccessToken } from '../api/client.js';
import { sessionSignal } from '../engagement.js';
import { createFrequency } from '../api/frequencies.js';
import { isPremiumUser, openPremiumRequired } from './premium-gate.js';
import { errorDetail } from './auth.js';
import { snapshotDuration, snapshotFrequencyPayload, snapshotHref } from '../core/session-snapshot.js';
import { translatedBreathingLabel as breathingLabel } from '../core/breathing-language.js';
import { tr } from '../core/language.js';
import { captureTrustedLabels } from './language-ui.js';
const durationText=seconds=>seconds?snapshotDuration(seconds):tr('Sin temporizador','No timer');
import './session-actions.css';

export function wireSessionActions({ capture, repeat, onSaved, notify }) {
  const shareButton = document.getElementById('session-share-btn');
  const repeatButton = document.getElementById('session-repeat-btn');
  const saveButton = document.getElementById('session-save-btn');
  const hint = document.getElementById('session-snapshot-hint');
  let shareDialog;
  let saveDialog;
  let authRevision = 0;
  document.addEventListener('vyneural:auth', () => { authRevision += 1; });

  const makeDialog = (title, content) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'session-action-dialog';
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `<div class="session-dialog-head"><h2>${title}</h2><button type="button" aria-label="Cerrar" data-close>✕</button></div>${content}`;
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    document.body.append(dialog);
    captureTrustedLabels(dialog);
    return dialog;
  };

  function share() {
    const snapshot = capture();
    if (!snapshot) return;
    const shareId = isFixedToneSnapshot(snapshot) ? null : globalThis.crypto?.randomUUID?.();
    const url = snapshotHref(snapshot, { absolute: true, shareId });
    const measure = sessionSignal();
    const recordShare = method => { if (shareId) measure('session_shared', method, '', shareId); };
    const breathing = snapshot.breathing ? ` · ${tr("Respiración","Breathing")}: ${breathingLabel(snapshot.breathing)}` : '';
    const message = `${tr("Te comparto mi sesión de Vyneural","My Vyneural session")}: ${snapshot.name} (${durationText(snapshot.duration)}${breathing}). ${url}`;
    if (!shareDialog) {
      shareDialog = makeDialog('Compartir sesión', `
        <p class="session-dialog-description"></p>
        <a class="session-dialog-whatsapp" target="_blank" rel="noopener">Compartir por WhatsApp</a>
        <button type="button" class="cuenta-btn cuenta-btn-ghost" data-copy>Copiar enlace</button>
        <button type="button" class="cuenta-btn cuenta-btn-ghost" data-system-share hidden>Más opciones</button>
        <small>Quien reciba el enlace puede abrir la configuración y empezar cuando quiera.</small>`);
    }
    shareDialog.querySelector('small').textContent = isFixedToneSnapshot(snapshot) ? tr('Este preset fijo solo está disponible en Especiales Premium.', 'This fixed preset is available in Premium Specials only.') : tr('Quien reciba el enlace puede abrir la configuración y empezar cuando quiera.', 'Anyone receiving the link can open the settings and start whenever they want.');
    shareDialog.querySelector('.session-dialog-description').textContent = `${snapshot.name} · ${durationText(snapshot.duration)} · ${snapshot.base} Hz / ${snapshot.beat} Hz · ${snapshot.ambient.length ? `${snapshot.ambient.length} ${tr('ambientes','ambient sounds')}` : tr('Sin ambientes','No ambient sounds')}${breathing}`;
    const whatsapp = shareDialog.querySelector('.session-dialog-whatsapp');
    whatsapp.href = `https://wa.me/?text=${encodeURIComponent(message)}`;
    whatsapp.onclick = () => recordShare('session_whatsapp');
    if (location.protocol === 'file:') whatsapp.target = '_self';
    shareDialog.querySelector('[data-copy]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        recordShare('session_copy');
        notify(tr('Enlace de sesión copiado','Session link copied'));
        shareDialog.close();
      } catch { window.prompt(tr('Copia este enlace:','Copy this link:'), url); }
    };
    const system = shareDialog.querySelector('[data-system-share]');
    system.hidden = typeof navigator.share !== 'function';
    system.onclick = async () => {
      try {
        await navigator.share({ title: tr('Sesión Vyneural','Vyneural session'), text: message.replace(url, '').trim(), url });
        recordShare('session_native');
        shareDialog.close();
      }
      catch { /* Cancelar es una acción normal. */ }
    };
    if (!shareDialog.open) shareDialog.showModal();
  }

  async function save() {
    const snapshot = capture();
    if (!snapshot) return;
    const accountToken = getAccessToken();
    if (!accountToken) { window.__vyneuralAuth?.open('login'); return; }
    const revision = authRevision;
    const measure = sessionSignal();
    // El tono fijo (3737) exige la misma verificación reforzada
    // (requireVerified) que ya usa el resto del flujo de ese preset: sin
    // conexión, no se asume premium por tolerancia de red como en el resto
    // de los guardados (ver comentario en isPremiumUser, premium-gate.js).
    const premium = await isPremiumUser({ requireVerified: isFixedToneSnapshot(snapshot) });
    if (authRevision !== revision || !getAccessToken()) return;
    if (!premium) { openPremiumRequired(tr('Guardar varias sesiones y sincronizarlas es parte de Vyneural Premium.','Save and sync multiple sessions with Vyneural Premium.')); return; }
    if (!saveDialog) {
      saveDialog = makeDialog('Guardar sesión', `
        <p class="session-dialog-description">Guarda esta mezcla en tu cuenta para repetirla o añadirla a un itinerario.</p>
        <form class="cuenta-form"><label>Nombre de la sesión<input name="session-name" maxlength="120" required></label>
        <p class="auth-error hidden" role="alert"></p><button type="submit" class="cuenta-btn">Guardar en mi cuenta</button></form>`);
    }
    const form = saveDialog.querySelector('form');
    const input = form.elements['session-name'];
    const button = form.querySelector('[type="submit"]');
    const error = form.querySelector('[role="alert"]');
    input.value = snapshot.name;
    error.classList.add('hidden');
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled) return;
      if (authRevision !== revision || !getAccessToken()) { saveDialog.close(); notify(tr('Vuelve a abrir Guardar sesión con tu cuenta actual.','Reopen Save session using your current account.')); return; }
      const body = snapshotFrequencyPayload(snapshot, input.value.trim());
      if (!body) return;
      button.disabled = true;
      error.classList.add('hidden');
      try {
        await createFrequency(body);
        measure('session_saved', 'session_save');
        saveDialog.close();
        notify(tr('Sesión guardada en Mi cuenta','Session saved in My account'));
        onSaved?.();
      } catch (err) {
        error.textContent = errorDetail(err, tr('No pudimos guardar la sesión. Reintenta.','Your session could not be saved. Try again.'));
        error.classList.remove('hidden');
      } finally { button.disabled = false; }
    };
    if (!saveDialog.open) saveDialog.showModal();
  }

  shareButton?.addEventListener('click', share);
  repeatButton?.addEventListener('click', repeat);
  saveButton?.addEventListener('click', save);

  return {
    share,
    refresh({ last, busy, active }) {
      if (repeatButton) repeatButton.disabled = busy || !last;
      if (!hint) return;
      hint.hidden = !active && !last;
      hint.textContent = active ? `${tr("Sesión preparada","Session ready")}: ${active.name} · ${durationText(active.duration)}`
        : last ? `${tr("Última sesión","Last session")}: ${last.name} · ${durationText(last.duration)}` : '';
    },
  };
}
