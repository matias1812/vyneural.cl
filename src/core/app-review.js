/* Local, functional prompt preference. Never store rating, comment or identity. */
export const REVIEW_PREF_KEY = 'vyneural-app-review-v1';
export const REVIEW_MIN_SECONDS = 120;
export const REVIEW_MIN_SESSIONS = 2;
export const REVIEW_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
export const PLAY_REVIEW_URL = 'https://play.google.com/store/apps/details?id=com.vyneural.bineural';

export function normalizeReviewPreference(raw) {
  const count = Number.isInteger(raw?.count) ? Math.min(REVIEW_MIN_SESSIONS, Math.max(0, raw.count)) : 0;
  const lastShown = Number.isFinite(raw?.lastShown) && raw.lastShown > 0 ? raw.lastShown : 0;
  return { count, lastShown, finished: raw?.finished === true };
}

export function advanceReviewPreference(raw, { elapsedSeconds, now, native }) {
  const state = normalizeReviewPreference(raw);
  if (!native || state.finished || !Number.isFinite(elapsedSeconds) || elapsedSeconds < REVIEW_MIN_SECONDS ||
      !Number.isFinite(now) || now <= 0) return { state, show: false };
  state.count = Math.min(REVIEW_MIN_SESSIONS, state.count + 1);
  const show = state.count >= REVIEW_MIN_SESSIONS && (!state.lastShown || now - state.lastShown >= REVIEW_COOLDOWN_MS);
  if (show) state.lastShown = now;
  return { state, show };
}

/** The existing comments API publishes publicly and requires both stars and text. */
export function publicReviewPayload({ rating, content, consent, verified }) {
  if (!verified || consent !== true || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof content !== 'string') return null;
  const text = content.trim();
  if ([...text].length < 3 || [...text].length > 1000) return null;
  return { rating, content: text };
}
