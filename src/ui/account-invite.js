// Optional, non-modal invitations: no personal data, no automatic sign-in,
// no local data transfer. Favorites and playback remain available to guests.
import { getAccessToken } from '../api/client.js';
import { accountSignal } from '../engagement.js';
import { wireInviteImpressions } from './invite-impressions.js';

export function wireAccountInvites(initialFavorites = 0) {
  const hero = document.querySelector('[data-account-invite="hero"]');
  const favorites = document.querySelector('[data-account-invite="favorites"]');
  const summary = document.querySelector('[data-account-invite="summary"]');
  let favoriteCount = initialFavorites;
  let summarySeconds = 0;
  const dismissed = new Set(); // only for the current page, no identifier
  const placements = [
    { host: hero, source: 'signup_hero' },
    { host: favorites, source: 'signup_favorites' },
    { host: summary, source: 'signup_summary' },
  ].filter(({host}) => Boolean(host));
  let impressions = null;

  function render() {
    const guest = !getAccessToken();
    if (hero) hero.hidden = !guest;
    if (favorites) favorites.hidden = !guest || favoriteCount < 1 || dismissed.has(favorites);
    if (summary) summary.hidden = !guest || summarySeconds < 30 || dismissed.has(summary);
    impressions?.refresh();
  }

  for (const {host, source} of placements) {
    host.querySelector('[data-account-signup]')?.addEventListener('click', () => {
      const open = window.__vyneuralAuth?.open;
      if (getAccessToken() || typeof open !== 'function') return;
      accountSignal('signup_invite_clicked', source);
      // Don't stack the two dialogs. Open the account form only on request.
      if (host === summary) document.getElementById('summary-close')?.click();
      open('register');
    });
    host.querySelector('[data-account-dismiss]')?.addEventListener('click', () => {
      dismissed.add(host);
      render();
    });
  }
  document.addEventListener('vyneural:auth', render);
  render();
  impressions = wireInviteImpressions(placements);
  return {
    updateFavorites(count) { favoriteCount = count; render(); },
    showSummary(seconds) { summarySeconds = Number(seconds) || 0; render(); },
  };
}
