// LUMI — punto de entrada de la mascota del reproductor. Decide QUÉ motor la
// dibuja y expone al reproductor exactamente la misma API chica de siempre
// (`setEnabled`/`toggleEnabled`/`setGoal`/`setPlaying`/`isEnabled`), para que
// main.js no tenga que saber nada de esto: su único cambio es de qué archivo
// importa `wireLumi`.
//
// Dos motores:
//   · 2D (`./lumi.js`)  sprites WebP + CSS. Es lo que ya estaba en producción.
//                       Se monta SIEMPRE y al instante: hace de estado de carga
//                       mientras el 3D baja, y de respaldo permanente cuando el
//                       3D no corresponde o se cae.
//   · 3D (`./lumi-3d-view.js` → `../lumi3d-proto/scene.js` → three.js)
//                       el personaje real portado del kit. Llega por import()
//                       dinámico, nunca en el chunk principal.
//
// Por qué el 3D es perezoso SÍ O SÍ: three.js pesa ~129 KB gzip y el frontend
// ya arrastra un TBT alto documentado en el backlog de rendimiento. Meterlo en
// el chunk de arranque sería pagar parse+compile de JS en el hilo principal
// durante la carga crítica, por una mascota decorativa. Condición dura del
// hito, no una optimización opcional.

import { wireLumi as wireSprite } from './lumi.js';

/* --------------------------------------------------------------------- */
/* Interruptores de no-cargar-nunca                                       */
/* --------------------------------------------------------------------- */

// Escotilla de QA/soporte: `?lumi3d=0` en la URL o la clave en localStorage
// fuerzan el camino 2D sin tocar código (útil para aislar un problema visual o
// de rendimiento en un dispositivo concreto). `?lumi3d=1` fuerza el intento
// aunque haya reduced-motion/Save-Data, para poder verlo en revisión.
const OVERRIDE_KEY = 'vyneural_lumi3d_disabled';

function readOverride() {
  let value = null;
  try {
    const param = new URLSearchParams(location.search).get('lumi3d');
    if (param === '0') value = 'off';
    else if (param === '1') value = 'on';
  } catch (_) { /* URL rara: sigue el camino normal */ }
  if (value) return value;
  try { if (localStorage.getItem(OVERRIDE_KEY) === 'true') return 'off'; }
  catch (_) { /* sin almacenamiento: sigue el camino normal */ }
  return null;
}

// Se lee AL EVALUAR EL MÓDULO, no cuando toca decidir. main.js reescribe la
// query string con history.replaceState en cuanto resuelve el preset activo
// (`?state=meditacion`), así que para cuando dispara el requestIdleCallback el
// `?lumi3d=0` ya no está en la URL — leerlo tarde lo ignoraba en silencio.
// Encontrado en vivo: el parámetro no tenía ningún efecto.
const OVERRIDE = readOverride();

// `prefers-reduced-motion: reduce` ya apaga la respiración/parpadeo del sprite
// 2D (ver lumi.css). Un personaje 3D que respira, parpadea y mueve las alas sin
// parar es justo lo que esa preferencia pide evitar, así que con reduced-motion
// NO se carga el motor 3D en absoluto — no es solo una animación que se pueda
// congelar, es el módulo entero. De paso ahorra los 129 KB.
function prefersReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  catch (_) { return false; }
}

// Save-Data: 129 KB gzip de motor 3D para una mascota decorativa es exactamente
// lo que esa cabecera pide no descargar.
function saveDataOn() {
  const c = navigator.connection || navigator.webkitConnection;
  return !!(c && c.saveData);
}

/* --------------------------------------------------------------------- */
/* Detección de hardware: WebGL2 + render target RGBA16F REALMENTE         */
/* renderizable, ANTES de bajar un solo byte del motor                     */
/* --------------------------------------------------------------------- */

