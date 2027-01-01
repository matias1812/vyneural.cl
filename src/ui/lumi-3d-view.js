// LUMI 3D — la vista del reproductor. ESTE MÓDULO ES EL CHUNK PEREZOSO: es el
// único punto de todo el reproductor que importa three.js, y solo se carga por
// `import()` desde lumi-mascot.js (nunca estáticamente, ver ahí el porqué).
//
// Responsabilidad acotada: montar el motor dentro del elemento `.lumi` que ya
// creó el sprite 2D, conectarle las MISMAS entradas que tiene el 2D
// (puntero/actividad/saludo) y gobernar su bucle. El personaje, el shader, el
// post-proceso y la máquina de estados vienen tal cual del prototipo validado
// en los hitos anteriores (`../lumi3d-proto/`): aquí no se reimplementa nada de
// eso.
//
// Nota de nombre: el motor sigue viviendo en `src/lumi3d-proto/` aunque ya no
// sea un prototipo. Renombrar la carpeta se dejó para el cierre del hito (toca
// las rutas que PLAN.md documenta en tres iteraciones) y no aporta nada a la
// integración en sí.

import { Lumi3D } from '../lumi3d-proto/scene.js';
import { STATES } from '../lumi3d-proto/states.js';

/**
 * Duración REAL del gesto de despedida, leída de la definición del estado —
 * no una copia a mano. Es el número que lumi-mascot.js usa para que la salida
 * del widget no corte la reverencia (y el que viaja a la animación CSS vía
 * `--lumi-exit-ms`). `states.js` ya está dentro de este mismo chunk perezoso
 * (scene.js lo importa), así que leerlo aquí no cuesta un byte más.
 */
export const FAREWELL_MS = Math.round(STATES.despedida.transient.duration * 1000);

/**
 * Subdivisión de la geometría. El kit completo (detail = 1) son 384.948
 * triángulos, que es la fidelidad que se verificó 1:1 contra el original pero
 * está pensada para un render de pantalla completa. A tamaño de widget
 * (84 px CSS, 168-252 px de búfer según dpr) la malla cae muy por debajo de un
 * triángulo por píxel mucho antes de llegar ahí, así que se usa la escala que
 * el hito anterior ya midió como "no rompe el look a tamaño de widget".
 * El coste que de verdad importa aquí no es dibujarla sino CONSTRUIRLA: son
 * Float32Array generados en JS en el hilo principal, es decir TBT.
 */
const WIDGET_DETAIL = 0.3;

/** Lado por defecto si el host está oculto justo al montar (ver lumi.css). */
const FALLBACK_SIZE = 84;

/**
 * @param {object} opts
 *   host      el elemento `.lumi` que creó el sprite 2D (ya posicionado)
 *   goal      último `goalOf(selected).id` conocido
 *   playing   último estado real de reproducción conocido
 *   onReady   se llama cuando el 3D ya pintó y toma el relevo
 *   onLost    se llama si hay que volver al 2D para siempre
 */
