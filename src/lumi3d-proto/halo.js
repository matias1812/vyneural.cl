/**
 * LUMI 3D · PROTOTIPO AISLADO — halo, port de `escena.py` líneas 160-166.
 *
 * Tres anillos horizontales concéntricos (latón, filamento cálido y menta) más
 * 24 cuentas repartidas sobre el radio exterior; una de cada tres es un
 * 'Reflejo' (emisión 2.4) y es más alta.
 *
 * Los materiales `hot` (emisión 4.5) y `aqua` (3.0) son los emisores más
 * fuertes de todo el personaje: son los que justifican el bloom del
 * post-proceso y los que devuelven el rebote cálido que a la cabeza suelta le
 * faltaba (el `env()` del shader ya tenía el lóbulo cálido, pero sin nada
 * emisivo cerca no se leía).
 */
import { Node, ball, ring, trs, TAU } from './geometry.js';
import { MATERIALS as M } from './materials.js';

const RINGS = [
  [0.547, 0.019, M.gold],
  [0.501, 0.008, M.hot],
  [0.608, 0.005, M.aqua],
];

/**
 * @param {Node} body
 * @param {(n: Node) => Node} track
 * @param {number} detail
 * @returns {Node} el nodo `halo` (la animación lo mueve entero)
 */
export function buildHalo(body, track, detail = 1) {
  const halo = track(new Node('Corona | Órbita', body, trs([0, 0.977, 0.08])));

  const n = Math.max(24, Math.round(128 * detail));
  const k = Math.max(5, Math.round(10 * detail));
  const N = (m) => Math.max(8, Math.round((m * detail) / 2) * 2);

  for (const [r, w, m] of RINGS) {
    ring(halo, [0, 0, 0], r, w, m, true, 0, TAU, n, k);
  }
  for (let i = 0; i < 24; i++) {
    const t = (i * TAU) / 24;
    const r = 0.608;
    ball(halo, [r * Math.cos(t), 0, r * Math.sin(t)],
      [0.017, i % 3 === 0 ? 0.032 : 0.014, 0.017],
      i % 3 ? M.gold : M.shine, N(16));
  }
  return halo;
}
