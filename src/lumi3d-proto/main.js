/**
 * LUMI 3D · PROTOTIPO AISLADO — entrada de la página de validación.
 *
 * NO forma parte del build de producción: `vite.config.js` declara sus entradas
 * explícitamente y `lumi3d-proto.html` no está en esa lista, así que
 * `npm run build` lo ignora por completo. El dev server de Vite sí lo sirve.
 *
 * Query params:
 *   ?mode=states|shot3 states = máquina de estados del widget (por defecto);
 *                      shot3 = réplica literal de la toma
 *                      V5_01_respiraciones_09 del kit. `?mode=idle` se acepta
 *                      como alias histórico de `?mode=states&state=idle`.
 *   ?state=NOMBRE      FIJA un estado y salta la jerarquía de prioridad:
 *                      idle · dormir · meditar · estudiar · energia · saludo ·
 *                      despedida · despertar (este último arranca dormida y la
 *                      despierta al segundo 1, para poder ver la transición).
 *   ?goal=ID           objetivo de sesión, como `goalOf(selected).id` en la app
 *                      (dormir|meditar|concentrarse|aprender). A diferencia de
 *                      `?state=`, SÍ pasa por la jerarquía de prioridad.
 *   ?playing=1         "está sonando algo" → estado energía (prioridad baja).
 *   ?demo=4            cicla por todos los estados cada 4 s (0 = apagado).
 *   ?sleep=0           desactiva el auto-dormir por inactividad (25 s).
 *   ?size=200          lado del canvas en CSS px
 *   ?detail=1          multiplicador de subdivisión de la geometría
 *   ?ss=2              supersampling sobre devicePixelRatio
 *   ?maxdpr=3          tope del ratio de píxel real (ver `MAX_PIXEL_RATIO`)
 *   ?bg=render|dark|transparent
 *   ?part=full|head|nowings|nohalo   qué se construye (para medir por bloque)
 *   ?post=1|0          post-proceso completo (bloom+viñeta+tonemap)
 *   ?bloom=1|0         solo el bloom
 *   ?vig=1|0           viñeta radial
 *   ?floor=1|0         oscurecido del tercio inferior (por defecto solo shot3)
 *   ?grain=1|0         grano de película
 *   ?msaa=4            muestras del búfer de belleza
 */
import { Lumi3D } from './scene.js';
import { STATES } from './states.js';

const params = new URLSearchParams(location.search);
const flag = (name, def) => (params.has(name) ? params.get(name) !== '0' : def);
const mode = params.get('mode') === 'shot3' ? 'shot3' : 'states';

// `?state=despertar` no es un estado: es la transición de salida de `dormir`.
// Se monta como un guion corto (arranca dormida, se la despierta al segundo 1)
// porque es la única forma de verla aislada.
const rawState = params.get('state') || (params.get('mode') === 'idle' ? 'idle' : '');
const wakeDemo = rawState === 'despertar';
const initialState = wakeDemo ? 'dormir' : (STATES[rawState] ? rawState : null);

const size = Number(params.get('size') || (mode === 'shot3' ? 480 : 300));
const detail = Number(params.get('detail') || 1);
const supersample = Number(params.get('ss') || 2);
const part = params.get('part') || 'full';

const canvas = document.getElementById('lumi-canvas');
const stage = document.getElementById('stage');

document.body.dataset.bg = params.get('bg') || 'render';

let lumi;
try {
  lumi = new Lumi3D(canvas, {
    mode,
    state: initialState,
    size,
    detail,
    supersample,
    maxPixelRatio: params.has('maxdpr') ? Number(params.get('maxdpr')) : undefined,
    wings: part !== 'head' && part !== 'nowings',
    halo: part !== 'head' && part !== 'nohalo',
    post: flag('post', true),
    bloom: flag('bloom', true),
    vignette: flag('vig', true) ? 1 : 0,
    floor: params.has('floor') ? (params.get('floor') !== '0' ? 1 : 0) : undefined,
    grain: flag('grain', true) ? 1 : 0,
    msaa: Number(params.get('msaa') || 4),
  });
} catch (err) {
  document.getElementById('hud').textContent = `ERROR: ${err.message}`;
  throw err;
}

