import { getAccessToken, request } from './api/client.js';

function owner() {
  try {
    const payload = getAccessToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub || null;
  } catch { return null; }
}
const key = (u) => 'vy-measure-v2:' + u;
export function undecided() {
  try { return !!owner() && !localStorage.getItem(key(owner())); } catch { return false; }
}
export function sessionSignal() {
  const user = owner();
  return (...args) => { if (user && owner() === user) signal(...args); };
}
export function enabled() {
  try { return !!owner() && localStorage.getItem(key(owner())) === 'yes'; } catch { return false; }
}
export function setMeasurement(value) {
  const user = owner();
  if (!user) return;
  localStorage.setItem(key(user), value ? 'yes' : 'no');
  if (!value) localStorage.removeItem(key(user) + ':queue');
}
export function wireMeasurement(input) {
  input.checked = enabled();
  input.onchange = () => {
    try { setMeasurement(input.checked); } finally { input.checked = enabled(); }
  };
}
const read = (k) => JSON.parse(localStorage.getItem(k) || '[]')
  .filter(e => Date.now() - Date.parse(e.at) < 604800000);
let busy = false;
async function flush() {
  if (busy || !enabled() || !navigator.onLine) return;
  busy = true;
  try {
    const k = key(owner()) + ':queue';
    const batch = read(k).slice(0, 40);
    if (!batch.length) { localStorage.removeItem(k); return; }
    await request('/api/v1/engagement', { method: 'POST', body: batch, retry: false });
    if (k !== key(owner()) + ':queue' || !enabled()) return;
    const sent = new Set(batch.map(e => e.event_id));
    const rest = read(k).filter(e => !sent.has(e.event_id));
    localStorage.setItem(k, JSON.stringify(rest));
    if (rest.length) setTimeout(flush, 500);
  } catch { /* Offline or expired access. Retry after reconnect or refresh. */ }
  finally { busy = false; }
}
export function signal(kind, source, plan = '', session = null, seconds = 0) {
  try {
    if (!enabled()) return;
    const k = key(owner()) + ':queue';
    const platform = window.AndroidBridge || window.AndroidBridgeNative ? 'android'
      : matchMedia('(display-mode: standalone)').matches ? 'pwa' : 'web';
    if (!crypto.randomUUID || (session && session.length !== 36)) return;
    const event_id = crypto.randomUUID();
    const event = { event_id, session: session || event_id, at: new Date().toISOString(),
      kind, source, platform, plan, seconds: Math.min(seconds, 86400) };
    localStorage.setItem(k, JSON.stringify([...read(k).slice(-499), event]));
    void flush();
  } catch { /* Measurement must never block playback or payment. */ }
}
window.addEventListener('online', flush);
setInterval(flush, 30000);
void flush();
