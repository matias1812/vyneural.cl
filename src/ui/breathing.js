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
const TRAIL_LENGTH = (X_END-X_START)*0.14;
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
  const toggle = document.getElementById('breathing-toggle');
  const select = document.getElementById('breathing-protocol');
  const pause = document.getElementById('breathing-pause');
  const rhythmSummary = document.getElementById('breathing-rhythm-summary');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = createBreathingClock();
  let id = null;
  let preferredId = DEFAULT_BREATHING;
  let userPaused = false;
  let interval = null;
  let lastTick = null;
  let segments = [];
  const canvas = document.getElementById('visualizer');
  const chart = section.querySelector('.breathing-chart');
  const volume = canvas.parentElement.querySelector('.ov-volume');
  const play = document.getElementById('play-btn');
  const coarse = window.matchMedia('(pointer: coarse)');
  let bounds = null;
  function measure() {
    if (!id) { bounds = null; canvas.parentElement.classList.remove('has-breathing-stacked'); return; }
    const frame = canvas.getBoundingClientRect();
    const vol = volume.getBoundingClientRect();
    const playbox = play.getBoundingClientRect();
    const left = vol.right-frame.left+12;
    const free = playbox.left-vol.right-24;
    // Actual available hitbox gap, not an assumed desktop width. A short
    // or touch layout retains the tested stacked position above controls.
    const row = !coarse.matches && free >= 310 && frame.height >= 230;
    section.dataset.layout = row ? 'row' : 'stacked';
    canvas.parentElement.classList.toggle('has-breathing-stacked', !row);
    if (row) {
      section.style.setProperty('--breathing-row-left',left+'px');
      section.style.setProperty('--breathing-row-width',free+'px');
    }
    const c = canvas.getBoundingClientRect(), r = chart.getBoundingClientRect();
    bounds = c.width && c.height && r.width && r.height ? {
      x:(r.left-c.left)/c.width, y:(r.top-c.top)/c.height,
      width:r.width/c.width, height:r.height/c.height,
      pixelWidth:r.width, pixelHeight:r.height, row,
    } : null;
  }
  let measureFrame = 0;
  function queueMeasure() {
    if (!measureFrame) measureFrame = requestAnimationFrame(() => { measureFrame=0; measure(); });
  }
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(queueMeasure);
    for (const element of [canvas,chart,volume,play]) observer.observe(element);
  }
  window.addEventListener('resize',queueMeasure);
  coarse.addEventListener?.('change',queueMeasure);
  function setRenderer(type) {
    if (section.dataset.renderer !== type) section.dataset.renderer = type;
  }
  function visual() {
    if (!id || !bounds) return null;
    const p = breathingPhase(id, clock.elapsed());
    return {
      bounds, segments, progress: p.cycleProgress,
      index: p.index, phaseProgress: p.progress,
      running: clock.running(), reduced: motion.matches,
    };
  }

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
    rhythmSummary.hidden = !p;
    if (!p) { setText(rhythmSummary,''); return; }
    setText(rhythmSummary, translatedProtocolRhythm(p) + ' · ' + p.cycle + ' s ' + tr('por ciclo','per cycle'));
    let x = X_START;
    let y = Y_LOW;
    for (const phase of p.phases) {
      const x2 = x + (X_END - X_START) * phase.seconds / p.cycle;
      const y2 = phase.id === 'inhale' ? Y_HIGH : phase.id === 'exhale' ? Y_LOW : y;
      const path = document.createElementNS(SVG_NS, 'path');
      // SVG fallback uses the same short advancing tail; the untraversed
      // route is never drawn, even when the atlas is unavailable.
      const gradient = document.createElementNS(SVG_NS, 'linearGradient');
      gradient.id = `breathing-fade-${phase.id}`;
      gradient.setAttribute('class', `breathing-${phase.id}`);
      gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
      gradient.setAttribute('y1', '0'); gradient.setAttribute('y2', '0');
      for (const [offset,opacity] of [[0,0],[.37,.1],[.76,.4],[1,1]]) {
        const stop = document.createElementNS(SVG_NS,'stop');
        stop.setAttribute('offset',String(offset));
        stop.setAttribute('stop-color','var(--phase-color)');
        stop.setAttribute('stop-opacity',String(opacity));
        gradient.append(stop);
      }
      path.setAttribute('d', '');
      path.setAttribute('class', `breathing-segment breathing-${phase.id}`);
      path.style.stroke = `url(#${gradient.id})`;
      track.append(gradient,path);
      const label = document.createElement('span');
      label.className = `breathing-step breathing-${phase.id}`;
      label.textContent = `${breathingPhaseLabel(phase)} · ${phase.seconds} s`;
      labels.append(label);
      segments.push({ x, y, x2, y2, phaseId: phase.id, path, label, gradient });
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
    const headX = X_START + (X_END-X_START)*p.cycleProgress;
    const tailX = headX - TRAIL_LENGTH;
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      const from = Math.max(segment.x,tailX), to = Math.min(segment.x2,headX);
      if (running && !motion.matches && to > from) {
        const yAt = x => segment.y + (segment.y2-segment.y)*(x-segment.x)/(segment.x2-segment.x);
        segment.gradient.setAttribute('x1',tailX.toFixed(2));
        segment.gradient.setAttribute('x2',headX.toFixed(2));
        segment.path.setAttribute('d',`M${from.toFixed(2)} ${yAt(from).toFixed(2)} L${to.toFixed(2)} ${yAt(to).toFixed(2)}`);
      } else segment.path.setAttribute('d','');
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

  function set(value, { restart = false, preservePause = false } = {}) {
    const next = normalizeBreathing(value);
    if (next === id && !restart) return;
    id = next;
    if (id) preferredId = id;
    if (!preservePause) userPaused = false;
    clock.pause();
    clock.reset();
    if (interval !== null) clearInterval(interval);
    interval = lastTick = null;
    toggle.checked = !!id;
    select.value = preferredId;
    select.disabled = !id;
    body.hidden = !id;
    setRenderer('svg');
    section.dataset.enabled = String(!!id);
    if (!id) {
      section.dataset.running = 'false';
      section.dataset.phase = '';
      section.dataset.cycle = '0';
      section.setAttribute('aria-label', tr('Respiración guiada','Guided breathing'));
    }
    buildTrack();
    measure();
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
  document.addEventListener('visibilitychange', () => {
    // Re-enter on a fresh inhale instead of unexpectedly joining a hold.
    if (document.visibilityState === 'hidden') clock.reset();
    sync();
  });
  motion.addEventListener?.('change', () => { setRenderer('svg'); paint(); });
  onLanguageChange(() => {
    for (const [i,p] of BREATHING_PROTOCOLS.entries()) {
      select.options[i].textContent = `${breathingTitle(p)} · ${p.phases.map(phase => phase.seconds).join('–')} s`;
    }
    if (!id) section.setAttribute('aria-label',tr('Respiración guiada','Guided breathing'));
    // Repaint the visual labels without restarting the phase clock.
    buildTrack();
    paint();
  });
  set(null, { restart: true });

  return { set, sync, visual, setRenderer, get: () => id };
}
