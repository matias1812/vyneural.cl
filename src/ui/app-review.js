import { advanceReviewPreference, normalizeReviewPreference, publicReviewPayload, REVIEW_PREF_KEY, PLAY_REVIEW_URL } from '../core/app-review.js';
import { detectNativeBridge } from '../platform/native-bridge.js';
import { getAccessToken, post } from '../api/client.js';
import { onLanguageChange, tr } from '../core/language.js';

const COPY = {
  title: ['¿Cómo ha sido tu experiencia con Vyneural?', 'How has your experience with Vyneural been?'],
  description: ['Tu opinión, positiva o crítica, nos ayuda a mejorar. Es completamente opcional.', 'Your feedback, positive or critical, helps us improve. It is completely optional.'],
  expand: ['Escribir una opinión en Vyneural', 'Write a review on Vyneural'],
  play: ['Valorar en Google Play ↗', 'Review on Google Play ↗'],
  dismiss: ['Ahora no', 'Not now'],
  legend: ['Tu valoración', 'Your rating'],
  comment: ['Comentario para la web', 'Review for the website'],
  consent: ['Acepto que mi valoración y comentario se publiquen en Vyneural junto al nombre público de mi cuenta (si no tengo nombre de perfil ni usuario, la parte anterior a @ de mi correo).', 'I agree to publish my rating and review on Vyneural with my public account name (if I have no display name or username, the part of my email before @).'],
  publish: ['Publicar en Vyneural', 'Publish on Vyneural'],
  hint: ['Para publicar en la web necesitas una cuenta con correo verificado. Puedes valorar en Google Play sin usar este formulario.', 'Publishing on the website requires an account with a verified email. You can review on Google Play without using this form.'],
  optional: ['El comentario se usa solo si eliges publicarlo en Vyneural. Google Play abre su propia ficha y tú decides qué compartir allí.', 'This review is used only if you choose to publish it on Vyneural. Google Play opens its own listing and you decide what to share there.'],
  success: ['Gracias por compartir tu opinión. Ya se publicó en Vyneural.', 'Thank you for your feedback. It has been published on Vyneural.'],
  error: ['No pudimos confirmar la publicación. Revisa los comentarios antes de volver a intentar.', 'We could not confirm publication. Check the reviews before trying again.'],
  invalid: ['Elige entre 1 y 5 estrellas, escribe de 3 a 1000 caracteres y confirma la publicación pública.', 'Choose 1 to 5 stars, write 3 to 1000 characters and confirm public publication.'],
};

/** Embedded in the existing session summary (never an unsolicited second modal). */
export function wireAppReview({
  root = document.getElementById('app-review-card'),
  isNative = () => Boolean(detectNativeBridge()),
  verifiedAccount = () => Boolean(getAccessToken() && window.__vyneuralAuth?.getProfile()?.email_verified),
  identity = () => getAccessToken() ? window.__vyneuralAuth?.getProfile()?.id || null : null,
  publish = payload => post('/api/v1/comments', payload),
  now = () => Date.now(),
  storage,
} = {}) {
  if (!root) return { showSummary: () => false, close: () => {} };
  const find = selector => root.querySelector(selector);
  const form = find('form');
  const expand = find('[data-review-expand]');
  const link = find('[data-review-play]');
  const dismiss = find('[data-review-dismiss]');
  const stars = [...root.querySelectorAll('input[name="app-review-rating"]')];
  const content = find('[data-review-content]');
  const consent = find('[data-review-consent]');
  const submit = find('[data-review-submit]');
  const hint = find('[data-review-auth-hint]');
  const status = find('[data-review-status]');
  let busy = false, generation = 0, currentIdentity = identity(), message = null;
  let store;
  try { store = storage === undefined ? window.localStorage : storage; } catch { store = null; }

  link.setAttribute('href', PLAY_REVIEW_URL);
  function writePreference(state) {
    try { if (!store) return false; store.setItem(REVIEW_PREF_KEY, JSON.stringify(state)); return true; }
    catch { return false; }
  }
  function readPreference() {
    try {
      if (!store) return null;
      const raw = store.getItem(REVIEW_PREF_KEY);
      return normalizeReviewPreference(raw ? JSON.parse(raw) : null);
    } catch { return normalizeReviewPreference(null); }
  }
  function finishPrompt() {
    const state = readPreference();
    if (state) writePreference({ ...state, finished: true });
  }
  function renderLanguage() {
    root.querySelectorAll('[data-review-copy]').forEach(el => {
      const copy = COPY[el.dataset.reviewCopy];
      if (copy) el.textContent = tr(...copy);
    });
    stars.forEach(input => input.setAttribute('aria-label', tr(
      input.value + ' de 5 estrellas', input.value + ' of 5 stars',
    )));
    if (message) status.textContent = tr(...COPY[message]);
  }
  function selectedRating() { return Number(stars.find(input => input.checked)?.value || 0); }
  function render() {
    const verified = verifiedAccount();
    hint.hidden = verified;
    submit.disabled = busy || !verified;
    form.setAttribute('aria-busy', String(busy));
    const rating = selectedRating();
    stars.forEach(input => input.parentElement.classList.toggle('review-star-selected', Number(input.value) <= rating));
  }
  function setStatus(key) {
    message = key;
    status.textContent = key ? tr(...COPY[key]) : '';
    status.hidden = !key;
  }
  function resetForm() {
    generation++;
    form.reset();
    form.hidden = true;
    expand.hidden = false;
    expand.setAttribute('aria-expanded', 'false');
    setStatus(null);
    render();
  }
  function close() { root.hidden = true; resetForm(); }

  expand.addEventListener('click', () => {
    form.hidden = false;
    expand.hidden = true;
    expand.setAttribute('aria-expanded', 'true');
    render();
    stars[0]?.focus();
  });
  stars.forEach(input => input.addEventListener('change', render));
  dismiss.addEventListener('click', close);
  // Explicit user action only; the same link is available before entering
  // any rating, for any score, when anonymous, and even after an API error.
  link.addEventListener('click', finishPrompt);
  document.addEventListener('vyneural:auth', () => {
    const next = identity();
    if (next !== currentIdentity) { currentIdentity = next; resetForm(); }
    render();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || root.hidden || form.hidden) return;
    const payload = publicReviewPayload({ rating: selectedRating(), content: content.value,
      consent: consent.checked, verified: verifiedAccount() });
    if (!payload) { setStatus('invalid'); return; }
    const attempt = generation;
    const account = identity();
    busy = true;
    setStatus(null);
    render();
    try {
      await publish(payload);
      finishPrompt();
      document.dispatchEvent(new CustomEvent('vyneural:comments-updated'));
      if (generation === attempt && identity() === account) {
        resetForm();
        expand.hidden = true;
        setStatus('success');
        // No automatic redirect, no copying of the text to another service.
      }
    } catch {
      if (generation === attempt && identity() === account) setStatus('error');
    } finally {
      busy = false;
      render();
    }
  });
  onLanguageChange(renderLanguage);
  renderLanguage();
  close();
  return {
    showSummary(elapsedSeconds) {
      close();
      if (busy) return false;
      const previous = readPreference();
      if (!previous) return false;
      const next = advanceReviewPreference(previous, { elapsedSeconds: Number(elapsedSeconds), now: now() });
      // If durable preference cannot be stored, don't risk repeated prompts.
      if (!next.show && next.state.finished) return false;
      if (!writePreference(next.state) || !next.show) return false;
      link.target = isNative() ? '_self' : '_blank';
      link.rel = 'noopener noreferrer';
      root.hidden = false;
      render();
      return true;
    },
    close,
  };
}
