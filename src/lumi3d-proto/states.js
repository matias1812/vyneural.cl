/**
 * LUMI 3D · PROTOTIPO AISLADO — máquina de estados.
 *
 * Porta a 3D los mismos estados que la versión 2D en producción
 * (`src/ui/lumi.js`): idle, dormir, meditar, estudiar, energía, saludo,
 * despedida (+ `despertar`, que en 2D no existe y aquí sí porque el kit tiene
 * una curva propia para ello). La PRIORIDAD entre estados se porta tal cual de
 * `applyPose()` de `lumi.js` — es una decisión de producto ya tomada.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * DE DÓNDE SALE CADA ESTADO
 * ──────────────────────────────────────────────────────────────────────────
 * El kit (`movimiento.py`) tiene una toma dedicada para tres de ellos. El
 * mapeo índice↔nombre sale del array `names` de las líneas 6-9 y está
 * CONFIRMADO por la semántica del propio código:
 *
 *   11 V7_dormir     energy=.055 · close=1 · fold=1   (duerme, alas plegadas)
 *   12 V7_despertar  wake=cue(t,.85,2.58) · fold=1-wake · párpados que se abren
 *   13 V7_meditar    energy=.055 · close=1 · fold=0   (medita, alas desplegadas)
 *   14 V7_estudiar   gaze/turn barriendo · look=-.66  (lee, cabeza gacha)
 *   15 V7_pc         (no se usa: es LUMI frente al monitor, otra escenografía)
 *
 * `energia`, `saludo` y `despedida` NO tienen índice propio en el kit; están
 * diseñados con el mismo lenguaje de movimiento (anticipación, campanas,
 * asimetría) y cada decisión queda justificada en su bloque.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * CÓMO SE RE-FASEA UNA TOMA DE 4 s A UN BUCLE INFINITO
 * ──────────────────────────────────────────────────────────────────────────
 * Misma regla que ya se aplicó al idle en el hito anterior, ahora explícita:
 *
 *   · `A*sin(k*t + φ)`        → VERBATIM. Ya es continuo y periódico.
 *   · `A - B*cue(t, s, e)`    → su valor ASENTADO (`A - B`). Las rampas `cue`
 *                               del kit son transiciones de entrada de la toma
 *                               que saturan antes del segundo 4; repetirlas en
 *                               bucle daría un salto cada 4 s.
 *   · `A*bell(t, c, w)`       → un oscilador lento de amplitud comparable, o
 *                               se cuelga del calendario periódico de pulsos
 *                               si es un golpe (el "beat" del aleteo).
 *   · `orbit`                 → en el kit es el AZIMUT DE CÁMARA (y de rebote
 *                               entra en `yaw`). En un widget la cámara no
 *                               orbita sola: se sustituye por el mismo seno
 *                               lento que ya usaba el idle y el azimut real
 *                               queda en manos del control de inspección.
 *
 * Todos los osciladores se evalúan con el reloj GLOBAL `t`, nunca con el
 * tiempo local del estado. Así cambiar de estado no re-arranca ninguna fase:
 * lo único que cambia es la AMPLITUD, y de eso se encarga la interpolación.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * CÁMARA
 * ──────────────────────────────────────────────────────────────────────────
 * La DISTANCIA de cámara es constante (IDLE_DISTANCE) en todos los estados, a
 * propósito y por dos razones: (a) `env()`/specular del shader dependen de V y
 * acercar la cámara cambiaría el nácar (ya advertido en `pose.js`), y (b) el
 * FOV de 31° está calculado para que las puntas de las plumas (|x|≈1.9) quepan
 * justo a 7.98 — a la distancia 6.88 del bloque `index>=11` se saldrían del
 * cuadro.
 *
 * Lo que SÍ cambia por estado es la ELEVACIÓN, y se deriva con la regla que ya
 * fijó `pose.js`: elevación == el término de compensación de cabeceo de la
 * cabeza, `(lift/distance)*.62`. Como la cabeza rota `nod - (lift/distance)*.62`,
 * igualar ambas hace que la cara quede mirando a cámara con un desfase de
 * exactamente `nod`, sea cual sea la altura. Por eso `lift`/`distance` del kit
 * se conservan como parámetros aunque la cámara no se mueva en distancia: son
 * los que deciden desde qué altura se ve a LUMI.
 *
 * Y se nota: con `lift` 1.063 (meditar) el halo se ve casi de canto, y con
 * 2.826 (estudiar) se ve como una elipse abierta desde arriba — que es
 * exactamente la diferencia entre `public/lumi/lumi-meditar.webp` y
 * `public/lumi/lumi-estudiar.webp`.
 */
import {
  ease, bell, cue, bounce, applyRig,
  IDLE_DISTANCE, IDLE_LIFT, IDLE_FULL_TARGET,
} from './pose.js';

const { sin, cos, min, max, exp } = Math;

/** Fase heredada de la toma 3 (`q = t + shot*3.44`). Mantiene el "aire" del kit. */
const Q0 = 3 * 3.44;

/** Valores asentados del bloque `index>=11` (las rampas `cue` al final de la toma). */
const SETTLED = {
  distance: 7.67 - 0.79,   // 6.88
  lift: 1.97 - 0.58,       // 1.39
};

/* ================================================================== */
/* Registro de parámetros                                             */
/* ================================================================== */

/**
 * Lo que produce cada estado. TODO lo que esté aquí se interpola linealmente
 * entre estados, así que no puede haber nada discreto en esta lista (los
 * calendarios de parpadeo/pulsos van aparte, ver `BLINK`/`PULSE`).
 */
