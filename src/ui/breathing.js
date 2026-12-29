import {
  BREATHING_PROTOCOLS, DEFAULT_BREATHING, normalizeBreathing, breathingProtocol,
  breathingPhase, createBreathingClock,
} from '../core/breathing.js';
import './breathing.css';
import { tr, onLanguageChange } from '../core/language.js';
import { breathingTitle, breathingPhaseLabel, breathingPhaseHint, translatedProtocolRhythm } from '../core/breathing-language.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_FRAME_GAP_MS = 1800;
const Y_LOW = 70;
const Y_HIGH = 14;
const X_START = 10;
const X_END = 310;
const setText = (element, value) => {
  if (element.textContent !== value) element.textContent = value;
};

/**
 * Fully visual; does not command audio or request microphone/health data.
 * Start after user playback; hide/background interrupts and restarts gently.
 * The user's manual pause is separate from the portable recipe.
 */
export function wireBreathing({ playback, onChange, colors }) {
  const section = document.getElementById('breathing-guide');
  const body = document.getElementById('breathing-body');
  const track = document.getElementById('breathing-track');
  const cursor = document.getElementById('breathing-cursor');
  const labels = document.getElementById('breathing-phases');
  const title = document.getElementById('breathing-title');
  const phaseLabel = document.getElementById('breathing-phase');
  const seconds = document.getElementById('breathing-seconds');
  const pace = document.getElementById('breathing-pace');
  const advice = document.getElementById('breathing-advice');
  const summary = document.getElementById('breathing-status');
  const toggle = document.getElementById('breathing-toggle');
  const select = document.getElementById('breathing-protocol');
  const pause = document.getElementById('breathing-pause');
  const configure = document.getElementById('breathing-configure');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = createBreathingClock();
  let id = null;
  let preferredId = DEFAULT_BREATHING;
  let userPaused = false;
  let interval = null;
  let lastTick = null;
  let segments = [];

  for (const p of BREATHING_PROTOCOLS) {
    const option = document.createElement('option');
    option.value = p.id;
    option.textContent = `${breathingTitle(p)} · ${p.phases.map(phase => phase.seconds).join('–')} s`;
    select.append(option);
  }

  function buildTrack() {
    const p = breathingProtocol(id);
    track.replaceChildren();
    labels.replaceChildren();
    segments = [];
    if (!p) return;
    let x = X_START;
    let y = Y_LOW;
    for (const phase of p.phases) {
      const x2 = x + (X_END - X_START) * phase.seconds / p.cycle;
      const y2 = phase.id === 'inhale' ? Y_HIGH : phase.id === 'exhale' ? Y_LOW : y;
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', `M${x} ${y} L${x2} ${y2}`);
      path.setAttribute('class', `breathing-segment breathing-${phase.id}`);
      track.append(path);
      const label = document.createElement('span');
      label.className = `breathing-step breathing-${phase.id}`;
      label.textContent = `${breathingPhaseLabel(phase)} · ${phase.seconds} s`;
      labels.append(label);
      segments.push({ x, y, x2, y2, path, label });
      x = x2;
      y = y2;
    }
    setText(title, breathingTitle(p));
    setText(pace, `${p.cycle} s ${tr("por ciclo","per cycle")}`);
    section.setAttribute('aria-label', `${tr("Respiración guiada","Guided breathing")}: ${breathingTitle(p)}. ${translatedProtocolRhythm(p)}`);
  }

  function paint() {
    if (!id) return;
    const p = breathingPhase(id, clock.elapsed());
    const media = playback();
    const visible = document.visibilityState !== 'hidden';
    const running = clock.running();
    const text = !visible || userPaused ? tr('Guía en pausa','Guide paused') :
      running ? breathingPhaseLabel(p) : media.active ? tr('En pausa','Paused') : tr('Lista para empezar','Ready to start');
    // Announce phase changes, never live-announce each countdown tick.
    setText(phaseLabel, text);
    setText(seconds, running ? `${p.remaining} s` : '—');
    setText(advice, running ? breathingPhaseHint(p) : tr('Sigue a tu ritmo, sin forzar.','Follow a comfortable rhythm without forcing it.'));
    setText(pause, userPaused ? tr('Reanudar guía','Resume guide') : tr('Pausar guía','Pause guide'));
    pause.disabled = !media.active && !media.playing;
    section.dataset.running = String(running);
    section.dataset.phase = p.id;
    section.dataset.cycle = String(p.cycles);
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      segment.path.classList.toggle('is-active', running && i === p.index);
      segment.label.classList.toggle('is-active', running && i === p.index);
      if (running && i === p.index) segment.label.setAttribute('aria-current', 'step');
      else segment.label.removeAttribute('aria-current');
    }
    const segment = segments[p.index];
    cursor.setAttribute('visibility', running && !motion.matches ? 'visible' : 'hidden');
    if (segment && !motion.matches) {
      cursor.setAttribute('cx', (segment.x + (segment.x2 - segment.x) * p.progress).toFixed(2));
      cursor.setAttribute('cy', (segment.y + (segment.y2 - segment.y) * p.progress).toFixed(2));
    }
  }

  function tick() {
    const now = performance.now();
    // A suspended/sleeping tab may not deliver visibility events. Do not
    // return instructing a person to hold midway through a stale cycle.
    if (lastTick !== null && now - lastTick > MAX_FRAME_GAP_MS) clock.reset();
    lastTick = now;
    paint();
  }

  function sync() {
    const media = playback();
    const [left, center, right] = colors();
    section.style.setProperty('--breath-inhale', left);
    section.style.setProperty('--breath-hold', center);
    section.style.setProperty('--breath-exhale', right);
    if (!id) return;
    if (!media.active && !media.playing) {
      clock.reset();
      userPaused = false;
    }
    const shouldRun = media.playing && !userPaused && document.visibilityState !== 'hidden';
    if (shouldRun) {
      clock.resume();
      if (interval === null) {
        lastTick = performance.now();
        interval = setInterval(tick, 100);
      }
    } else {
      clock.pause();
      if (interval !== null) clearInterval(interval);
      interval = lastTick = null;
    }
    paint();
  }

  function set(value, { restart = false } = {}) {
    const next = normalizeBreathing(value);
    if (next === id && !restart) return;
    id = next;
    if (id) preferredId = id;
    userPaused = false;
    clock.pause();
    clock.reset();
    if (interval !== null) clearInterval(interval);
    interval = lastTick = null;
    toggle.checked = !!id;
    select.value = preferredId;
    select.disabled = !id;
    body.hidden = !id;
    section.dataset.enabled = String(!!id);
    if (!id) {
      section.dataset.running = 'false';
      section.dataset.phase = '';
      section.dataset.cycle = '0';
      section.setAttribute('aria-label', tr('Respiración guiada','Guided breathing'));
    }
    setText(summary, id ? tr('Activada','Enabled') : tr('Desactivada · opcional','Disabled · optional'));
    buildTrack();
    sync();
  }

  toggle.addEventListener('change', () => {
    set(toggle.checked ? preferredId : null);
    onChange();
  });
  select.addEventListener('change', () => {
    if (!toggle.checked) return;
    set(select.value);
    onChange();
  });
  pause.addEventListener('click', () => {
    userPaused = !userPaused;
    sync();
  });
  configure.addEventListener('click', () => {
    const settings = document.getElementById('settings-toggle');
    if (settings.getAttribute('aria-expanded') !== 'true') settings.click();
    toggle.focus({ preventScroll: true });
    toggle.scrollIntoView({ block: 'center' });
  });
  document.addEventListener('visibilitychange', () => {
    // Re-enter on a fresh inhale instead of unexpectedly joining a hold.
    if (document.visibilityState === 'hidden') clock.reset();
    sync();
  });
  motion.addEventListener?.('change', paint);
  onLanguageChange(() => {
    for (const [i,p] of BREATHING_PROTOCOLS.entries()) {
      select.options[i].textContent = `${breathingTitle(p)} · ${p.phases.map(phase => phase.seconds).join('–')} s`;
    }
    setText(summary, id ? tr('Activada','Enabled') : tr('Desactivada · opcional','Disabled · optional'));
    if (!id) section.setAttribute('aria-label',tr('Respiración guiada','Guided breathing'));
    // Repaint the visual labels without restarting the phase clock.
    buildTrack();
    paint();
  });
  set(null, { restart: true });

  return { set, sync, get: () => id };
}
