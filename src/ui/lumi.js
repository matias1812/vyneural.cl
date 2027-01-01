// LUMI — mascota del reproductor, CAPA 2D (sprites WebP + CSS). Patrón "wire"
// (ver wireBreathing en breathing.js): factory que crea su propio DOM y expone
// una API chica al resto de main.js. No toca audio/Jam/Premium, no envía ni
// guarda ninguna coordenada de cursor/touch.
// Visible en el reproductor siempre (no solo en pantalla completa — pedido
// explícito del usuario), siempre que el toggle del menú ⋯ esté activo.
//
// Este módulo YA NO es el punto de entrada del reproductor: main.js importa
// `./ui/lumi-mascot.js`, que elige motor (3D real cuando el hardware da, este
// 2D mientras el 3D carga y como respaldo permanente cuando no da). Todo lo de
// aquí sigue siendo la referencia de API y de posicionamiento — el motor 3D se
// monta DENTRO del mismo elemento `.lumi` que crea este módulo, para heredar
// tal cual el anclado al canvas del visualizador, el manejo de scroll/resize/
// offscreen y los breakpoints de tamaño, sin reimplementar nada de eso.
import './lumi.css';

const ASSET_BASE = '/lumi/';
const POSES = Object.freeze({
  'idle-open': ASSET_BASE + 'lumi-idle-open.webp',
  'idle-closed': ASSET_BASE + 'lumi-idle-closed.webp',
  dormir: ASSET_BASE + 'lumi-dormir.webp',
  meditar: ASSET_BASE + 'lumi-meditar.webp',
  estudiar: ASSET_BASE + 'lumi-estudiar.webp',
  energia: ASSET_BASE + 'lumi-energia.webp',
  saludo: ASSET_BASE + 'lumi-saludo.webp',
  despedida: ASSET_BASE + 'lumi-despedida.webp',
});
// goalOf(selected).id (main.js) -> pose contextual fija. Sin entrada = sin
// pose contextual: cae a idle (parpadeo) o a 'dormir' por inactividad.
const GOAL_POSE = Object.freeze({ dormir: 'dormir', meditar: 'meditar', concentrarse: 'estudiar', aprender: 'estudiar' });
// Inactividad "ambiental": nadie tocó ni movió el puntero en la página — no
// es lo mismo que el objetivo "Dormir" de una sesión, pero se ve igual
// (ambas son la misma pose de reposo).
const IDLE_SLEEP_MS = 25_000;
const BLINK_MIN_MS = 2800;
const BLINK_MAX_MS = 6200;
const BLINK_HOLD_MS = 180;
const GREET_HOLD_MS = 900;
const GREET_COOLDOWN_MS = 2200;
// Entrada/salida del SPRITE 2D. Ambos valores tienen que coincidir con las
// animaciones `.lumi-orb.is-entering` / `.lumi-orb.is-leaving` de lumi.css
// (0.7 s cada una) — si no, o se corta el gesto o queda tiempo muerto.
const ENTER_MS = 700;
const LEAVE_2D_MS = 700;

// Mismo patrón que lamp-color.js (MOTION_KEY): el módulo guarda y lee su
// propia preferencia, nunca requiere cuenta/Premium/consentimiento.
const ENABLED_KEY = 'vyneural_lumi_enabled_v1';
function readEnabled() {
  try {
    const value = localStorage.getItem(ENABLED_KEY);
    return value === null ? true : value === 'true';
  } catch (_) { return true; }
}
function writeEnabled(value) {
  try { localStorage.setItem(ENABLED_KEY, String(value)); }
  catch (_) { /* conserva el ajuste durante esta visita */ }
}