const KEYS = [
  'x', 'y', 'z',
  'turn', 'tilt', 'nod', 'orbit',
  'lift', 'distance',
  'gaze', 'look', 'pointerGaze',
  'eyesClosed', 'squint',
  'energy', 'fold', 'smileGain', 'haloRate', 'pulseGain',
  'breathGain', 'targetFollow',
];

const DEFAULTS = {
  x: 0, y: 0, z: 0,
  turn: 0, tilt: 0, nod: 0, orbit: 0,
  lift: IDLE_LIFT, distance: IDLE_DISTANCE,
  gaze: 0, look: 0, pointerGaze: 1,
  eyesClosed: 0, squint: 0,
  energy: 1, fold: 0, smileGain: 1, haloRate: 0.53, pulseGain: 1,
  breathGain: 1, targetFollow: 0,
};

function newRecord() {
  const r = {};
  for (const k of KEYS) r[k] = DEFAULTS[k];
  return r;
}

function resetRecord(r) {
  for (const k of KEYS) r[k] = DEFAULTS[k];
  return r;
}

/** out = a + (b-a)*u, sobre todas las claves. Escribe en `out` (pool, sin basura). */
function lerpRecord(out, a, b, u) {
  for (const k of KEYS) out[k] = a[k] + (b[k] - a[k]) * u;
  return out;
}

/* ================================================================== */
/* Definición de los estados                                          */
/* ================================================================== */

/**
 * Cada estado es `{ params(r, t, e, m), blink, pulse, transient? }`:
 *   r  registro a rellenar (ya viene con los valores por defecto)
 *   t  reloj global, en segundos — para los osciladores continuos
 *   e  segundos dentro de ESTE estado — solo para los gestos de un solo uso
 *   m  la propia máquina (para empujar pulsos puntuales)
 *
 * `blink` = [min, max] segundos entre parpadeos (null = no parpadea).
 * `pulse` = [min, max] segundos entre "latidos" de ala + respiración.
 */
