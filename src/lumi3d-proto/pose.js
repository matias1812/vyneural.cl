/**
 * LUMI 3D · PROTOTIPO AISLADO — port de `movimiento.py`.
 *
 * Este módulo tiene DOS responsabilidades y nada más:
 *
 *  1. Las curvas base del kit (`ease`/`bell`/`cue`/`bounce`) y `applyRig()`,
 *     que es la traducción literal de las líneas 140-169 de `movimiento.py`
 *     (lo que el original le hace al rig una vez calculados los escalares).
 *     `applyRig()` es el ÚNICO sitio donde se toca el rig: shot3 y la máquina
 *     de estados pasan por aquí para que no puedan divergir.
 *
 *  2. El modo `shot3`, que reproduce LITERALMENTE `pose(3, t)` del kit (toma
 *     `V5_01_respiraciones_09`, 120 fotogramas a 30 fps = 4 s), incluida la
 *     cámara. Existe para comparar 1:1 contra los renders del kit y demostrar
 *     que el port es fiel; no es el modo del widget.
 *
 * Los modos continuos del widget (idle/dormir/meditar/estudiar/energía/
 * saludo/despedida/despertar) viven en `states.js`, que importa de aquí.
 */

// --- Curvas base de movimiento.py (verbatim) ---
export const ease = (t) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (10 + x * (-15 + 6 * x));
};
export const bell = (t, center, width) => Math.exp(-(((t - center) / width) ** 2));
export const cue = (t, start, end) => ease((t - start) / (end - start));

const { sin, cos, PI } = Math;

/** Proyección de cámara/encuadre del kit: 1080x1920 con proj[0][0]=3.75. */
export const SHOT_FOV_DEG = (2 * Math.atan(16 / (9 * 3.75)) * 180) / PI; // 50.748°
export const SHOT_ASPECT = 9 / 16;

/**
 * Encuadre del prototipo (modo idle). Cámara FIJA: un widget no mueve la
 * cámara, al revés que las tomas cinematográficas del kit.
 *
 * - `distance` y `lift` son los valores asentados de la toma 3, de modo que el
 *   cabeceo propio de la cabeza (`-lift/distance*.62`) sigue siendo el mismo.
 * - La elevación de cámara se iguala a ese mismo cabeceo (0.125 rad ≈ 7.2°):
 *   así la cara queda mirando de frente al objetivo, como en los renders.
 * - FOV largo (teleobjetivo) a la misma distancia que el kit: mantiene V casi
 *   constante sobre la superficie, que es de lo que depende el specular de
 *   `key()` y el reflejo de `env()`. Acercar la cámara cambiaría el look.
 */
export const IDLE_DISTANCE = 7.98;
export const IDLE_LIFT = 1.61;
export const IDLE_ELEVATION = (IDLE_LIFT / IDLE_DISTANCE) * 0.62; // 0.1251 rad
/** Encuadre de SOLO la cabeza (el del hito anterior). */
export const IDLE_FOV_DEG = 13.4;
export const IDLE_TARGET = [0, 0.055, 0.12];
/**
 * Encuadre del personaje COMPLETO. Las alas llegan a |x| ≈ 1.9 (abanico wi=1,
 * pluma j=2: pivote x=.42 + 1.37 de largo casi horizontal) y a |y| ≈ 1.45; el
 * halo corona en y ≈ 0.98. Con media extensión 2.1 a la misma distancia del
 * kit: 2·atan(2.1/7.98) = 29.5°, +1.5° de margen para el aleteo.
 * Se mantiene la MISMA distancia que el kit a propósito: `env()` y el specular
 * dependen de V, y acercar la cámara cambiaría el nácar.
 */
export const IDLE_FULL_FOV_DEG = 31;
export const IDLE_FULL_TARGET = [0, 0.06, 0.12];

/** `bounce()` de movimiento.py, parametrizado por `beat`. */
export function bounce(u, beat) {
  return (
    -0.092 * bell(u, beat - 0.21, 0.143)
    + 0.101 * bell(u, beat + 0.037, 0.153)
    - 0.053 * bell(u, beat + 0.297, 0.139)
    + 0.024 * bell(u, beat + 0.53, 0.175)
  );
}

