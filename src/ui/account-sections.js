import './account-sections.css';

export function wireAccountSections() {
  const root = document.getElementById('cuenta-content');
  if (!root) return;
  const nav = root.querySelector('.account-section-nav');
  const sections = [...root.querySelectorAll('[data-account-section]')];
  const navLinks = [...nav.querySelectorAll('[data-account-link]')];

  function showSection(hash) {
    // Links to individual controls (including the referral link from /premium)
    // select their containing section before the browser can scroll to them.
    const target = document.getElementById(hash.slice(1));
    const selected = target?.closest('[data-account-section]') || sections[0];
    for (const section of sections) section.hidden = section !== selected;
    for (const link of navLinks) {
      if (link.hash === `#${selected.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  const syncLocation = () => showSection(location.hash || (
    new URLSearchParams(location.search).has('promo') ? '#cuenta-suscripcion' : '#cuenta-perfil'
  ));
  syncLocation();

  root.addEventListener('click', event => {
    const link = event.target.closest('[data-account-link]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) {
      try { history.pushState(null, '', link.hash); }
      catch { location.hash = link.hash; }
    }
    showSection(link.hash);
    nav.scrollIntoView({ block: 'nearest' });
  });
  window.addEventListener('popstate', syncLocation);
  window.addEventListener('hashchange', syncLocation);
}