export const STATES = {

  /* ---------------------------------------------------------------- */
  /* idle — reposo. Idéntico al modo idle del hito anterior.           */
  /* ---------------------------------------------------------------- */
  idle: {
    blink: [2.4, 5.8],
    pulse: [5.5, 9.0],
    params(r, t) {
      const q = t + Q0;
      r.x = 0.04 * sin(q * 1.69) * 0.5;
      r.y = (0.096 * sin(2.08 * q - 0.62) + 0.027 * sin(4.33 * q + 0.4)) * 0.5;
      r.z = 0.054 * sin(1.81 * q + 0.56) * 0.5;
      r.orbit = 0.028 * sin(0.92 * q);
      r.turn = 0.045 * sin(0.61 * q + 1.1);
      r.tilt = 0.055 * sin(0.47 * q - 0.4);
      r.nod = 0.03 * sin(0.73 * q + 2.2);
      r.lift = IDLE_LIFT;
      r.distance = IDLE_DISTANCE;
    },
  },

  /* ---------------------------------------------------------------- */
  /* dormir — movimiento.py índice 11 (`V7_dormir`)                    */
  /* ---------------------------------------------------------------- */
  /*
   * Verbatim del kit: `y`, `tilt`, `turn`, `energy`, `fold`, `close`.
   * Re-faseado:
   *   · `nod = -.153 + .14*bell(t,1.85,.452)`: la campana es un único
   *     "cabecea más hondo" de ~1.3 s. En bucle se convierte en una deriva
   *     lenta (período ~15 s) de amplitud reducida — un golpe repetido cada
   *     pocos segundos leería como un tic, no como sueño.
   *   · `distance`/`lift`/`orbit`: asentados / seno lento (ver cabecera).
   * Diseñado (el kit no lo decide porque sus tomas duran 4 s):
   *   · `haloRate` .53 → .18. El halo del kit gira a velocidad fija porque en
   *     4 s no da tiempo a notar otra cosa; en `lumi-dormir.webp` se lee quieto
   *     y un halo girando rápido sobre alguien dormido contradice el estado.
   *   · `smileGain` .35: la boca del kit oscila bastante (.118/.34); dormida
   *     debe estar casi inmóvil.
   */
  dormir: {
    blink: null,
    pulse: [7.0, 11.0],
    params(r, t) {
      const q = t + Q0;
      r.x = 0.04 * sin(q * 1.69) * 0.5;
      r.z = 0.054 * sin(1.81 * q + 0.56) * 0.5;
      r.y = 0.119 + 0.027 * sin(t * 2.31);           // verbatim
      r.tilt = -0.334 + 0.044 * sin(t * 2.07);       // verbatim
      r.turn = 0.042 * sin(t * 1.89);                // verbatim
      r.nod = -0.153 + 0.055 * sin(t * 0.41 + 0.9);  // bell → deriva lenta
      r.orbit = 0.018 * sin(0.61 * q);
      r.distance = SETTLED.distance;
      r.lift = SETTLED.lift;
      r.energy = 0.055;                              // verbatim
      r.fold = 1;                                    // verbatim
      r.eyesClosed = 1;                              // verbatim (close=1.)
      r.haloRate = 0.18;
      r.smileGain = 0.35;
      r.pointerGaze = 0;
      r.targetFollow = 1;
    },
  },

  /* ---------------------------------------------------------------- */
  /* meditar — movimiento.py índice 13 (`V7_meditar`)                  */
  /* ---------------------------------------------------------------- */
  /*
   * Es el estado que mejor sobrevive al re-faseo: el bloque `index==13` ya es
   * casi todo senos. Verbatim: `y`, `tilt`, `nod`, `turn`, `lift`, `energy`,
   * `close`, y `fold=0` (índice 13 NO está en `(11,12)` → alas desplegadas,
   * justo lo que muestra `lumi-meditar.webp`).
   *
   * Lo único que se descarta es el `distance = 8.12 + .22*cos(t*1.521)`: en el
   * kit es un travelling de cámara respirando con ella; un widget no hace
   * travellings, y como la distancia real de cámara es fija (ver cabecera) el
   * único efecto que tendría sería un bamboleo de 2.7% en el cabeceo. Se queda
   * el 8.12 constante, que es lo que decide la altura de cámara.
   */
  meditar: {
    blink: null,
    pulse: [6.0, 10.0],
    params(r, t) {
      const q = t + Q0;
      r.x = 0.04 * sin(q * 1.69) * 0.5;
      r.z = 0.054 * sin(1.81 * q + 0.56) * 0.5;
      r.y = 0.452 + 0.121 * sin(t * 1.52 - 1.45);    // verbatim
      r.tilt = 0.035 * sin(t * 1.52);                // verbatim
      r.nod = 0.034;                                 // verbatim
      r.turn = 0.042 * sin(t * 1.89);                // verbatim
      r.orbit = 0.02 * sin(0.61 * q);
      r.distance = 8.12;                             // verbatim (sin el travelling)
      r.lift = 1.063;                                // verbatim
      r.energy = 0.055;                              // verbatim
      r.fold = 0;                                    // verbatim
      r.eyesClosed = 1;                              // verbatim (close=1.)
      r.haloRate = 0.26;
      r.smileGain = 0.5;
      r.pointerGaze = 0;
      r.targetFollow = 1;
    },
  },

  /* ---------------------------------------------------------------- */
  /* estudiar — movimiento.py índice 14 (`V7_estudiar`)                */
  /* ---------------------------------------------------------------- */
  /*
   * Casi íntegro verbatim, y es el bloque con más personalidad del kit: la
   * mirada barre de lado a lado a 3.34 rad/s (1.88 s por pasada = leer un
   * renglón) y la cabeza la sigue con la MISMA frecuencia pero .36 rad de
   * retraso de fase — los ojos llegan primero, la cabeza detrás. Eso no se
   * toca. `look=-.66` y `nod=.31` la dejan con la vista baja sobre el libro, y
   * `lift=2.826` pone la cámara arriba mirándola hacia abajo.
   *
   * Único añadido: `pointerGaze` 1 → .2. Con 1 el cursor le robaría el barrido
   * de lectura, que es justo lo que identifica el estado; con .2 mira de reojo
   * sin dejar de leer.
   */
  estudiar: {
    blink: [2.2, 5.0],
    pulse: [4.5, 7.5],
    params(r, t) {
      const q = t + Q0;
      r.x = 0.04 * sin(q * 1.69) * 0.5;
      r.z = 0.054 * sin(1.81 * q + 0.56) * 0.5;
      r.y = 0.329 + 0.062 * sin(2.419 * t);          // verbatim
      r.nod = 0.31 + 0.048 * sin(t * 2.74);          // verbatim
      r.tilt = 0.073 * sin(t * 2.51);                // verbatim
      r.look = -0.66;                                // verbatim
      r.gaze = 0.62 * sin(3.34 * t);                 // verbatim
      r.turn = 0.192 * sin(3.34 * t - 0.36);         // verbatim
      r.orbit = 0.018 * sin(0.61 * q);
      r.distance = SETTLED.distance;
      r.lift = 2.826;                                // verbatim
      r.pointerGaze = 0.2;
      r.targetFollow = 1;
    },
  },

  /* ---------------------------------------------------------------- */
  /* energia — DISEÑADO (no hay índice del kit)                        */
  /* ---------------------------------------------------------------- */
  /*
   * Es el estado "está sonando algo". No existe toma equivalente, así que se
   * construye como lo que pide el encargo: un idle más vivo. Las decisiones,
   * contrastadas con `public/lumi/lumi-energia.webp`:
   *
   *   · Cadencia de pulsos 5.5-9 s → 1.7-2.6 s. Es el cambio que más se nota:
   *     el `bounce()` del kit (el golpe de ala + el "puff" de respiración) pasa
   *     de ser un suspiro ocasional a un latido audible. No se inventa una
   *     curva nueva: es exactamente el mismo `bounce()`, más seguido.
   *   · `energy` 1 → 1.35 y `pulseGain` 1.3: más recorrido de aleteo por golpe.
   *   · `haloRate` .53 → 1.45. En el webp el halo se lee como un anillo
   *     emborronado, girando claramente más rápido que en los demás.
   *   · `squint` ≈ .40: en el webp los ojos están entrecerrados y contentos, no
   *     abiertos de par en par. Se implementa con el MISMO `close` del kit
   *     sostenido, siempre por debajo del .73 en que `cue(close,.73,.999)`
   *     empieza a bajar la pestaña: así es un entrecerrar y no un parpadeo
   *     congelado. Se le deja una oscilación lenta (±.07) porque un valor fijo
   *     se lee como una cara pegada; con ella respira.
   *     Primera pasada con .3 y capturada: no se distinguía del idle en una
   *     imagen fija, que es justo lo que este estado tiene que hacer.
   *   · `smileGain` 1.5: sonrisa más marcada.
   *   · Encuadre de idle (lift 1.61 / distance 7.98): "sonando" no es un
   *     contexto con punto de vista propio, es LUMI de frente disfrutando.
   */
  energia: {
    blink: [3.2, 7.0],
    pulse: [1.7, 2.6],
    params(r, t) {
      const q = t + Q0;
      r.x = 0.04 * sin(q * 1.69) * 0.8;
      r.y = (0.096 * sin(2.08 * q - 0.62) + 0.027 * sin(4.33 * q + 0.4)) * 0.9;
      r.z = 0.054 * sin(1.81 * q + 0.56) * 0.8;
      r.orbit = 0.034 * sin(0.92 * q);
      r.turn = 0.07 * sin(0.95 * q + 1.1);
      r.tilt = 0.08 * sin(0.74 * q - 0.4);
      r.nod = 0.045 * sin(1.11 * q + 2.2);
      r.lift = IDLE_LIFT;
      r.distance = IDLE_DISTANCE;
      r.energy = 1.35;
      r.pulseGain = 1.3;
      r.haloRate = 1.45;
      r.smileGain = 1.5;
      r.squint = 0.52 + 0.1 * sin(q * 1.9);
      r.breathGain = 1.25;
    },
  },

  /* ---------------------------------------------------------------- */
  /* saludo — DISEÑADO sobre el bloque `shot==1` del kit               */
  /* ---------------------------------------------------------------- */
  /*
   * `movimiento.py:43-53` lleva el comentario "Sigue al cometa y saluda con un
   * pequeño asentimiento". El asentimiento es literalmente
   *   nod = -.18*bell(t,.87,.49) + .23*bell(t,2.05,.19) - .076*bell(t,2.35,.21)
   * — anticipación hacia arriba, golpe seco de cabeza (ancho .19, rápido) y
   * contragolpe pequeño. Eso, más el `turn`/`tilt`/`y` del mismo bloque, se
   * toma TAL CUAL; solo se recorta la ventana útil del kit [.58, 2.62] y se
   * acelera ×1.3 para que el gesto dure ~1.57 s en vez de 2.04 (sigue siendo
   * más largo que los 900 ms de la versión 2D, pero un gesto 3D con
   * anticipación necesita ese aire; a ×1.3 las campanas de .19 de ancho siguen
   * durando .146 s, bien por encima del umbral de lectura).
   *
   * Lo que NO se porta del bloque y es una decisión consciente: su `gaze`
   * (`.77*cue - 1.52*cue + .76*cue`) hace que LUMI mire hacia FUERA siguiendo
   * al cometa y vuelva. En el kit tiene sentido porque hay un cometa; aquí el
   * saludo lo dispara una persona apuntándola con el cursor, así que la mirada
   * se deja en manos del puntero (`pointerGaze` 1) y lo que se conserva es el
   * gesto de cabeza. Coincide con `lumi-saludo.webp`: ojos bien abiertos y de
   * frente, no mirando de lado.
   *
   * El `beat` de la toma 1 es 1.84; en tiempo local del gesto cae en
   * (1.84-.58)/1.3 = .969 s, y ahí se empuja un pulso para que el golpe de ala
   * y el de cabeza vayan juntos como en el original.
   */
  saludo: {
    transient: { duration: (2.62 - 0.58) / 1.3, fadeIn: 0.18, fadeOut: 0.34, hold: false },
    blink: [2.4, 5.8],
    pulse: [5.5, 9.0],
    onEnter(m, t) { m.pushPulse(t + (1.84 - 0.58) / 1.3, 1.0); },
    params(r, t, e) {
      STATES.idle.params(r, t);
      const k = 0.58 + e * 1.3;                      // tiempo del kit
      r.nod += -0.18 * bell(k, 0.87, 0.49)
             + 0.23 * bell(k, 2.05, 0.19)
             - 0.076 * bell(k, 2.35, 0.21);
      r.turn += 0.32 * bell(k, 0.38, 0.52) - 0.32 * bell(k, 1.42, 0.49);
      r.tilt += 0.173 * bell(k, 1.62, 0.4);
      r.y += 0.12 * bell(k, 1.18, 0.49) - 0.13 * bell(k, 2.12, 0.25);
      // Asignación, no `+=`: `idle` no escribe `look`, así que sumar dependería
      // de que alguien lo hubiera inicializado antes. Da lo mismo (el idle lo
      // deja en 0) pero no se puede romper desde fuera.
      r.look = 0.65 * bell(k, 0.79, 0.55);
      r.energy = 1.15;
      r.smileGain = 1.25;
      r.haloRate = 0.7;
    },
  },

  /* ---------------------------------------------------------------- */
  /* despedida — DISEÑADO (no hay índice del kit)                      */
  /* ---------------------------------------------------------------- */
  /*
   * En la versión 2D `lumi-despedida.webp` existe pero `setPose('despedida')`
   * NO se llama nunca: la salida es solo la animación CSS `is-leaving`. O sea
   * que no hay nada que portar literalmente — hay que construirla.
   *
   * El webp manda: ojos cerrados, sonrisa suave, cabeza algo inclinada. Es una
   * reverencia, no un aspaviento. Se escribe con el vocabulario del kit:
   *   · anticipación hacia arriba (`-.085*bell(e,.20,.17)`) antes de bajar,
   *     exactamente el patrón del asentimiento de la toma 1;
   *   · la reverencia como rampa `cue(e,.30,.88)` (la misma curva `ease` del
   *     kit), no como un seno — es un gesto con principio y final;
   *   · los párpados se cierran con otra `cue` y se QUEDAN cerrados (`hold`),
   *     igual que el `close=1.` de dormir;
   *   · las alas reciben un pulso al principio (el "adiós") y luego se pliegan
   *     a medias (`fold` .45), que es el `fold` del kit a media asta;
   *   · el halo frena de .53 a .22.
   * `hold: true`: a diferencia del saludo, la despedida no vuelve sola — se
   * queda en su último fotograma hasta que alguien la libere (en producción,
   * hasta que el widget termine de ocultarse).
   */
  despedida: {
    transient: { duration: 1.7, fadeIn: 0.2, fadeOut: 0.45, hold: true },
    blink: null,
    pulse: [7.0, 11.0],
    onEnter(m, t) { m.pushPulse(t + 0.3, 0.9); },
    params(r, t, e) {
      STATES.idle.params(r, t);
      const bow = cue(e, 0.3, 0.88);
      const settle = cue(e, 1.0, 1.55);
      r.nod += -0.085 * bell(e, 0.2, 0.17) + 0.3 * bow - 0.09 * settle;
      r.tilt += 0.115 * bell(e, 0.8, 0.42);
      r.y += 0.095 * bell(e, 0.42, 0.28) - 0.06 * bow;
      r.eyesClosed = cue(e, 0.26, 0.8);
      r.fold = 0.45 * cue(e, 0.75, 1.6);
      r.energy = 1 - 0.55 * cue(e, 0.6, 1.5);
      r.haloRate = 0.53 - 0.31 * cue(e, 0.4, 1.5);
      r.smileGain = 0.8;
      r.pointerGaze = 0;
    },
  },
};