/**
 * Aplica al rig las partes de `pose()` que afectan al personaje (cabeza, alas
 * y halo). Común a TODOS los modos para que no puedan divergir.
 *
 * Los tres eventos "de un solo uso" del kit llegan como funciones en `p`, no
 * como números, porque es justo lo que cambia entre `shot3` (un único beat en
 * t=2.06) y los modos continuos (un calendario infinito de pulsos):
 *   p.wingImpulse(delay)  el `impulse` del aleteo
 *   p.wingBounce(delay)   el `bounce(u)` que encoge/estira la pluma
 *   p.haloBounce          el `bounce(t-.115)` que hace saltar el halo
 *
 * Parámetros con valor por defecto == el que toma el kit en la toma 3, de modo
 * que omitirlos reproduce `pose(3,t)` exactamente:
 *   p.energy    (1)        `energy` de movimiento.py:136 — .055 cuando LUMI
 *                          duerme o medita (índices 11 y 13): el aleteo casi
 *                          se apaga.
 *   p.fold      (0)        `fold` de movimiento.py:166 — 1 con las alas
 *                          plegadas (índices 11 y 12, dormir/despertar).
 *   p.haloSpin  (q*.53)    ángulo de giro del halo. El kit lo escribe como
 *                          `q*.53`, una rampa monótona; los estados necesitan
 *                          cambiar la VELOCIDAD sin saltos, así que aquí entra
 *                          ya integrado (ver `states.js`). Pasarlo como `q*.53`
 *                          es idéntico al original.
 *   p.smileGain (1)        amplitud del gesto de la boca.
 */
export function applyRig(rig, p) {
  const { body, head, smile, eyes, wings, halo } = rig;
  const { q, x, y, z, yaw, tilt, drift, nod, lift, distance, breath, blink } = p;
  const energy = p.energy ?? 1;
  const fold = p.fold ?? 0;
  const smileGain = p.smileGain ?? 1;
  const haloSpin = p.haloSpin ?? q * 0.53;

  body.move([x, y, z], [0.04 * sin(q * 2.11), yaw * 0.62, tilt * 0.38 + drift * 0.52]);

  head.move(
    null,
    [nod - (lift / distance) * 0.62, yaw * 0.38, tilt * 0.62 + drift * 0.5],
    [(1 + breath) ** -0.5, 1 + breath, (1 + breath) ** -0.5],
  );

  smile.move(null, null, [
    1 + 0.118 * smileGain * sin(q * 2),
    1 + 0.34 * smileGain * sin(q * 2.4 - 0.3),
    1,
  ]);

  for (const { g, iris, lid, s } of eyes) {
    const close = blink(s);
    const end = cue(close, 0.73, 0.999);
    g.move([0, -0.015 * close, -0.13 * end], null,
      [1 - 0.055 * close, 1 - 0.998 * close, 1 - 0.51 * close]);
    lid.move([0, 0, -0.16 * (1 - end)], null, [0.001 + 0.999 * end, 1, 1]);
    iris.move([
      0.031 * p.gaze + 0.003 * sin(q * 5.43),
      0.028 * p.look + 0.004 * sin(q * 3.2),
      0,
    ]);
  }

  // --- alas (movimiento.py:158-168, ahora COMPLETO) ---
  // `energy`/`fold` ya están portados (eran el hueco nº3 del hito anterior):
  // son los que apagan el aleteo y pliegan el abanico cuando LUMI duerme.
  // Con energy=1 y fold=0 estas líneas son idénticas a las de antes, así que
  // `shot3` no cambia ni un bit.
  if (wings) {
    for (const { f, s, wi, j } of wings) {
      const delay = 0.124 * wi + 0.024 * (j % 6) + 0.052 * s;
      const phase = q - delay;
      const flap = 0.093 * sin(phase * 3.71 + 0.31 * sin(phase * 1.42))
                 + 0.035 * sin(phase * 5.31);
      let swing = flap + 0.164 * p.wingImpulse(delay) + 0.022 * sin(phase * 2.8 + j * 0.32);
      const spread = 0.048 * sin(phase * 2.19) * (2.3 - (j % 6)) / 3;
      const bnc = p.wingBounce(delay);
      swing *= energy * (1 - fold * 0.78);
      f.move(
        null,
        [
          0.121 * sin(phase * 2.8),
          s * (swing * 1.53 + 0.08 * wi + fold * 0.4),
          s * (swing * (1 - 0.17 * wi) + spread + fold * (wi * 0.39 - 0.18)),
        ],
        [1 - 0.41 * bnc * energy - 0.276 * fold, 1 + 0.42 * bnc * energy, 1],
      );
    }
  }

  // --- halo (movimiento.py:169) ---
  // `q*.53` es una rotación MONÓTONA, no un oscilador: en el kit el halo gira
  // sin parar durante la toma y en bucle sigue girando igual. No hace falta
  // re-fasearlo (al contrario: cortarlo en seno sería menos fiel). Lo que SÍ
  // hace falta para la máquina de estados es poder cambiar su VELOCIDAD: si se
  // cambiara el coeficiente .53 en caliente el ángulo `q*k` daría un salto de
  // `q*Δk` (enorme, porque `q` crece sin límite), así que `states.js` integra
  // la velocidad y pasa el ángulo ya acumulado en `p.haloSpin`.
  if (halo) {
    halo.move(
      [0, 0.046 * sin(q * 2.45 - 0.68) + 0.81 * p.haloBounce, 0],
      [0.18 + 0.067 * sin(q * 2), haloSpin, -tilt * 0.45 + 0.057 * sin(q * 1.8)],
    );
  }
}