export function createLumi3DView({ host, goal, playing, onReady, onLost }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'lumi-3d';
  // El `.lumi` ya es role="img" con aria-label="LUMI": el canvas no debe
  // añadir un segundo nodo al árbol de accesibilidad.
  canvas.setAttribute('aria-hidden', 'true');

  const sizeOf = () => host.offsetWidth || lastSize || FALLBACK_SIZE;
  let lastSize = 0;

  let engine;
  try {
    engine = new Lumi3D(canvas, {
      mode: 'states',
      size: sizeOf(),
      detail: WIDGET_DETAIL,
      supersample: 2,   // el tope real lo aplica scene.js (maxPixelRatio)
    });
  } catch (err) {
    onLost(`no se pudo construir el motor: ${err && err.message}`);
    return null;
  }
  lastSize = sizeOf();

  const machine = engine.states;
  if (goal) machine.setGoal(goal);
  if (playing) machine.setPlaying(true);

  /* --- bucle ---------------------------------------------------------- */
  // El reloj se ACUMULA (t += dt) en vez de derivarse de performance.now():
  // así una pausa larga (pestaña en segundo plano, LUMI fuera de pantalla tras
  // scrollear) no produce un salto de minutos en el tiempo de animación, que
  // la máquina de estados usa para programar parpadeos y pulsos.
  let t = 0;
  let last = 0;
  let raf = 0;
  let destroyed = false;
  let revealed = false;
  let framesDrawn = 0;

  // Tres condiciones independientes, todas necesarias para dibujar.
  let wanted = true;                 // el toggle del menú ⋯
  let onscreen = !host.classList.contains('is-offscreen');
  let visible = document.visibilityState === 'visible';

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    t += dt;
    try {
      engine.update(t, dt);
      engine.render();
    } catch (err) {
      cancelAnimationFrame(raf);
      raf = 0;
      onLost(`excepción en el bucle: ${err && err.message}`);
      return;
    }
    framesDrawn++;
    // El relevo se hace recién con DOS fotogramas pintados: uno no basta
    // porque el primero es el que compila/sube lo que falte y el compositor
    // todavía no lo ha mostrado — revelarlo ahí deja ver un hueco transparente
    // donde estaba el orbe. Con el segundo ya hay imagen compuesta debajo, y la
    // transición de opacidad de lumi.css cruza sprite→3D sin vacío intermedio.
    if (!revealed && framesDrawn >= 2) {
      revealed = true;
      host.classList.add('is-3d');
      onReady();
    }
  }

  function sync() {
    const run = !destroyed && wanted && onscreen && visible;
    if (run && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  /* --- tamaño --------------------------------------------------------- */
  // El lado del `.lumi` cambia con los breakpoints de lumi.css (84 px → 60 px
  // en pantallas angostas/landscape bajo). Se observa el propio host en vez de
  // duplicar esos breakpoints aquí. Un ancho 0 es el host oculto
  // (display:none por el toggle o por .is-offscreen), no un tamaño real.
  let resizeFrame = 0;
  function applySize() {
    resizeFrame = 0;
    const size = host.offsetWidth;
    if (!size || size === lastSize) return;
    lastSize = size;
    engine.setSize(size);
  }
  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (!resizeFrame) resizeFrame = requestAnimationFrame(applySize);
    });
    resizeObserver.observe(host);
  }

  /* --- visibilidad ----------------------------------------------------- */
  // `.is-offscreen` lo pone measure() de lumi.js cuando el canvas del
  // visualizador sale del viewport al scrollear. Se escucha el atributo class
  // en vez de leer layout cada fotograma: leer `offsetWidth` en el bucle sería
  // exactamente el layout thrashing que el backlog de rendimiento ya documenta
  // para starfield.js.
  const classObserver = new MutationObserver(() => {
    const next = !host.classList.contains('is-offscreen');
    if (next === onscreen) return;
    onscreen = next;
    sync();
  });
  classObserver.observe(host, { attributes: true, attributeFilter: ['class'] });

  function onVisibility() {
    visible = document.visibilityState === 'visible';
    sync();
  }
  document.addEventListener('visibilitychange', onVisibility);

  /* --- entradas: las mismas cuatro que el sprite 2D -------------------- */
  function onPointerMove(e) {
    if (e.pointerType !== 'touch') {
      // NDC relativo al canvas con un radio de influencia mayor que el propio
      // widget — si no, la mirada satura en cuanto el cursor lo roza.
      const r = canvas.getBoundingClientRect();
      if (r.width) {
        const reach = Math.max(r.width, r.height) * 2.6;
        engine.pointer = {
          x: ((e.clientX - (r.left + r.width / 2)) / reach) * 2,
          y: (-(e.clientY - (r.top + r.height / 2)) / reach) * 2,
        };
      }
    }
    machine.noteActivity(t);
  }
  function onActivity() { machine.noteActivity(t); }
  function onPointerLeaveWindow() { engine.pointer = null; }
  function onGreetPointer(e) { if (e.pointerType !== 'touch') machine.greet(t); }
  function onGreetClick() { machine.greet(t); }
  function onGreetKey(e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); machine.greet(t); }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeaveWindow, { passive: true });
  for (const type of ['pointerdown', 'keydown', 'wheel']) {
    window.addEventListener(type, onActivity, { passive: true });
  }
  host.addEventListener('pointerenter', onGreetPointer);
  host.addEventListener('click', onGreetClick);
  host.addEventListener('keydown', onGreetKey);

  /* --- pérdida de contexto --------------------------------------------- */
  // El reproductor ya tiene un contexto WebGL vivo (la cimática, en un canvas
  // propio fuera del DOM). Si el navegador decide matar el nuestro —límite de
  // contextos simultáneos, el sistema recuperando la GPU— no se intenta
  // restaurar: se vuelve al sprite 2D y ahí se queda. Restaurar implicaría
  // reconstruir toda la geometría y volver a arriesgar el contexto del motor
  // de cimática, que es el que de verdad importa en esta página.
  function onContextLost(event) {
    event.preventDefault();
    onLost('webglcontextlost');
  }
  canvas.addEventListener('webglcontextlost', onContextLost);

  host.appendChild(canvas);
  sync();

  return {
    setGoal(id) { machine.setGoal(id); },
    setPlaying(value) { machine.setPlaying(value); },
    /**
     * Reverencia de despedida del kit (al apagar LUMI desde el menú ⋯).
     * Devuelve cuántos ms dura, para que quien la dispara sepa cuánto tiene
     * que esperar antes de ocultar el widget.
     */
    farewell() { machine.farewell(t); return FAREWELL_MS; },
    /**
     * Suelta la despedida retenida. La despedida es `hold: true` (se queda en
     * su último fotograma a propósito, ver states.js), así que sin esto al
     * volver a encender LUMI reaparecía congelada en la reverencia, con los
     * ojos cerrados, hasta que alguien la tocara — el `greet()` era lo único
     * que la descongelaba. Al soltarla, la máquina vuelve al estado que
     * corresponda con el `fadeOut` propio del gesto (0.45 s), no de golpe.
     */
    clearFarewell() { machine.clearTransient(); },
    setRunning(value) { wanted = Boolean(value); sync(); },
    stats() {
      return {
        triangles: engine.triangles,
        vertices: engine.vertices,
        drawCalls: engine.drawCalls,
        detail: WIDGET_DETAIL,
        cssSize: lastSize,
        buffer: `${canvas.width}x${canvas.height}`,
        pixelRatio: engine.renderer.getPixelRatio(),
        devicePixelRatio: window.devicePixelRatio || 1,
        hdrSupported: engine.hdrSupported,
        post: engine.post ? { bloom: engine.post.bloom, msaa: engine.post.msaa } : null,
        running: !!raf,
        revealed,
        framesDrawn,
        state: engine.view ? engine.view.state : null,
        machine: {
          base: machine.baseName,
          resolved: machine.resolveBase(),
          goal: machine.goal,
          playing: machine.playing,
          sleeping: machine.sleeping,
        },
      };
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      sync();
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      if (resizeObserver) resizeObserver.disconnect();
      classObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeaveWindow);
      for (const type of ['pointerdown', 'keydown', 'wheel']) {
        window.removeEventListener(type, onActivity);
      }
      host.removeEventListener('pointerenter', onGreetPointer);
      host.removeEventListener('click', onGreetClick);
      host.removeEventListener('keydown', onGreetKey);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.remove();
      try { engine.dispose(); } catch (_) { /* contexto ya perdido */ }
    },
  };
}