/* ================================================================== */
/* Despertar: no es un estado, es LA transición de salida de `dormir`  */
/* ================================================================== */

/*
 * El índice 12 del kit (`V7_despertar`) no describe una pose sostenible: es una
 * rampa `wake = cue(t,.85,2.58)` que lleva a LUMI de dormida a despierta y se
 * acaba. Eso es, exactamente, una transición — así que aquí se usa como tal:
 * cuando el estado base deja de ser `dormir`, la interpolación hacia el estado
 * nuevo usa la curva `wake` del kit en vez de la genérica, y los párpados
 * siguen su curva propia (se abren y pestañean una vez).
 *
 * `fold` sale gratis: `dormir` tiene fold=1 y cualquier otro estado fold=0, así
 * que la interpolación con `wake` ya da `fold = 1-wake`, literal del kit.
 *
 * No se porta el `y += wake*.861` del kit: ahí LUMI se incorpora de la cama de
 * la escenografía, que este prototipo no tiene.
 */
const WAKE_SPEED = 1.45;
const WAKE_KIT_END = 2.62;
/**
 * Las dos curvas toman `(e, dur)` y re-escalan el tiempo del kit a `dur`. Así
 * la MISMA curva sirve para el despertar tranquilo (1.81 s) y para el
 * sobresalto de despertarse porque alguien la saluda (0.7 s), sin duplicarla.
 */