stage.style.width = `${canvas.clientWidth || size}px`;

/* ------------------------------------------------------------------ */
/* Máquina de estados: entradas del mundo exterior                     */
/* ------------------------------------------------------------------ */
const machine = lumi.states;      // null en ?mode=shot3
if (machine) {
  if (params.has('goal')) machine.setGoal(params.get('goal'));
  if (flag('playing', false)) machine.setPlaying(true);
  machine.autoSleep = flag('sleep', true);
}

// Reloj de animación: lo necesitan tanto el bucle como los disparadores
// (saludo/despedida/actividad), que tienen que usar el MISMO reloj que la
// máquina o el tiempo local de los gestos saldría desfasado.
let t0 = performance.now();
let frozenT = null;
const clock = () => (frozenT !== null ? frozenT : (performance.now() - t0) / 1000);

// --- seguimiento del puntero (mirada) ---
let pointerActive = false;
function onPointer(e) {
  const r = canvas.getBoundingClientRect();
  // NDC relativo al canvas, pero con un radio de influencia mayor que el
  // propio widget: si no, la mirada satura en cuanto el cursor lo roza.
  const reach = Math.max(r.width, r.height) * 2.6;
  const x = (e.clientX - (r.left + r.width / 2)) / reach;
  const y = -(e.clientY - (r.top + r.height / 2)) / reach;
  lumi.pointer = { x: x * 2, y: y * 2 };
  pointerActive = true;
}
window.addEventListener('pointermove', onPointer, { passive: true });
window.addEventListener('pointerleave', () => { lumi.pointer = null; pointerActive = false; });

// `noteActivity()` de lumi.js:173 — los mismos cuatro eventos.
for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel']) {
  window.addEventListener(type, () => machine?.noteActivity(clock()), { passive: true });
}
// `greet()` de lumi.js:192 — hover real o tap sobre el propio LUMI.
canvas.addEventListener('pointerenter', (e) => {
  if (e.pointerType !== 'touch') machine?.greet(clock());
});
canvas.addEventListener('click', () => machine?.greet(clock()));

// --- controles de inspección 3D ---
const orbitInput = document.getElementById('orbit');
const autoInput = document.getElementById('auto-orbit');
orbitInput.addEventListener('input', () => {
  lumi.orbitAz = (Number(orbitInput.value) * Math.PI) / 180;
  autoInput.checked = false;
});

/* ------------------------------------------------------------------ */
/* Demo: cicla por todos los estados (una pasada = todas las capturas)  */
/* ------------------------------------------------------------------ */
/**
 * El guion no es solo "lock a cada estado": el tramo `dormir` dispara un
 * saludo a mitad para que se vea EN VIVO que el saludo gana la prioridad y
 * que al soltarlo se vuelve a dormir, y el tramo siguiente sale de `dormir`
 * sin lock para que se vea la curva `despertar` del kit.
 */
const DEMO_STEPS = [
  { state: 'idle' },
  { state: 'energia' },
  { state: 'meditar' },
  { state: 'estudiar' },
  { state: 'dormir', greetAt: 0.45 },   // prioridad: saludo > dormir
  { state: 'idle', label: 'despertar' },
  { state: 'idle', farewell: true, label: 'despedida' },
];
const demoSeconds = Number(params.get('demo') || 0);
let demoStep = -1;
let demoNextAt = 0;
let demoGreeted = false;

function runDemo(t) {
  if (!machine || demoSeconds <= 0) return;
  if (t >= demoNextAt) {
    demoStep = (demoStep + 1) % DEMO_STEPS.length;
    demoNextAt = t + demoSeconds;
    demoGreeted = false;
    const step = DEMO_STEPS[demoStep];
    machine.clearTransient();
    machine.lock(step.state);
    if (step.farewell) machine.farewell(t);
  }
  // El primer `now` de requestAnimationFrame puede ser ANTERIOR al
  // performance.now() con que se fijó t0 (el sello de rAF es el del inicio del
  // fotograma), así que los primeros t pueden salir negativos y el paso aún no
  // haber arrancado. Visto en vivo como un TypeError en consola.
  if (demoStep < 0) return;
  const step = DEMO_STEPS[demoStep];
  if (step.greetAt && !demoGreeted && t >= demoNextAt - demoSeconds * (1 - step.greetAt)) {
    demoGreeted = true;
    machine.greet(t);
  }
}

