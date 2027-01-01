/**
 * LUMI 3D · PROTOTIPO AISLADO — alas, port de `escena.py` líneas 98-109
 * (`feather()`) y 137-159 (el bucle de `wings`).
 *
 * Las "alas" de LUMI no son dos alas de pájaro: son SEIS abanicos (3 por lado)
 * de 10 plumas cada uno, repartidos en un arco que va de +72° a -91°. Por eso en
 * los renders LUMI parece un sol con rayos de nácar y no un ave.
 *
 * Cada pluma es una superficie paramétrica cerrada (un "tubo" aplastado que se
 * ensancha y se afila), NO una malla esculpida:
 *
 *   arc = sin(t·π)                      perfil a lo largo de la pluma
 *   w   = arc^0.66 · (1.33 − 0.64·t)    anchura: máxima cerca del arranque
 *   x   = L·t                           eje largo
 *   y   = bend·arc + W·w·cos(angle)     curvatura lateral + sección
 *   z   = .13·arc − .055·t² + .056·w·sin(angle) + .032·w·(1 − |cos angle|)
 *
 * El último término de `z` es el que le da la arista: en los laterales de la
 * sección (|cos angle| ≈ 0) empuja hacia afuera, así la pluma deja de ser una
 * elipse y pasa a tener lomo. El `uv` que emite es (cos(angle), t) y el shader
 * `kind == 2` depende de eso: `tex.y` es la posición a lo largo de la pluma (de
 * ahí el degradado hacia el cálamo) y `tex.x` el ángulo de la sección (de ahí
 * las barbas y el borde cálido).
 *
 * `feather()` llama a `surface()` SIN normales: usa el camino por gradiente.
 * Encima añade el raquis, un `tube()` de radio decreciente en latón.
 */
import { Node, ball, trs, tube, TAU } from './geometry.js';
import { MATERIALS as M, VANES } from './materials.js';

/**
 * Los tres abanicos por lado: (x, y) del pivote y los 6 ángulos/longitudes de
 * las plumas primarias. Verbatim de escena.py:139-142.
 */
const FANS = [
  { x: 0.305, y: 0.225, angles: [72, 61, 51, 41, 31, 22], lengths: [1.06, 1.26, 1.37, 1.34, 1.20, 1.03] },
  { x: 0.42, y: -0.015, angles: [17, 7, -4, -15, -25, -36], lengths: [1.07, 1.29, 1.37, 1.30, 1.18, 0.94] },
  { x: 0.29, y: -0.26, angles: [-32, -44, -55, -66, -78, -91], lengths: [0.99, 1.16, 1.21, 1.13, 0.97, 0.79] },
];

/** Qué nácar toca a cada pluma (`[3,0,1,0,3,1,1,3,0,3][j]` en el original). */
const VANE_PICK = [3, 0, 1, 0, 3, 1, 1, 3, 0, 3];

/** Los 4 discos concéntricos + el brillo del "ojo" de las plumas j=1 y j=3. */
const OCELLUS = [
  [0, 0.116, 0.081, M.gold],
  [0.01, 0.099, 0.069, M.ink],
  [0.026, 0.074, 0.056, M.eye],
  [0.041, 0.047, 0.044, M.dark],
];

/**
 * feather() de escena.py.
 * @param {Node} g        nodo donde se acumula la malla
 * @param {number} L      largo
 * @param {number} W      media anchura de la sección
 * @param {number} bend   curvatura lateral (ya multiplicada por el lado)
 * @param {number[]} material
 * @param {number} detail multiplicador de subdivisión (1 = fidelidad del kit)
 */