const DESPERTAR = {
  duration: WAKE_KIT_END / WAKE_SPEED,               // ≈ 1.81 s
  /** Despertar de golpe porque te saludan: el mismo arco, mucho más corto. */
  startleDuration: 0.7,
  curve: (e, dur) => cue((e / dur) * WAKE_KIT_END, 0.85, 2.58),
  // movimiento.py:153 — abre los párpados y da un pestañeo corto al final.
  eyes: (e, dur) => {
    const k = (e / dur) * WAKE_KIT_END;
    return min(1, max(0, 1 - cue(k, 1.05, 1.49) + 0.91 * bell(k, 1.82, 0.092)));
  },
};

/* ================================================================== */
/* Prioridad (puerto literal de `applyPose()` de src/ui/lumi.js)       */
/* ================================================================== */

/** `GOAL_POSE` de lumi.js:22 — qué pose le toca a cada objetivo de sesión. */
export const GOAL_STATE = Object.freeze({
  dormir: 'dormir',
  meditar: 'meditar',
  concentrarse: 'estudiar',
  aprender: 'estudiar',
});

/** `IDLE_SLEEP_MS` / `GREET_COOLDOWN_MS` de lumi.js:26-31. */
export const IDLE_SLEEP_S = 25;
export const GREET_COOLDOWN_S = 2.2;

/** Duración de la interpolación genérica entre estados base. */
const TRANSITION_S = 0.6;
/** Dormirse es lo contrario de un corte: se tarda más que en lo demás. */
const TO_SLEEP_S = 1.1;

/* ================================================================== */
/* Utilidades                                                          */
/* ================================================================== */

/** LCG determinista: el calendario de parpadeos es reproducible entre capturas. */
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ================================================================== */
/* La máquina                                                          */
/* ================================================================== */