export function wireLumi({ onToggle } = {}) {
  const el = document.createElement('div');
  el.className = 'lumi';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'LUMI');
  el.setAttribute('tabindex', '0');
  el.innerHTML = `<div class="lumi-orb">${Object.keys(POSES).map((pose) =>
    `<div class="lumi-face" data-pose="${pose}"></div>`).join('')}</div>`;
  const orb = el.querySelector('.lumi-orb');
  const faces = new Map([...el.querySelectorAll('.lumi-face')].map((node) => [node.dataset.pose, node]));
  const canvas = document.getElementById('visualizer');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = readEnabled();
  let currentPose = null;
  let contextGoal = null;
  let idleEye = 'idle-open';
  let sleeping = false;
  let isPlaying = false;
  let greeting = false;
  let greetCooldown = false;
  let blinkTimer = 0;
  let idleTimer = 0;
  // Cuánto se demora la ocultación real (display:none) al apagar el toggle.
  // Por defecto es la salida del sprite (0.7 s). El motor 3D la alarga con
  // setLeaveMs() a la duración REAL de su gesto de despedida (1.7 s, definida
  // en lumi3d-proto/states.js) — con los 0.7 s del sprite la reverencia se
  // cortaba a menos de la mitad.
  let leaveMs = LEAVE_2D_MS;
  // Verdadero mientras el motor 3D es el que dibuja (ver suspend2D más abajo):
  // el sprite sigue montado y POSICIONADO (el canvas 3D vive dentro del mismo
  // `.lumi` y depende de measure()), pero deja de animarse para no gastar
  // temporizadores ni lecturas de layout invisibles.
  let suspended = false;
  document.body.appendChild(el);

  // Ancla LUMI a la esquina inferior izquierda del canvas REAL del
  // visualizador, no a un offset fijo del viewport — un offset fijo
  // colisionaba con el texto de la sesión y el botón Compartir en el layout
  // de escritorio (confirmado en vivo, screenshot). Se adapta sola a
  // cualquier layout (reproductor normal, fullscreen nativo, CSS fallback,
  // mobile) porque sigue al propio canvas. Sube por encima de .ov-share/
  // .ov-volume (ya ocupan esa misma esquina, confirmado en vivo: sin esto
  // LUMI quedaba superpuesto al control de volumen) en vez de competir con
  // ellos por el mismo espacio.
  function measure() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // El reproductor normal se scrollea (fullscreen no): si el canvas sale
    // del todo del viewport, LUMI quedaba "flotando" sobre contenido sin
    // relación con él (confirmado en vivo tras scrollear de más) — se oculta
    // en vez de seguir proyectando una posición sin sentido visual.
    const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
    el.classList.toggle('is-offscreen', offscreen);
    if (offscreen) return;
    const size = el.offsetWidth || 84;
    const margin = 14;
    const share = canvas.parentElement?.querySelector('.ov-share');
    const shareTop = share ? share.getBoundingClientRect().top : rect.bottom;
    const x = rect.left + margin;
    const y = Math.min(shareTop, rect.bottom) - margin - size;
    el.style.setProperty('--lumi-x', `${Math.round(x)}px`);
    el.style.setProperty('--lumi-y', `${Math.round(y)}px`);
  }
  let measureFrame = 0;
  function queueMeasure() {
    if (!measureFrame) measureFrame = requestAnimationFrame(() => { measureFrame = 0; measure(); });
  }
  const shareButton = canvas?.parentElement?.querySelector('.ov-share');
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(queueMeasure);
    for (const node of [canvas, shareButton]) if (node) observer.observe(node);
  }
  window.addEventListener('resize', queueMeasure);
  window.addEventListener('orientationchange', queueMeasure);
  // El reproductor normal (no fullscreen) se scrollea verticalmente — un
  // ResizeObserver no nota ese cambio de posición (solo de tamaño), así que
  // sin esto LUMI quedaba "congelado" en la posición de la primera medición
  // (confirmado en vivo: aparecía fuera de pantalla tras hacer scroll).
  window.addEventListener('scroll', queueMeasure, { passive: true });

  function setPose(name) {
    if (suspended) return;
    if (!POSES[name] || name === currentPose) return;
    const node = faces.get(name);
    if (!node) return;
    if (!node.style.backgroundImage) node.style.backgroundImage = `url("${POSES[name]}")`;
    for (const face of faces.values()) face.classList.toggle('is-active', face === node);
    currentPose = name;
  }

  // Prioridad: un saludo en curso gana siempre (es una reacción corta a una
  // persona real interactuando, no debe competir con el resto). Si no, el
  // objetivo real de la sesión (dormir/meditar/estudiar) manda — tiene
  // sentido propio, nunca se reemplaza por "está sonando" (una sesión para
  // dormir con play no debe mostrarse "con energía"). Sin ese objetivo,
  // cae a dormida por inactividad, luego a "con energía" mientras suena algo
  // sin categoría contextual propia (relajarse/especiales), y por último al
  // parpadeo normal de idle.
  function applyPose() {
    if (greeting) return;
    if (contextGoal && GOAL_POSE[contextGoal]) { setPose(GOAL_POSE[contextGoal]); return; }
    if (sleeping) { setPose('dormir'); return; }
    if (isPlaying) { setPose('energia'); return; }
    setPose(idleEye);
  }

  // Parpadeo asimétrico: intervalos no perfectamente regulares entre
  // apertura/cierre — un metrónomo exacto es lo primero que delata un loop
  // mecánico. Se detiene solo (nunca se reprograma) mientras otra pose tenga
  // prioridad (ver applyPose) o con reduced-motion.
  function scheduleBlink() {
    clearTimeout(blinkTimer);
    if (motion.matches || suspended) return;
    const delay = BLINK_MIN_MS + Math.random() * (BLINK_MAX_MS - BLINK_MIN_MS);
    blinkTimer = setTimeout(() => {
      if (greeting || sleeping || isPlaying || (contextGoal && GOAL_POSE[contextGoal])) { scheduleBlink(); return; }
      idleEye = 'idle-closed';
      applyPose();
      setTimeout(() => {
        idleEye = 'idle-open';
        applyPose();
        scheduleBlink();
      }, BLINK_HOLD_MS);
    }, delay);
  }

  // "Nadie la está mirando": sin pose contextual, tras un rato sin que el
  // usuario mueva el puntero/toque/escriba en ninguna parte de la página,
  // LUMI se queda dormida — vuelve apenas hay actividad de nuevo.
  function noteActivity() {
    if (suspended) return;   // el 3D lleva su propia cuenta de inactividad
    if (sleeping) { sleeping = false; applyPose(); }
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!contextGoal || !GOAL_POSE[contextGoal]) { sleeping = true; applyPose(); }
    }, IDLE_SLEEP_MS);
  }
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel']) {
    window.addEventListener(type, noteActivity, { passive: true });
  }

  function greet() {
    if (greeting || greetCooldown || suspended) return;
    greeting = true;
    greetCooldown = true;
    setPose('saludo');
    orb.classList.add('is-greeting');
    setTimeout(() => {
      orb.classList.remove('is-greeting');
      greeting = false;
      applyPose();
    }, GREET_HOLD_MS);
    setTimeout(() => { greetCooldown = false; }, GREET_COOLDOWN_MS);
  }
  // Un solo listener cubre mouse (hover real = "lo apuntan") y touch/click
  // (tap = "lo tocan") — sin requerir mouse, sin distinguir el dato en sí.
  el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') greet(); });
  el.addEventListener('click', greet);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); greet(); } });

  function updateVisibility() {
    el.classList.toggle('is-enabled', enabled);
  }

  // El motor 3D (lumi-mascot.js) declara cuánto dura DE VERDAD su despedida.
  // Nunca por debajo de la salida del sprite: este mismo elemento es el que se
  // oculta en los dos casos, y acortarla cortaría la animación CSS del orbe.
  function setLeaveMs(ms) {
    const value = Number(ms);
    leaveMs = Number.isFinite(value) && value > LEAVE_2D_MS ? Math.round(value) : LEAVE_2D_MS;
  }

  function setEnabled(value) {
    const next = Boolean(value);
    writeEnabled(next);
    if (next === enabled) { onToggle?.(enabled); return; }
    enabled = next;
    if (enabled) {
      orb.classList.remove('is-leaving');
      el.style.pointerEvents = '';
      updateVisibility();
      queueMeasure();
      orb.classList.add('is-entering');
      setTimeout(() => orb.classList.remove('is-entering'), ENTER_MS);
    } else {
      // Se despide antes de ocultarse del todo — un display:none instantáneo
      // no deja ver ninguna transición, por eso la ocultación real se demora
      // hasta que termina el gesto (ver .lumi-orb.is-leaving en lumi.css y,
      // con el motor 3D, `despedida` en lumi3d-proto/states.js).
      // Mientras dura esa salida el elemento sigue en el DOM y es clicable
      // aunque ya no se vea: se le quitan los eventos de puntero para que no
      // quede un blanco invisible donde estaba LUMI (con la despedida 3D esa
      // ventana pasa de 0.7 s a 1.7 s, así que deja de ser despreciable).
      el.style.pointerEvents = 'none';
      orb.classList.add('is-leaving');
      setTimeout(() => { orb.classList.remove('is-leaving'); updateVisibility(); }, leaveMs);
    }
    onToggle?.(enabled);
  }
  function toggleEnabled() {
    setEnabled(!enabled);
    return enabled;
  }

  // El objetivo real de la sesión activa (main.js: goalOf(selected).id) —
  // nunca un supuesto efecto médico de la frecuencia, solo la categoría que
  // el propio catálogo ya usa para agrupar presets.
  function setGoal(goalId) {
    if (goalId === contextGoal) return;
    contextGoal = goalId;
    applyPose();
  }

  // El estado REAL de reproducción (main.js: updateStatus(), ya se llama en
  // cada cambio) — nunca inventa su propio "¿está sonando?".
  function setPlaying(value) {
    const next = Boolean(value);
    if (next === isPlaying) return;
    isPlaying = next;
    applyPose();
  }

  // Seguir cursor: un gesto, no un giro — pocos grados/píxeles, con
  // anticipación/desaceleración via la transición CSS (.lumi-orb.is-looking).
  // Nunca se guarda ni envía ninguna coordenada; solo mueve el propio orbe.
  let lookFrame = 0;
  function look(clientX, clientY) {
    if (lookFrame || suspended) return;
    lookFrame = requestAnimationFrame(() => {
      lookFrame = 0;
      if (motion.matches || greeting || suspended) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width) return;
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      const dx = clientX - cx, dy = clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = 6; // px máximos de traslación — un gesto, no un salto
      orb.style.setProperty('--lumi-look-x', `${(dx / dist) * reach}px`);
      orb.style.setProperty('--lumi-look-y', `${(dy / dist) * reach}px`);
      orb.style.setProperty('--lumi-look-r', `${Math.max(-5, Math.min(5, dx / 40))}deg`);
      orb.classList.add('is-looking');
    });
  }
  window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') look(e.clientX, e.clientY); }, { passive: true });

  // --- Relevo al motor 3D (lumi-mascot.js) --------------------------------
  // El sprite NO se desmonta: sigue siendo el respaldo permanente si el
  // contexto WebGL se pierde, y su elemento `.lumi` es el que posiciona el
  // canvas 3D. Solo se apagan sus animaciones (temporizadores de parpadeo/
  // inactividad y la lectura de layout de look()), que serían trabajo
  // invisible mientras el 3D dibuja encima.
  function suspend2D() {
    if (suspended) return;
    suspended = true;
    clearTimeout(blinkTimer);
    clearTimeout(idleTimer);
    orb.classList.remove('is-looking');
  }
  function resume2D() {
    if (!suspended) return;
    suspended = false;
    currentPose = null;            // fuerza un setPose() real al volver
    orb.classList.add('is-breathing');
    applyPose();
    scheduleBlink();
    noteActivity();
  }

  motion.addEventListener?.('change', scheduleBlink);
  setPose('idle-open');
  orb.classList.add('is-breathing');
  updateVisibility();
  queueMeasure();
  scheduleBlink();
  noteActivity();

  return {
    setEnabled,
    toggleEnabled,
    setGoal,
    setPlaying,
    isEnabled: () => enabled,
    // --- Solo para lumi-mascot.js (el envoltorio que elige motor). NO forma
    // parte de la API que consume el reproductor: wireLumi() de lumi-mascot.js
    // devuelve únicamente los cinco métodos de arriba.
    host: el,
    suspend2D,
    resume2D,
    setLeaveMs,
  };
}
