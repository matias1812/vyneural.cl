import { FIXED_TONE_ID, isFixedToneSnapshot } from './fixed-tone.js';
// Portable session settings. Links contain only playback choices, never
// account identifiers, history, tokens or personal profile information.
import { normalizeBreathing } from './breathing.js';

const AMBIENTS = ['lluvia', 'rio', 'bosque', 'pajaros', 'oceano', 'fuego'];
const WAVES = ['sine', 'triangle', 'square', 'sawtooth'];
const CONDITIONS = ['binaural', 'pure-tone', 'noise', 'amplitude-modulation', 'none'];
const DEFAULT_LAYER_VOLUME = 1;
export const LAST_SESSION_KEY = 'vyneural-last-session-v1';

function numberIn(value, min, max, fallback) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}

export function normalizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const base = numberIn(raw.base, 2, 19999, null);
  const beat = numberIn(raw.beat, 0, 499, null);
  if (base == null || beat == null) return null;
  const ambient = Array.isArray(raw.ambient) ? AMBIENTS.filter(id => raw.ambient.includes(id)) : [];
  const layerVolumes = {};
  for (const id of AMBIENTS) {
    layerVolumes[id] = numberIn(raw.layerVolumes?.[id], 0, 1, DEFAULT_LAYER_VOLUME);
  }
  const breathing = normalizeBreathing(raw.breathing);
  return {
    v: 1,
    ...(breathing ? { breathing } : {}),
    state: typeof raw.state === 'string' ? raw.state.slice(0, 80) : '',
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 120) : 'Sesión Vyneural',
    base, beat,
    wave: WAVES.includes(raw.wave) ? raw.wave : 'sine',
    condition: CONDITIONS.includes(raw.condition) ? raw.condition : 'binaural',
    duration: Math.round(numberIn(raw.duration, 0, 86400, 0)),
    volume: numberIn(raw.volume, 0, 1, 0.6),
    ambient, ambientVolume: numberIn(raw.ambientVolume, 0, 1, 0.7), layerVolumes,
  };
}

export function encodeSnapshot(snapshot) {
  const valid = normalizeSnapshot(snapshot);
  return valid ? JSON.stringify(valid) : '';
}

export function decodeSnapshot(raw) {
  if (typeof raw !== 'string' || raw.length > 4000) return null;
  try { return normalizeSnapshot(JSON.parse(raw)); } catch { return null; }
}

export function shareIdentifier(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}

export function snapshotHref(snapshot, { local = false, absolute = false, shareId = null } = {}) {
  const encoded = encodeSnapshot(snapshot);
  const path = local ? './index.html' : absolute ? 'https://www.vyneural.cl/' : '/';
  if (!encoded) return path;
  // The fixed Premium preset is shared only as its gated catalog entry,
  // never as a free portable configuration. No autoplay.
  if (isFixedToneSnapshot(snapshot)) return `${path}?state=${FIXED_TONE_ID}`;
  const params = new URLSearchParams({ session: encoded });
  if (shareIdentifier(shareId)) params.set('share_id', shareId);
  return `${path}?${params}`;
}

export function snapshotFromFrequency(frequency) {
  return normalizeSnapshot(frequency?.config?.session);
}

export function snapshotFrequencyPayload(snapshot, name) {
  const session = normalizeSnapshot({ ...snapshot, name });
  if (!session) return null;
  return {
    name: session.name,
    carrier_frequency: session.base,
    beat_frequency: session.beat,
    waveform: session.wave,
    condition: session.condition,
    duration: session.duration || null,
    config: { source: 'session', ambient: session.ambient, session },
  };
}

export function snapshotDuration(seconds) {
  if (!seconds) return 'Sin temporizador';
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return [minutes ? `${minutes} min` : '', remainder ? `${remainder} s` : ''].filter(Boolean).join(' ');
}