export class LumiStateMachine {
  /**
   * @param {number} seed   semilla del calendario de parpadeos/pulsos
   * @param {number[]} target  punto al que mira la cámara
   */
  constructor(seed = 313, target = IDLE_FULL_TARGET) {
    this.baseTarget = target;
    this.rand = lcg(seed);

    // --- entradas del mundo exterior (mismas que la API de lumi.js) ---
    this.goal = null;        // setGoal(): objetivo de la sesión activa
    this.playing = false;    // setPlaying(): ¿está sonando algo?
    this.sleeping = false;   // inactividad ambiental (25 s)
    this.lastActivity = 0;
    // Los bancos de pruebas corren con relojes sintéticos (t = 100 + i/60) que
    // dispararían el auto-dormir y acabarían midiendo otro estado del que se
    // cree. Se puede apagar para medir siempre lo mismo.
    this.autoSleep = true;
    this.locked = null;      // ?state=… fuerza un estado y salta la prioridad

    // --- cadena de interpolación ---
    // Un "nodo" es { name, t0, from, dur, curve, overlay }. Evaluarlo mezcla
    // su estado con el nodo del que viene; `from` se poda al llegar a u=1.
    this.node = { name: 'idle', t0: 0, from: null, dur: 0, curve: null, overlay: null };
    this.baseName = 'idle';
    this.transient = null;   // { name, t0, dur, hold }

    // --- calendarios compartidos ---
    this.blinks = [];
    this.nextBlinkAt = 1.2;
    this.pulses = [];
    this.nextPulseAt = 2.4;

    // --- estado continuo propio (no puede reiniciarse al cambiar de estado) ---
    this.haloSpin = Q0 * 0.53;   // arranca donde estaría `q*.53` en t=0
    this._lastT = 0;
    this.gazeS = 0;
    this.lookS = 0;
    this.turnMouse = 0;
    this.nodMouse = 0;
    this.greetReadyAt = -1e9;

    // Pool de registros: hasta 4 niveles de cadena × 2 + 2 de trabajo.
    this._pool = Array.from({ length: 12 }, newRecord);
    this._poolN = 0;
    this._out = newRecord();
  }

  _rec() {
    // Si la cadena se desmadrara, reciclar es preferible a reventar: la poda de
    // `_setNode` garantiza profundidad <= 4, así que esto no debería dispararse.
    const r = this._pool[this._poolN % this._pool.length];
    this._poolN++;
    return resetRecord(r);
  }

  /* ---------------- API pública (espejo de la de lumi.js) ---------- */

  /** `setGoal()` de lumi.js:228 — objetivo real de la sesión activa. */
  setGoal(goalId) { this.goal = goalId || null; }

  /** `setPlaying()` de lumi.js:236 — ¿está sonando algo? */
  setPlaying(value) { this.playing = Boolean(value); }

  /** `noteActivity()` de lumi.js:166 — hubo puntero/tecla/scroll. */
  noteActivity(t) { this.lastActivity = t; this.sleeping = false; }

  /**
   * `greet()` de lumi.js:177 — hover/tap sobre LUMI. Respeta el cooldown, que
   * en lumi.js se cuenta desde el INICIO del saludo (2.2 s), no desde su fin.
   */
  greet(t) {
    if (t < this.greetReadyAt) return false;
    this.greetReadyAt = t + max(GREET_COOLDOWN_S, STATES.saludo.transient.duration + 0.25);
    this.transient = { name: 'saludo', t0: t, dur: STATES.saludo.transient.duration, hold: false };
    return true;
  }

  /** Equivalente a `setEnabled(false)` de lumi.js:200 (el gesto de salida). */
  farewell(t) {
    if (this.transient && this.transient.name === 'despedida') return false;
    this.transient = { name: 'despedida', t0: t, dur: STATES.despedida.transient.duration, hold: true };
    return true;
  }

  /** Cancela una despedida retenida (equivalente a volver a habilitar). */
  clearTransient() { this.transient = null; }

  /** `?state=…`: fija un estado y salta la jerarquía de prioridad. */
  lock(name) { this.locked = STATES[name] ? name : null; }

  /* ---------------- prioridad ------------------------------------- */

  /**
   * Puerto LITERAL de `applyPose()` (lumi.js:135-141):
   *   saludo > objetivo contextual > dormido por inactividad > sonando > idle
   * El bloque de transitorios de arriba es el `if (greeting) return;`.
   */
  resolveBase() {
    if (this.locked) return this.locked;
    if (this.goal && GOAL_STATE[this.goal]) return GOAL_STATE[this.goal];
    if (this.sleeping) return 'dormir';
    if (this.playing) return 'energia';
    return 'idle';
  }

  /* ---------------- cadena de nodos -------------------------------- */

  /**
   * Cambia el estado activo abriendo un nodo de interpolación nuevo.
   * TODO cambio de estado pasa por aquí — base, transitorio o despertar — para
   * que no haya dos caminos que puedan divergir.
   */
  _setNode(name, t, dur, curve, overlay) {
    let from = this.node;
    // Poda: nunca más de 4 niveles vivos. Soltar el más profundo introduce una
    // discontinuidad con peso (1-u)·(1-u')·(1-u'')… — imperceptible.
    let depth = 1;
    for (let n = from; n && n.from; n = n.from) {
      depth++;
      if (depth >= 4) { n.from = null; break; }
    }
    if (dur <= 0) from = null;
    // `from0` = cuán cerrados están los ojos AHORA MISMO (lo último que se
    // dibujó). El overlay del despertar arranca de ahí en vez de dar por hecho
    // que venía de dormida del todo: si se interrumpe el "quedarse dormida" a
    // mitad (llega actividad 0.3 s después de que empiece), sin esto los ojos
    // se cerrarían de golpe antes de abrirse.
    this.node = { name, t0: t, from, dur, curve, overlay, from0: this._out.eyesClosed };
    // Cadencia de latido del estado nuevo + su golpe de ala puntual, si tiene.
    this._reschedulePulses(t, name);
    STATES[name].onEnter?.(this, t);
  }

  /** Empuja un "latido" puntual (lo usan saludo/despedida para su golpe de ala). */
  pushPulse(start, gain) { this.pulses.push({ start, gain }); }

  /* ---------------- calendarios ----------------------------------- */

