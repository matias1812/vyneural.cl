/**
 * LUMI 3D · PROTOTIPO AISLADO — montaje del personaje completo.
 *
 * `body` (escena.py:111) no tiene geometría propia: es el nodo raíz del que
 * cuelgan `head`, los 6 pivotes de ala y el `halo`, y es el que recibe el
 * `body.move()` de vuelo. Aquí se respeta esa jerarquía tal cual.
 *
 * El orden de `rig.nodes` tiene que ser padre→hijo: `scene.js` recorre la lista
 * una sola vez calculando `world = parent.world @ local` y no ordena nada.
 * `buildHead()` ya devuelve [body, head, smile, párpados…]; las alas y el halo
 * se añaden detrás, y como su padre (`body`, o el pivote que va justo antes)
 * siempre está más arriba en la lista, el invariante se mantiene.
 */
import { buildHead } from './head.js';
import { buildWings } from './wings.js';
import { buildHalo } from './halo.js';

/**
 * @param {number} detail
 * @param {{wings?: boolean, halo?: boolean}} opts  para medir el coste de cada
 *   bloque por separado (`?part=head` / `?part=nowings` en la página).
 */
export function buildLumi(detail = 1, opts = {}) {
  const rig = buildHead(detail);
  const track = (node) => { rig.nodes.push(node); return node; };

  rig.wings = opts.wings === false ? [] : buildWings(rig.body, track, detail);
  rig.halo = opts.halo === false ? null : buildHalo(rig.body, track, detail);
  return rig;
}