// --- bucle ---
const hud = document.getElementById('hud');
let last = t0;
let frames = 0;
let fpsAccum = 0;
let fps = 0;
let paused = false;

// Muestreo para la métrica de FPS que se reporta
let sample = null;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (paused) return;

  const t = frozenT !== null ? frozenT : (now - t0) / 1000;

  if (autoInput.checked && mode !== 'shot3') {
    lumi.orbitAz = Math.sin(t * 0.55) * 0.55;
    orbitInput.value = String(Math.round((lumi.orbitAz * 180) / Math.PI));
  }

  // `?state=despertar`: arranca dormida y se la despierta al segundo 1.
  if (wakeDemo && machine && machine.locked === 'dormir' && t >= 1) machine.lock('idle');
  runDemo(t);

  lumi.update(t, dt);
  lumi.render();

  frames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    fps = frames / fpsAccum;
    frames = 0;
    fpsAccum = 0;
    const postLabel = !lumi.post
      ? (lumi.hdrSupported ? 'post off' : 'post off (sin RGBA16F)')
      : `post ${lumi.post.bloom ? 'bloom+viñeta' : 'viñeta'} · msaa ${lumi.post.msaa}`;
    const v = lumi.view;
    const stateLabel = v
      ? `estado ${v.state}${v.blending ? ` ←${v.blending}${v.waking ? ' (despertar)' : ''}` : ''}`
      : `modo ${mode}`;
    hud.textContent =
      `${fps.toFixed(1)} fps · ${lumi.triangles.toLocaleString('es-CL')} tris · `
      + `${lumi.vertices.toLocaleString('es-CL')} verts · ${lumi.drawCalls} draws · `
      + `${canvas.width}x${canvas.height} px · ${stateLabel} · ${part} · ${postLabel}`;
  }

  if (sample) {
    sample.frames++;
    sample.dt += dt;
    if (now >= sample.until) {
      sample.resolve({
        seconds: sample.dt,
        frames: sample.frames,
        fps: sample.frames / sample.dt,
      });
      sample = null;
    }
  }
}
requestAnimationFrame(frame);