  _reschedulePulses(t, stateName) {
    const [lo, hi] = STATES[stateName].pulse;
    // Los pulsos ya iniciados siguen su curso (cortarlos a media sacudida se
    // vería); los que aún no han empezado se reprograman con la cadencia nueva.
    this.pulses = this.pulses.filter((p) => p.start <= t);
    this.nextPulseAt = t + lo + this.rand() * (hi - lo);
  }

  _schedule(t, stateName) {
    const def = STATES[stateName];

    if (def.blink) {
      const [lo, hi] = def.blink;
      while (this.nextBlinkAt < t + 1) {
        // 1 de cada 5 es el parpadeo lento (hold .61) que usa la toma 3.
        const slow = this.rand() < 0.2;
        this.blinks.push({ center: this.nextBlinkAt, hold: slow ? 0.61 : 0.026 });
        this.nextBlinkAt += lo + this.rand() * (hi - lo);
      }
    } else if (this.nextBlinkAt < t) {
      // Con los ojos cerrados no se programa nada, pero el reloj sigue para que
      // al despertar no caiga una ráfaga de parpadeos atrasados.
      //
      // El empujón es ALEATORIO, no un 1.2 s fijo: con un valor fijo el primer
      // parpadeo caía siempre exactamente 1.2 s después de despertar, o sea
      // justo en mitad del saludo que la había despertado — se veía en dos
      // capturas seguidas y es la clase de regularidad que delata una máquina.
      this.nextBlinkAt = t + 0.8 + this.rand() * 2.6;
    }
    this.blinks = this.blinks.filter((b) => t < b.center + b.hold + 0.3);

    const [plo, phi] = def.pulse;
    while (this.nextPulseAt < t + 1) {
      this.pulses.push({ start: this.nextPulseAt, gain: 1 });
      this.nextPulseAt += plo + this.rand() * (phi - plo);
    }
    // `bounce()` muere pasado beat+~.9, pero las alas lo leen con un `delay` de
    // hasta +0.42 s, así que el pulso vive hasta beat+1.6 o la última pluma del
    // abanico se cortaría a media sacudida.
    this.pulses = this.pulses.filter((p) => t < p.start + 1.6);
  }

  /* ---------------- evaluación ------------------------------------ */

  _evalNode(node, t) {
    const def = STATES[node.name];
    const to = this._rec();
    def.params(to, t, t - node.t0, this);
    // El overlay del despertar necesita el valor PURO del estado de destino,
    // no el ya mezclado (ver más abajo).
    if (node === this.node) this._topTo = to;

    if (!node.from) return to;
    const raw = node.dur > 0 ? (t - node.t0) / node.dur : 1;
    if (raw >= 1) { node.from = null; return to; }
    const u = node.curve ? node.curve(t - node.t0, node.dur) : ease(raw);
    const from = this._evalNode(node.from, t);
    return lerpRecord(this._rec(), from, to, u);
  }