/* ------------------------------------------------------------------ */
/* Modo shot3: pose(3, t) literal                                      */
/* ------------------------------------------------------------------ */

const SHOT = 3;
const SHOT_BEAT = 2.06;          // beat=[.61,1.84,1.18,2.06][shot]
const SHOT_BLINKS = [1.015, 3.29]; // ((.92,3.27),(1.68,3.4),(.685,2.9),(1.015,3.29))[shot]

export function poseShot3(rig, t) {
  const q = t + SHOT * 3.44;
  const drift = 0.046 * sin(2.17 * q) + 0.024 * sin(3.72 * q - 0.49);
  const x = 0.04 * sin(q * 1.69);
  let y = 0.096 * sin(2.08 * q - 0.62) + 0.027 * sin(4.33 * q + 0.4);
  const z = 0.054 * sin(1.81 * q + 0.56);
  const gaze = 0; // la rama `else` (shot 3) nunca asigna gaze
  const focus = -0.53;

  // rama `else` de pose(): shot == 3
  const nod = 0.16 * bell(t, 1.35, 0.48) - 0.105 * bell(t, 2.35, 0.65);
  const tilt = -0.155 * bell(t, 2.69, 0.58);
  y += 0.18 * sin(1.61 * t - 0.76);
  const orbit = 0.19 - 0.29 * cue(t, -0.25, 4.31);
  const distance = 7.98 + 0.5 * sin(1.26 * t);
  const turn = 0.24 - 0.36 * cue(t, 0.09, 1.85);
  const look = -0.7 * bell(t, 1.12, 0.53);
  const lift = 1.61;

  const puff = bounce(t, SHOT_BEAT) * 0.61; // (.61 if shot==3 else 1.) * energy(=1)
  y += -0.084 * bell(t, SHOT_BEAT - 0.21, 0.17)
     + 0.152 * bell(t, SHOT_BEAT + 0.17, 0.253)
     - 0.042 * bell(t, SHOT_BEAT + 0.55, 0.225);

  const yaw = turn + orbit + drift;
  const breath = 0.022 * sin(2 * q - 0.53) + puff;

  const blink = (s) => {
    let close = 0;
    for (const center of SHOT_BLINKS) {
      const u = t - center - 0.008 * s;
      const hold = center < 2 ? 0.61 : 0.026; // `shot==3 and center<2`
      close = Math.max(close, cue(u, -0.092, 0) * (1 - cue(u, hold, hold + 0.144)));
    }
    return close;
  };

  applyRig(rig, {
    q, x, y, z, yaw, tilt, drift, nod, lift, distance, breath, gaze, look, blink,
    wingImpulse: (delay) => {
      const u = t - delay;
      return bell(u, SHOT_BEAT - 0.18, 0.195)
           - 0.84 * bell(u, SHOT_BEAT + 0.24, 0.252)
           + 0.29 * bell(u, SHOT_BEAT + 0.61, 0.26);
    },
    wingBounce: (delay) => bounce(t - delay, SHOT_BEAT),
    haloBounce: bounce(t - 0.115, SHOT_BEAT),
  });

  return {
    camera: [distance * sin(orbit), lift, distance * cos(orbit)],
    target: [x * 0.69, focus + y * 0.41, 0],
  };
}