/**
 * El post-proceso (bloom del kit) necesita dibujar a medio flotante: en 8 bits
 * la luz se recorta a 1.0 antes del tonemap y el resplandor desaparece. El
 * prototipo solo miraba si la extensión estaba presente (`post.js`:
 * supportsHalfFloatTargets) y tenía `?post=0` como apagado MANUAL; esto es la
 * detección automática que faltaba, y corre sin three.js para poder decidir
 * antes del import().
 *
 * Se comprueba, en este orden:
 *   1. que haya contexto WebGL2 (el shader es GLSL ES 3.00, no hay camino GL1);
 *   2. que esté `EXT_color_buffer_half_float` o `EXT_color_buffer_float`;
 *   3. que un FBO con una textura RGBA16F dé FRAMEBUFFER_COMPLETE de verdad
 *      (hay drivers que exponen la extensión y luego el FBO sale incompleto);
 *   4. que un clear a un valor fuera del rango 0..1 sobreviva al redondeo —
 *      prueba de que el búfer es HDR y no 8 bits disfrazados. Este paso es
 *      "best effort": si el driver no deja leer ese formato, no se penaliza.
 *
 * El contexto de prueba se libera con WEBGL_lose_context en cuanto termina: los
 * navegadores limitan los contextos WebGL simultáneos (y el reproductor ya usa
 * uno para la cimática), así que dejarlo vivo podría costarle el contexto a
 * otro.
 */
function probeHdrWebGL2() {
  let gl = null;
  try {
    const canvas = document.createElement('canvas');
    // Etiqueta para poder distinguirlo en una sonda de contextos WebGL: este
    // contexto NACE para morir (se libera al final de la función), y sin
    // nombre se confunde con una pérdida de contexto real.
    canvas.className = 'lumi-hdr-probe';
    canvas.width = 2;
    canvas.height = 2;
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return { ok: false, reason: 'sin-webgl2' };

    if (!gl.getExtension('EXT_color_buffer_half_float')
      && !gl.getExtension('EXT_color_buffer_float')) {
      return { ok: false, reason: 'sin-color-buffer-float' };
    }

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 2, 2, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      return { ok: false, reason: 'fbo-rgba16f-incompleto' };
    }

    // Paso 4: ¿sobrevive un valor > 1.0? En RGBA8 se recortaría a 1.0.
    gl.clearColor(4, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const format = gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT);
    const type = gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE);
    if (format === gl.RGBA && type === gl.FLOAT) {
      const px = new Float32Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
      if (gl.getError() === gl.NO_ERROR && px[0] < 2) {
        return { ok: false, reason: 'rgba16f-recorta-a-ldr' };
      }
    }
    // Con otros formatos de lectura (p.ej. RGBA/HALF_FLOAT sin soporte de
    // readPixels) no se puede verificar y NO se penaliza: los pasos 1-3 ya son
    // la condición que de verdad usa el post-proceso.
    return { ok: true, reason: 'ok' };
  } catch (err) {
    return { ok: false, reason: `excepcion:${err && err.name}` };
  } finally {
    try { gl && gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    catch (_) { /* nada que liberar */ }
  }
}

/* --------------------------------------------------------------------- */
/* Momento de la carga                                                     */
/* --------------------------------------------------------------------- */

/**
 * Cuándo se dispara el import():
 *   `window.load` → PRIMERA interacción real → `requestIdleCallback` → visible
 *
 * Las tres puertas, y por qué cada una:
 *
 * 1. `load`. Garantiza que todo el arranque crítico del reproductor terminó
 *    (audio, catálogo, cimática), sin necesidad de un hook nuevo dentro de
 *    main.js — es decir, sin ampliar el diff del reproductor.
 *
 * 2. La primera interacción de verdad (scroll, puntero, tecla, toque).
 *    ESTA PUERTA SE AÑADIÓ DESPUÉS DE MEDIR, no por precaución: con solo
 *    `load` + idle el montaje caía dentro de la ventana que Lighthouse cuenta
 *    como TBT y se midió una regresión real — +420 ms de tareas largas
 *    atribuibles a LUMI (752 ms con, 332 ms sin, mismo build) concentradas
 *    entre t≈1.1 s y t≈1.6 s, y +685 ms de TBT en la mediana de 5 corridas.
 *    No era ruido. Esperar a la primera interacción saca ese trabajo de la
 *    carga en frío por completo: quien todavía está leyendo el hero no paga
 *    nada, y quien ya está usando el reproductor tiene que haber tocado algo
 *    (bajar hasta él ya cuenta) para llegar a ver la mascota.
 *    Consecuencia asumida y documentada: una visita que no toca NADA nunca
 *    carga el motor 3D y se queda con el orbe 2D. Es el intercambio correcto
 *    — esa visita tampoco está usando el reproductor, y mascota tiene igual.
 *
 * 3. `requestIdleCallback` después de la interacción, para no montar el
 *    personaje en el mismo fotograma en que la persona acaba de pulsar algo.
 *    El `timeout` de 2 s es la red de seguridad por si la página no se queda
 *    ociosa nunca.
 *
 * Y una pestaña en segundo plano no gasta datos ni CPU: se espera a que
 * vuelva a estar visible.
 */