  /**
   * @param {object} rig      salida de buildLumi()
   * @param {number} t        segundos desde el arranque
   * @param {number} dt       delta del fotograma
   * @param {object} pointer  { x, y } en NDC (-1..1, +y arriba) o null
   * @param {number} orbitAz  azimut extra de cámara (control de inspección)
   */
  apply(rig, t, dt, pointer, orbitAz = 0) {
    /* --- 1. inactividad ambiental (lumi.js:166-172) ------------------ */
    if (this.autoSleep && !this.sleeping && t - this.lastActivity > IDLE_SLEEP_S) {
      this.sleeping = true;
    }

    /* --- 2. transitorios y prioridad --------------------------------- */
    if (this.transient) {
      const e = t - this.transient.t0;
      if (e >= this.transient.dur && !this.transient.hold) this.transient = null;
    }
    const wanted = this.transient ? this.transient.name : this.resolveBase();
    if (wanted !== this.node.name) {
      const incoming = STATES[wanted].transient;
      const outgoing = STATES[this.node.name].transient;
      // El tiempo local del gesto tiene que contarse desde que se PIDIÓ el
      // transitorio (fuera del bucle), no desde el fotograma en que se nota.
      const t0 = this.transient && this.transient.name === wanted ? this.transient.t0 : t;

      if (this.node.name === 'dormir') {
        // Salir de dormir SIEMPRE pasa por la curva `wake` del kit. Si quien la
        // despierta es un saludo, el mismo arco pero de golpe: un sobresalto.
        const dur = incoming ? DESPERTAR.startleDuration : DESPERTAR.duration;
        this._setNode(wanted, t0, dur, DESPERTAR.curve, DESPERTAR.eyes);
      } else if (wanted === 'dormir') {
        this._setNode(wanted, t0, TO_SLEEP_S, null, null);
      } else {
        // Entrar en un gesto es rápido (fadeIn); salir de uno usa su fadeOut.
        const dur = incoming ? incoming.fadeIn : (outgoing ? outgoing.fadeOut : TRANSITION_S);
        this._setNode(wanted, t0, dur, null, null);
      }
    }
    if (!this.transient) this.baseName = this.resolveBase();

    /* --- 3. calendarios --------------------------------------------- */
    this._schedule(t, this.node.name);

    /* --- 4. parámetros interpolados --------------------------------- */
    this._poolN = 0;
    const src = this._evalNode(this.node, t);
    const p = this._out;
    for (const k of KEYS) p[k] = src[k];

    // Overlay del despertar: los párpados siguen su curva propia del kit, no la
    // interpolación lineal entre "cerrados" y "abiertos".
    //
    // Se mezcla contra el cierre del estado de DESTINO en vez de imponer la
    // curva a secas. Si el destino tiene los ojos abiertos (idle, saludo) el
    // resultado es literalmente la curva del kit; si también los tiene cerrados
    // (dormir → meditar) el resultado es "siguen cerrados", en vez de abrirlos
    // y volver a cerrarlos — un aleteo de párpados sin sentido que es justo lo
    // que delató esta rama en la prueba de continuidad.
    if (this.node.overlay && this.node.from) {
      const tgt = this._topTo.eyesClosed;
      const from0 = this.node.from0;
      p.eyesClosed = tgt + (from0 - tgt) * this.node.overlay(t - this.node.t0, this.node.dur);
    }

    /* --- 5. puntero (suavizado, independiente del framerate) --------- */
    const k = 1 - exp(-dt / 0.13);
    const tx = pointer ? max(-1, min(1, pointer.x)) : 0;
    const ty = pointer ? max(-1, min(1, pointer.y)) : 0;
    this.gazeS += (tx - this.gazeS) * k;
    this.lookS += (ty * 0.85 - this.lookS) * k;
    const kh = 1 - exp(-dt / 0.34);   // la cabeza sigue más lenta que el iris
    this.turnMouse += (tx * 0.16 - this.turnMouse) * kh;
    this.nodMouse += (-ty * 0.1 - this.nodMouse) * kh;

    const pg = p.pointerGaze;
    const gaze = p.gaze + this.gazeS * pg;
    const look = p.look + this.lookS * pg;
    const turn = p.turn + this.turnMouse * pg;
    const nod = p.nod + this.nodMouse * pg;

    /* --- 6. halo: velocidad integrada, nunca `q*rate` ---------------- */
    // Se integra contra el RELOJ `t`, no contra `dt`: así `freeze(t)` congela
    // de verdad el halo (con `dt` seguiría girando bajo una captura congelada)
    // y, mientras la velocidad sea la .53 del kit, el acumulado coincide
    // exactamente con el `q*.53` original.
    const dtClock = min(max(t - this._lastT, 0), 0.1);
    this._lastT = t;
    this.haloSpin += p.haloRate * dtClock;

    /* --- 7. pulsos: `bounce()` del kit, con beat local a cada pulso --- */
    const q = t + Q0;
    const drift = 0.046 * sin(2.17 * q) + 0.024 * sin(3.72 * q - 0.49);
    const gain = p.pulseGain;
    let puff = 0;
    let yBeat = 0;
    for (const pulse of this.pulses) {
      const u = t - pulse.start;
      const g = gain * pulse.gain;
      puff += bounce(u, 0) * 0.61 * g;
      yBeat += (-0.084 * bell(u, -0.21, 0.17)
              + 0.152 * bell(u, 0.17, 0.253)
              - 0.042 * bell(u, 0.55, 0.225)) * g;
    }
    // movimiento.py:137-138: tanto el "puff" como el salto de `y` van escalados
    // por `energy`, así que dormida/meditando el latido casi desaparece.
    const e = p.energy;
    puff *= e;
    const y = p.y + yBeat * e;

    const yaw = turn + p.orbit + drift;
    const breath = 0.022 * p.breathGain * sin(2 * q - 0.53) + puff;

    /* --- 8. párpados ------------------------------------------------- */
    const closed = max(p.eyesClosed, p.squint);
    const blinks = this.blinks;
    const blink = (s) => {
      let close = closed;
      for (const b of blinks) {
        const u = t - b.center - 0.008 * s;
        close = max(close, cue(u, -0.092, 0) * (1 - cue(u, b.hold, b.hold + 0.144)));
      }
      return close;
    };

    const pulses = this.pulses;
    const wingImpulse = (delay) => {
      let a = 0;
      for (const pl of pulses) {
        const u = t - pl.start - delay;
        a += (bell(u, -0.18, 0.195) - 0.84 * bell(u, 0.24, 0.252)
            + 0.29 * bell(u, 0.61, 0.26)) * gain * pl.gain;
      }
      return a;
    };
    const wingBounce = (delay) => {
      let a = 0;
      for (const pl of pulses) a += bounce(t - pl.start - delay, 0) * gain * pl.gain;
      return a;
    };
    let haloBounce = 0;
    for (const pl of pulses) haloBounce += bounce(t - pl.start - 0.115, 0) * gain * pl.gain;

    applyRig(rig, {
      q, x: p.x, y, z: p.z, yaw, tilt: p.tilt, drift,
      nod, lift: p.lift, distance: p.distance,
      breath, gaze, look, blink,
      energy: e, fold: p.fold,
      smileGain: p.smileGain,
      haloSpin: this.haloSpin,
      wingImpulse, wingBounce, haloBounce,
    });

    /* --- 9. cámara ---------------------------------------------------- */
    // Elevación == compensación de cabeceo de la cabeza (ver cabecera); la
    // DISTANCIA se mantiene fija para no cambiar el look ni perder las plumas.
    const el = (p.lift / p.distance) * 0.62;
    const d = IDLE_DISTANCE;
    const f = p.targetFollow;
    const tg = [
      this.baseTarget[0] + f * 0.69 * p.x,
      this.baseTarget[1] + f * 0.41 * y,
      this.baseTarget[2],
    ];
    return {
      camera: [
        tg[0] + d * sin(orbitAz) * cos(el),
        tg[1] + d * sin(el),
        tg[2] + d * cos(orbitAz) * cos(el),
      ],
      target: tg,
      /** Para el HUD/automatización: qué está haciendo realmente. */
      state: this.node.name,
      base: this.baseName,
      blending: this.node.from ? this.node.from.name : null,
      waking: Boolean(this.node.overlay && this.node.from),
    };
  }
}
