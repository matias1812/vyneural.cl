let active = false;
export function setSessionActive(value) {
  active = Boolean(value);
  document.documentElement.classList.toggle('vy-listening', active);
  if (active) document.querySelectorAll('dialog.premium-offer[open]').forEach(dialog => dialog.close());
}
export function sessionActive() {
  if (active) return true;
  try {
    const bridge = window.AndroidBridge;
    const response = bridge?.getAudioState?.();
    const state = typeof response === 'string' ? JSON.parse(response) : response;
    return Boolean(state?.data?.serviceRunning || state?.serviceRunning);
  } catch { return false; }
}

// Small common predicate; keep the native welcome dialog and its animated
// price styles out of the web generator's critical bundle.
export function idleForWelcome() {
  if (sessionActive() || document.visibilityState !== 'visible') return false;
  return !Array.from(document.querySelectorAll('dialog[open], [role="dialog"]:not(.hidden):not([hidden])'))
    .some(element => element.getClientRects().length > 0);
}