const WAKE_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'];

function whenEngagedAfterLoad(fn) {
  const whenVisible = () => {
    if (document.visibilityState === 'visible') { fn(); return; }
    document.addEventListener('visibilitychange', function onVis() {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', onVis);
      fn();
    });
  };
  const afterLoad = () => {
    let armed = true;
    const fire = () => {
      if (!armed) return;
      armed = false;
      for (const type of WAKE_EVENTS) window.removeEventListener(type, fire);
      if (typeof requestIdleCallback === 'function') requestIdleCallback(whenVisible, { timeout: 2000 });
      else window.setTimeout(whenVisible, 600);
    };
    for (const type of WAKE_EVENTS) {
      window.addEventListener(type, fire, { passive: true });
    }
  };
  if (document.readyState === 'complete') afterLoad();
  else window.addEventListener('load', afterLoad, { once: true });
}

/* --------------------------------------------------------------------- */

export function wireLumi(options = {}) {
  const sprite = wireSprite(options);

  // Último valor conocido de las entradas del reproductor. El 3D puede llegar
  // minutos después del primer setGoal()/setPlaying(), así que hay que podérselo
  // volver a contar al montarlo o arrancaría en idle con la sesión ya en curso.
  let goal = null;
  let playing = false;
  // 'pending' → todavía no se intentó · 'loading' → import() en vuelo
  // 'active'  → el 3D dibuja · 'declined' → no corresponde (hardware/ajuste)
  // 'failed'  → se intentó y falló; NO se reintenta nunca
  let phase = 'pending';
  let view = null;
  let exitTimer = 0;

  function log(message, extra) {
    // Mismo criterio que el resto del reproductor: una sola línea, sin ruido.
    if (extra !== undefined) console.info(`[lumi] ${message}`, extra);
    else console.info(`[lumi] ${message}`);
  }

  /** El 3D se cae (contexto perdido, excepción en el bucle): vuelve el sprite. */
  function fallbackTo2D(reason) {
    phase = 'failed';
    const dying = view;
    view = null;
    sprite.host.classList.remove('is-3d', 'is-exiting-3d');
    // Sin motor 3D la salida vuelve a ser la del sprite (0.7 s): dejar la
    // duración larga haría esperar 1.7 s a un gesto que ya no existe.
    sprite.setLeaveMs(0);
    sprite.host.style.removeProperty('--lumi-exit-ms');
    sprite.resume2D();
    try { dying && dying.destroy(); } catch (_) { /* ya estaba roto */ }
    log(`3D desactivado, sigue el sprite 2D (${reason})`);
  }

  function maybeLoad3D() {
    if (phase !== 'pending') return;
    if (!sprite.isEnabled()) return;   // el toggle manda: nada que cargar

    if (OVERRIDE === 'off') { phase = 'declined'; log('3D desactivado por ajuste'); return; }
    if (OVERRIDE !== 'on') {
      if (prefersReducedMotion()) { phase = 'declined'; log('3D omitido: prefers-reduced-motion'); return; }
      if (saveDataOn()) { phase = 'declined'; log('3D omitido: Save-Data'); return; }
    }

    const probe = probeHdrWebGL2();
    if (!probe.ok) {
      // Respaldo permanente: ni se baja el chunk ni se reintenta más adelante.
      phase = 'declined';
      log(`3D omitido, sigue el sprite 2D (${probe.reason})`);
      return;
    }

    phase = 'loading';
    import('./lumi-3d-view.js')
      .then(({ createLumi3DView }) => {
        // Entre que arrancó el import() y que llegó el chunk el usuario pudo
        // apagar LUMI desde el menú ⋯. No se monta nada en ese caso: queda
        // 'pending' y se vuelve a intentar si lo reactiva.
        if (!sprite.isEnabled()) { phase = 'pending'; return; }
        const created = createLumi3DView({
          host: sprite.host,
          goal,
          playing,
          onReady: () => { sprite.suspend2D(); },
          onLost: (reason) => fallbackTo2D(reason),
        });
        // null = reventó al construir y ya llamó a onLost (phase = 'failed').
        if (!created) return;
        view = created;
        phase = 'active';
      })
      .catch((err) => {
        // Red caída a mitad, chunk corrupto, WebGL que revienta al construir:
        // el sprite ya está en pantalla y funcionando, así que no hay nada que
        // arreglar — solo dejar constancia y no reintentar.
        phase = 'failed';
        log('no se pudo cargar el motor 3D, sigue el sprite 2D', err);
      });
  }

  function setEnabled(value) {
    const next = Boolean(value);
    const was = sprite.isEnabled();
    if (!next && was && phase === 'active' && view) {
      // Despedida: el gesto `farewell` del kit (una reverencia). Dura 1.7 s —
      // el propio motor lo dice, no se copia el número aquí — contra los 0.7 s
      // que dura la salida del sprite 2D, así que la ocultación del widget se
      // alarga a esa medida en los TRES sitios que tienen que ir juntos:
      // el temporizador que para el bucle (aquí), el que hace display:none
      // (lumi.js, vía setLeaveMs) y la animación CSS de salida del canvas
      // (lumi.css, vía --lumi-exit-ms). Antes el gesto se cortaba a menos de
      // la mitad.
      const leaveMs = view.farewell() || 700;
      sprite.setLeaveMs(leaveMs);
      sprite.host.style.setProperty('--lumi-exit-ms', `${leaveMs}ms`);
      clearTimeout(exitTimer);
      sprite.host.classList.add('is-exiting-3d');
      // La clase NO se quita aquí a propósito: al terminar, el propio
      // sprite.setEnabled(false) ya puso el host en display:none, y quitarla
      // justo en ese mismo tick deja un fotograma con el canvas de vuelta a
      // opacidad 1 (el `forwards` de la animación desaparece con la clase).
      // Se quita al reactivar, más abajo.
      exitTimer = window.setTimeout(() => {
        if (view) view.setRunning(false);
      }, leaveMs);
    }
    sprite.setEnabled(next);
    if (next) {
      clearTimeout(exitTimer);
      sprite.host.classList.remove('is-exiting-3d');
      if (phase === 'active' && view) {
        // Primero soltar la despedida retenida y DESPUÉS arrancar el bucle:
        // así el primer fotograma que se dibuja al volver ya es el de la
        // transición de vuelta, no el último fotograma de la reverencia.
        view.clearFarewell();
        view.setRunning(true);
      } else if (phase === 'pending') maybeLoad3D();
    }
  }

  const api = {
    setEnabled,
    toggleEnabled() {
      setEnabled(!sprite.isEnabled());
      return sprite.isEnabled();
    },
    setGoal(goalId) {
      goal = goalId || null;
      sprite.setGoal(goalId);
      if (view) view.setGoal(goal);
    },
    setPlaying(value) {
      playing = Boolean(value);
      sprite.setPlaying(playing);
      if (view) view.setPlaying(playing);
    },
    isEnabled: () => sprite.isEnabled(),
  };

  whenEngagedAfterLoad(maybeLoad3D);

  // Sonda de verificación (no la usa el reproductor). Permite afirmar en una
  // prueba de navegador qué motor está vivo y por qué, sin inferirlo de
  // píxeles.
  if (typeof window !== 'undefined') {
    window.__lumiMascot = {
      phase: () => phase,
      probe: probeHdrWebGL2,
      view: () => view,
      stats: () => (view ? view.stats() : null),
    };
  }

  return api;
}