export function feather(g, L, W, bend, material, detail = 1) {
  // meshgrid(linspace(0,TAU,33), linspace(.0002,.9998,54)) → filas=t, cols=angle
  const w = Math.max(9, Math.round(32 * detail) + 1);   // columnas (angle)
  const h = Math.max(8, Math.round(53 * detail) + 1);   // filas (t)
  const xyz = new Float64Array(h * w * 3);
  const uv = new Float64Array(h * w * 2);

  for (let i = 0; i < h; i++) {
    const t = 0.0002 + ((0.9998 - 0.0002) * i) / (h - 1);
    const arc = Math.sin(t * Math.PI);
    const wd = arc ** 0.66 * (1.33 - 0.64 * t);
    const x = L * t;
    const yBase = bend * arc;
    const zBase = 0.13 * arc - 0.055 * t * t;
    for (let j = 0; j < w; j++) {
      const a = (j * TAU) / (w - 1);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const o3 = (i * w + j) * 3;
      const o2 = (i * w + j) * 2;
      xyz[o3] = x;
      xyz[o3 + 1] = yBase + W * wd * ca;
      xyz[o3 + 2] = zBase + 0.056 * wd * sa + 0.032 * wd * (1 - Math.abs(ca));
      uv[o2] = ca;
      uv[o2 + 1] = t;
    }
  }
  // Sin normales: `surface()` las calcula por gradiente, igual que el original.
  g.surface(h, w, xyz, material, uv, null);

  // Raquis: tubo de latón que se afila hacia la punta.
  const nu = Math.max(6, Math.round(41 * detail) + 1);
  const pts = new Array(nu);
  const rad = new Array(nu);
  for (let i = 0; i < nu; i++) {
    const u = 0.12 + ((0.943 - 0.12) * i) / (nu - 1);
    const arc = Math.sin(Math.PI * u);
    pts[i] = [
      L * u,
      bend * arc,
      0.13 * arc - 0.055 * u * u + 0.088 * arc ** 0.66 * (1.33 - 0.64 * u),
    ];
    rad[i] = 0.008 * (1 - u) + 0.001;
  }
  tube(g, pts, rad, M.gold, Math.max(5, Math.round(7 * detail)));
}

/**
 * Bucle `wings` de escena.py:137-159. Cuelga los 6 pivotes de `body` y, de cada
 * pivote, 10 plumas (6 primarias + 4 cobertoras más cortas y adelantadas).
 *
 * @param {Node} body
 * @param {(n: Node) => Node} track  registra el nodo en el orden padre→hijo
 * @param {number} detail
 * @returns {{f: Node, s: number, wi: number, j: number}[]}  igual que `wings`
 *   en el Python: la animación recorre exactamente esta lista.
 */
export function buildWings(body, track, detail = 1) {
  const N = (n) => Math.max(8, Math.round((n * detail) / 2) * 2);
  const wings = [];

  for (const s of [-1, 1]) {
    for (let wi = 0; wi < FANS.length; wi++) {
      const { x, y, angles, lengths } = FANS[wi];
      const pivot = track(new Node(`Ala (${s},${wi})`, body,
        trs([s * x, y, -0.28 - wi * 0.028])));

      for (let j = 0; j < 10; j++) {
        const primary = j < 6;
        const idx = primary ? j : j - 6;
        // Las cobertoras repiten los 4 primeros ángulos, 6° más cerradas.
        const a = ((angles[idx] - (primary ? 0 : 6)) * Math.PI) / 180;
        const L = lengths[idx] * (primary ? 1 : 0.64);
        const bend = (wi === 0 ? 0.124 : -0.105) * (primary ? 1 : 0.66);

        // s === -1 refleja el abanico con `pi - a` (no con una escala negativa:
        // eso invertiría el devanado y el signo de las normales).
        const f = track(new Node(`Pluma (${s},${wi},${j})`, pivot,
          trs([0, 0, 0.018 * idx + (primary ? 0 : 0.17)],
            [0, 0, s === 1 ? a : Math.PI - a])));

        // `(wi==1 and j==2)` suma 1 en Python porque bool es int.
        const vane = (VANE_PICK[j] + (wi === 1 && j === 2 ? 1 : 0)) % 5;
        feather(f, L, primary ? 0.155 : 0.124, bend * s, VANES[vane], detail);

        // Los "ojos" de pavo real sobre la 2ª y la 4ª pluma de cada abanico.
        if (j === 1 || j === 3) {
          const u = 0.731;
          const arc = Math.sin(Math.PI * u);
          const cy = s * bend * arc;
          const cz = 0.13 * arc - 0.055 * u * u + 0.088 * arc ** 0.66 * (1.33 - 0.64 * u);
          for (const [dz, rx, ry, col] of OCELLUS) {
            ball(f, [u * L, cy, cz + dz], [rx, ry, 0.032], col, N(28), -s * bend * 1.7);
          }
          ball(f, [u * L - 0.018 * s, cy + 0.018 * s, cz + 0.072],
            [0.013, 0.013, 0.008], M.shine, N(16));
        }

        wings.push({ f, s, wi, j });
      }
    }
  }
  return wings;
}
