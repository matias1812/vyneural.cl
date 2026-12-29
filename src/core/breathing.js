// Optional visual pacing, independent of the stimulus frequency and audio.
// Share/save only the recipe ID; never accept arbitrary durations from a URL.
const protocol = (id, name, inhale, hold, exhale, rest = 0) => Object.freeze({
  id, name,
  phases: Object.freeze([
    ['inhale', inhale, 'Inhala', 'Eleva la línea'],
    ['hold', hold, 'Mantén', 'Mantén solo si es cómodo; respira si lo necesitas.'],
    ['exhale', exhale, 'Exhala', 'Desciende la línea'],
    ['rest', rest, 'Pausa', 'Pausa opcional, sin forzar'],
  ].filter(([, seconds]) => seconds > 0).map(([id, seconds, label, hint]) =>
    Object.freeze({ id, seconds, label, hint }))),
  cycle: inhale + hold + exhale + rest,
});
export const BREATHING_PROTOCOLS = Object.freeze([
  // Preserve the original recipe IDs, durations and order: existing saves and
  // shared v1 links resolve exactly as before. Only display names changed.
  protocol('steady-3', 'Pulso suave', 3, 0, 3),
  protocol('steady-4', 'Equilibrio', 4, 0, 4),
  protocol('steady-5', 'Serenidad', 5, 0, 5),
  protocol('long-exhale', 'Calma sostenida', 4, 0, 6),
  protocol('gentle-exhale', 'Ola serena', 3, 0, 5),
  protocol('brief-hold', 'Pausa tranquila', 4, 2, 6),
  protocol('gentle-box', 'Cadencia', 3, 1, 4, 1),
  protocol('box-4', 'Cuadrada clásica', 4, 4, 4, 4),
  // Additional illustrative pacing choices, not clinical protocols.
  protocol('breeze-2-4', 'Brisa', 2, 0, 4),
  protocol('flow-3-4', 'Flujo', 3, 0, 4),
  protocol('tide-4-5', 'Marea', 4, 0, 5),
  protocol('horizon-5-6', 'Horizonte', 5, 0, 6),
  protocol('descent-3-6', 'Descenso', 3, 0, 6),
  protocol('soft-box-3', 'Cuadrada suave', 3, 3, 3, 3),
]);
export const DEFAULT_BREATHING = 'steady-4';

export function normalizeBreathing(value) {
  return typeof value === 'string' && BREATHING_PROTOCOLS.some(p => p.id === value) ? value : null;
}
export function breathingProtocol(id) {
  return BREATHING_PROTOCOLS.find(p => p.id === normalizeBreathing(id)) || null;
}
export function breathingLabel(id) {
  return breathingProtocol(id)?.name || '';
}
export function protocolRhythm(p) {
  return p.phases.map(({ label, seconds }) => `${label} ${seconds} s`).join(' · ');
}

/** Pure boundary calculation: zero-duration phases are absent. */
export function breathingPhase(id, elapsedMs) {
  const p = breathingProtocol(id);
  if (!p || !Number.isFinite(elapsedMs) || elapsedMs < 0) return null;
  const seconds = elapsedMs / 1000;
  let within = seconds % p.cycle;
  let offset = 0;
  for (let i = 0; i < p.phases.length; i++) {
    const phase = p.phases[i];
    if (within < phase.seconds || i === p.phases.length - 1) {
      const progress = Math.min(1, within / phase.seconds);
      return {
        ...phase, index: i, progress, remaining: Math.max(1, Math.ceil(phase.seconds - within)),
        cycleProgress: (offset + within) / p.cycle, cycles: Math.floor(seconds / p.cycle),
      };
    }
    within -= phase.seconds;
    offset += phase.seconds;
  }
  return null;
}

/** Explicit active-time clock. Pausing never accrues wall time. */
export function createBreathingClock(now = () => performance.now()) {
  let elapsed = 0;
  let start = null;
  const current = () => elapsed + (start === null ? 0 : Math.max(0, now() - start));
  return {
    elapsed: current,
    running: () => start !== null,
    resume() { if (start === null) start = now(); },
    pause() { elapsed = current(); start = null; },
    reset() { elapsed = 0; if (start !== null) start = now(); },
  };
}
