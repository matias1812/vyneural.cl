let active = false;
export function setSessionActive(value) {
  active = Boolean(value);
  document.documentElement.classList.toggle('vy-listening', active);
  if (active) document.querySelector('dialog.premium-offer[open]')?.close();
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