// --- API para automatización/verificación ---
window.__lumi3d = {
  stats: () => ({
    three: lumi.renderer.info,
    triangles: lumi.triangles,
    vertices: lumi.vertices,
    drawCalls: lumi.drawCalls,
    canvas: { w: canvas.width, h: canvas.height, cssW: canvas.clientWidth },
    fps,
    mode,
    detail,
    part,
    pointerActive,
    state: lumi.view ? lumi.view.state : null,
    base: lumi.view ? lumi.view.base : null,
    blending: lumi.view ? lumi.view.blending : null,
    glContext: lumi.renderer.getContext().constructor.name,
    shaderOk: lumi.renderer.info.render.triangles > 0,
    hdrSupported: lumi.hdrSupported,
    post: lumi.post
      ? { bloom: lumi.post.bloom, msaa: lumi.post.msaa,
        beauty: `${lumi.post.beauty.width}x${lumi.post.beauty.height}`,
        levels: lumi.post.levels.map((l) => `${l.width}x${l.height}`) }
      : null,
  }),
  /** Enciende/apaga el bloom sin recargar (capturas con/sin). */
  setBloom(on) { if (lumi.post) lumi.post.bloom = !!on; },
  setPost(on) { lumi.setPostEnabled(!!on); },
  setPostUniform(name, value) { if (lumi.post) lumi.post.setUniform(name, value); },
  setOrbitDeg(deg) {
    autoInput.checked = false;
    lumi.orbitAz = (deg * Math.PI) / 180;
    orbitInput.value = String(deg);
  },
  setPointer(x, y) { lumi.pointer = x === null ? null : { x, y }; },

  /* --- máquina de estados ------------------------------------------ */
  /** Nombres válidos para `setState()`/`?state=`. */
  states: Object.keys(STATES),
  /** Fija un estado saltándose la prioridad (null = vuelve a la jerarquía). */
  setState(name) { machine?.lock(name); return machine?.resolveBase(); },
  /** Lo que haría la jerarquía ahora mismo, sin tocar nada. */
  resolve() { return machine?.resolveBase(); },
  /** Entradas reales del producto (pasan POR la jerarquía, no la saltan). */
  setGoal(id) { machine?.setGoal(id); },
  setPlaying(on) { machine?.setPlaying(on); },
  /** Fuerza el "nadie la mira hace 25 s" sin tener que esperarlos. */
  sleepNow() { if (machine) { machine.lastActivity = -1e9; machine.sleeping = true; } },
  activity() { machine?.noteActivity(clock()); },
  greet() { return machine?.greet(clock()); },
  farewell() { return machine?.farewell(clock()); },
  clearTransient() { machine?.clearTransient(); },
  /** Instantánea de la máquina, para aserciones en la automatización. */
  machine: () => (machine ? {
    node: machine.node.name,
    from: machine.node.from ? machine.node.from.name : null,
    transient: machine.transient ? machine.transient.name : null,
    base: machine.baseName,
    resolved: machine.resolveBase(),
    locked: machine.locked,
    goal: machine.goal,
    playing: machine.playing,
    sleeping: machine.sleeping,
    haloSpin: Number(machine.haloSpin.toFixed(4)),
    pulses: machine.pulses.length,
    blinks: machine.blinks.length,
  } : null),
  /** Congela el reloj de animación: imprescindible para capturas comparables. */
  freeze(t) { frozenT = t; },
  unfreeze() { frozenT = null; t0 = performance.now(); },
  setAuto(on) { autoInput.checked = !!on; },
  measureFps(ms = 5000) {
    return new Promise((resolve) => {
      sample = { until: performance.now() + ms, frames: 0, dt: 0, resolve };
    });
  },
  /**
   * Coste real de un fotograma, sin depender de requestAnimationFrame.
   * rAF se estrangula cuando la pestaña no está visible (headless, segundo
   * plano), así que una medición basada en rAF no dice nada del coste real.
   * Aquí se hace update+render en bucle cerrado y se fuerza `gl.finish()`
   * para que el tiempo incluya el trabajo de GPU y no solo el encolado.
   */
  benchmark(frames = 200, warmup = 30) {
    const gl = lumi.renderer.getContext();
    // Los relojes sintéticos de abajo (t = 100 + i/60) superan los 25 s de
    // inactividad y harían que el banco midiera `dormir` creyendo medir otra
    // cosa. Se congela la jerarquía mientras dura la medición.
    const sleepWas = machine ? machine.autoSleep : null;
    if (machine) machine.autoSleep = false;
    const px = new Uint8Array(4);
    // readPixels de 1 px fuerza una sincronización REAL con la GPU. gl.finish()
    // no sirve: en Chrome/ANGLE pasa por el command buffer y vuelve antes de
    // que el trabajo haya terminado de verdad (medimos 0.066 ms/frame, absurdo).
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);

    const runBoth = (n, t0) => {
      for (let i = 0; i < n; i++) {
        lumi.update(t0 + i / 60, 1 / 60);
        lumi.render();
        sync();
      }
    };
    const runCpu = (n, t0) => {
      for (let i = 0; i < n; i++) lumi.update(t0 + i / 60, 1 / 60);
    };

    runBoth(warmup, 0);

    const a0 = performance.now();
    runBoth(frames, 100);
    const a1 = performance.now();

    const b0 = performance.now();
    runCpu(frames, 500);
    const b1 = performance.now();

    // Tiempo de GPU puro, si el driver expone la extensión.
    let gpuMs = null;
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (ext) {
      const q = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      for (let i = 0; i < 20; i++) { lumi.update(900 + i / 60, 1 / 60); lumi.render(); }
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      sync();
      if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)
          && !gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        gpuMs = Number((gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 / 20).toFixed(3));
      }
      gl.deleteQuery(q);
    }

    const frameMs = (a1 - a0) / frames;
    const cpuMs = (b1 - b0) / frames;
    if (machine) machine.autoSleep = sleepWas;
    return {
      frames,
      frameMs: Number(frameMs.toFixed(3)),           // update + render + sync GPU
      cpuUpdateMs: Number(cpuMs.toFixed(3)),         // solo la matemática en JS
      gpuMs,                                          // solo GPU, si hay extensión
      fpsHeadroom: Number((1000 / frameMs).toFixed(0)),
      budget60fps: `${((frameMs / 16.67) * 100).toFixed(1)}% de 16.67ms`,
      canvasPx: `${canvas.width}x${canvas.height}`,
      triangles: lumi.triangles,
      drawCalls: lumi.drawCalls,
      state: lumi.view ? lumi.view.state : mode,
      visibility: document.visibilityState,
    };
  },
  /**
   * Tiempo de GPU puro (EXT_disjoint_timer_query_webgl2), en ms por fotograma.
   *
   * Es la única medida estable en esta máquina: el reloj de la iGPU sube y baja
   * entre medidas y cualquier cronómetro de CPU (incluido readPixels como
   * sincronización) acaba midiendo la gestión de frecuencia, no el trabajo.
   * `TIME_ELAPSED_EXT` cuenta el tiempo que la GPU estuvo ocupada.
   *
   * El resultado de una query NO está disponible en el mismo fotograma: hay que
   * sondearlo, por eso esto es asíncrono (la versión síncrona de `benchmark()`
   * siempre devolvía null).
   */
  async gpuFrameMs(frames = 60, { warmup = 20, timeoutMs = 3000 } = {}) {
    const gl = lumi.renderer.getContext();
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (!ext) return null;
    const sleepWas = machine ? machine.autoSleep : null;
    if (machine) machine.autoSleep = false;   // ver el comentario en benchmark()
    for (let i = 0; i < warmup; i++) { lumi.update(i / 60, 1 / 60); lumi.render(); }
    const q = gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    for (let i = 0; i < frames; i++) { lumi.update(100 + i / 60, 1 / 60); lumi.render(); }
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    gl.flush();
    const tq = performance.now();
    for (;;) {
      if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      if (performance.now() - tq > timeoutMs) {
        gl.deleteQuery(q);
        if (machine) machine.autoSleep = sleepWas;
        return null;
      }
      await new Promise((r) => setTimeout(r, 16));
    }
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
    const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
    gl.deleteQuery(q);
    if (machine) machine.autoSleep = sleepWas;
    if (disjoint) return null;   // la GPU cambió de contexto: medida inválida
    return Number((ns / 1e6 / frames).toFixed(4));
  },
  /**
   * Desglose del coste del post-proceso: la misma escena medida tres veces.
   *   directo  → sin render target, tonemap dentro del shader de material
   *   viñeta   → RGBA16F + MSAA + composición, SIN la pirámide de bloom
   *   completo → lo anterior + los 7 pasos de reducción y las 6 muestras
   * La resta `completo − viñeta` es el coste del bloom; `viñeta − directo` es
   * lo que cuesta pasar por un render target en vez de dibujar al lienzo.
   */
  benchmarkPost(frames = 200) {
    const out = {};
    const run = () => window.__lumi3d.benchmark(frames, 30);
    const hadPost = !!lumi.post && !lumi._postOff;
    const hadBloom = lumi.post ? lumi.post.bloom : false;

    lumi.setPostEnabled(false);
    out.directo = run();
    if (lumi.post) {
      lumi.setPostEnabled(true);
      lumi.post.bloom = false;
      out.vigneta = run();
      lumi.post.bloom = true;
      out.completo = run();
      out.costeBloomMs = Number((out.completo.frameMs - out.vigneta.frameMs).toFixed(3));
      out.costeRenderTargetMs = Number((out.vigneta.frameMs - out.directo.frameMs).toFixed(3));
      if (out.completo.gpuMs != null && out.vigneta.gpuMs != null) {
        out.costeBloomGpuMs = Number((out.completo.gpuMs - out.vigneta.gpuMs).toFixed(3));
        out.costeRenderTargetGpuMs = Number((out.vigneta.gpuMs - out.directo.gpuMs).toFixed(3));
      }
      lumi.post.bloom = hadBloom;
    }
    lumi.setPostEnabled(hadPost);
    return out;
  },
};
console.log('[lumi3d-proto] listo', window.__lumi3d.stats());
