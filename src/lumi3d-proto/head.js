/**
 * LUMI 3D · PROTOTIPO AISLADO — construcción de la cabeza, port de escena.py
 * líneas 111-136 (body / head / cachetes / smile / cejas / eyes).
 *
 * FUERA DE ALCANCE a propósito (igual que pidió el encargo): `wings`,
 * `feather()`, `halo`, `ring()`, `drum()` y todo el cuerpo. La cabeza queda
 * "flotando" centrada; `body` existe solo como padre para poder aplicarle el
 * mismo `body.move()` del original cuando se reproduce la toma cinematográfica.
 */
import { Node, ball, tube, trs } from './geometry.js';
import { MATERIALS as M } from './materials.js';

/**
 * @param {number} detail Multiplicador de subdivisión (1 = fidelidad del kit).
 *   El kit original renderiza a 1080x1920 offline; para un widget de 84-120px
 *   se puede bajar sin pérdida visible. Se expone para medir el trade-off.
 */
export function buildHead(detail = 1) {
  // n debe quedar par: `ball` usa n//2 para las latitudes.
  const N = (n) => Math.max(8, Math.round((n * detail) / 2) * 2);

  const nodes = [];
  const track = (node) => { nodes.push(node); return node; };

  const body = track(new Node('LUMI | Vuelo'));
  const head = track(new Node('Núcleo | Inclinación', body));

  // Esfera base con "gota" (tear) → forma de huevo.
  ball(head, [0, 0, 0.12], [0.685, 0.712, 0.57], M.pearl, N(160), 0, 0.092);

  // Cachetes: marca dorada + chispa caliente + reflejo.
  for (const side of [-1, 1]) {
    ball(head, [0.366 * side, -0.127, 0.598], [0.062, 0.024, 0.018], M.gold, N(36), side * 0.18);
    ball(head, [0.45 * side, -0.102, 0.555], [0.012, 0.012, 0.009], M.hot, N(16));
    ball(head, [0.392 * side, -0.18, 0.575], [0.009, 0.009, 0.008], M.shine, N(16));
  }

  // Sonrisa: tubo de radio variable sobre una parábola.
  const smile = track(new Node('Expresión | Sonrisa', head, trs([0, -0.17, 0.692])));
  const xx = linspace(-1, 1, 38);
  tube(
    smile,
    xx.map((u) => [u * 0.106, 0.045 * u * u, -0.002 * u * u]),
    xx.map((u) => 0.015 - 0.007 * u ** 4),
    M.ink,
    14,
  );

  // Cresta dorada de 3 puntos sobre la frente.
  for (const i of [-1, 0, 1]) {
    ball(
      head,
      [i * 0.047, 0.408 - Math.abs(i) * 0.035, 0.56 + Math.abs(i) * 0.022],
      [0.014, i === 0 ? 0.043 : 0.025, 0.012],
      M.gold, N(24), i * 0.39,
    );
  }

  // Ojos: párpado (nácar + tinta), grupo iris (iris, pupila, 3 brillos) y pestaña.
  const eyes = [];
  for (const s of [-1, 1]) {
    const g = track(new Node(`Párpado ${s}`, head,
      trs([s * 0.229, 0.097, 0.631], [0, s * 0.238, -s * 0.045])));
    ball(g, [0, 0, -0.022], [0.203, 0.25, 0.086], M.vane3, N(72));
    ball(g, [0, 0, 0.005], [0.19, 0.232, 0.091], M.ink, N(80));

    const iris = track(new Node(`Mirada ${s}`, g));
    ball(iris, [0, 0, 0.052], [0.162, 0.201, 0.092], M.eye, N(96));
    ball(iris, [0, 0.012, 0.106], [0.119, 0.159, 0.062], M.dark, N(80));
    ball(iris, [-0.053, 0.091, 0.155], [0.038, 0.047, 0.014], M.shine, N(32), -0.32);
    ball(iris, [0.058, -0.073, 0.156], [0.016, 0.016, 0.006], M.ice, N(24));
    ball(iris, [-0.092, 0.035, 0.15], [0.009, 0.01, 0.004], M.shine, N(16));

    const lid = track(new Node(`Pestaña ${s}`, head,
      trs([s * 0.229, 0.084, 0.681], [0, s * 0.238, -s * 0.045])));
    tube(
      lid,
      xx.map((u) => [0.155 * u, 0.057 * u * u - 0.025, -0.049 * u * u]),
      xx.map((u) => 0.019 - 0.011 * u ** 4),
      M.ink,
      16,
    );

    eyes.push({ g, iris, lid, s });
  }

  return { nodes, body, head, smile, eyes };
}

function linspace(a, b, n) {
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = a + ((b - a) * i) / (n - 1);
  return out;
}
