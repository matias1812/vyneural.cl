/**
 * LUMI 3D · PROTOTIPO AISLADO — port a JS de `escena.py` del kit LUMI_V7_Editable.
 *
 * Nada de esto toca el reproductor real. Es un árbol de prueba para validar
 * visualmente si LUMI puede renderizarse en vivo (geometría + animación 100%
 * procedurales, como en el kit original) en vez de como foto estática 2D.
 *
 * REGLA DE ORO: esto es solo geometría/visual. No toca audio ni reproducción.
 *
 * Fidelidad: `trs`, `Node`, `surface`, `ball` y `tube` son traducciones 1:1 del
 * Python. Las convenciones que importan y que NO se pueden cambiar:
 *
 *  - `trs(p,r,s)` arma Rz(rz)·Ry(ry)·Rx(rx) (equivale a Euler order 'ZYX' de
 *    three.js) y luego escala por columnas (M = T·R·S). Se construye con
 *    Matrix4.set(), que recibe row-major, igual que la matriz escrita en numpy.
 *  - El `uv` que emite `ball()` NO es [0,1]: es (x, y) del punto en la esfera
 *    unitaria. El shader `luz.glsl` depende de eso para colocar el rubor de los
 *    cachetes (kind 1), la cuenca del ojo y el degradado del iris (kind 5).
 *    Por eso no se puede usar THREE.SphereGeometry.
 *  - Las normales de `ball()` se dividen por la escala ANTES de normalizar
 *    (inversa-transpuesta analítica del elipsoide) y después se rotan.
 *  - El devanado de triángulos se copia tal cual; el original no activa
 *    GL_CULL_FACE y el shader voltea la normal con `if(dot(N,V)<0.) N=-N`,
 *    así que el material debe ir en DoubleSide.
 */
import { Matrix4 } from 'three';

export const TAU = 2 * Math.PI;

const ZERO3 = [0, 0, 0];
const ONE3 = [1, 1, 1];

/**
 * trs() de escena.py: Rz·Ry·Rx + escala por columnas, devuelto como Matrix4.
 * Acepta `null`/`undefined` en cualquier argumento, porque los `move()` del
 * port llaman con huecos (`move(null, rot, scale)`) igual que los kwargs del
 * Python (`head.move(r=..., s=...)`). Los defaults de JS NO cubren `null`.
 */
export function trs(p, r, s) {
  p = p || ZERO3;
  r = r || ZERO3;
  s = s || ONE3;
  const [rx, ry, rz] = r;
  const a = Math.cos(rx), b = Math.sin(rx);
  const c = Math.cos(ry), d = Math.sin(ry);
  const e = Math.cos(rz), f = Math.sin(rz);
  const m = new Matrix4();
  // Matrix4.set() es row-major: misma disposición literal que el array numpy.
  m.set(
    e * c, e * d * b - f * a, e * d * a + f * b, p[0],
    f * c, f * d * b + e * a, f * d * a - e * b, p[1],
    -d, c * b, c * a, p[2],
    0, 0, 0, 1,
  );
  // numpy: m[:3,:3] *= s  → escala la COLUMNA j por s[j].
  const t = m.elements; // column-major: col j = t[4j], t[4j+1], t[4j+2]
  t[0] *= s[0]; t[1] *= s[0]; t[2] *= s[0];
  t[4] *= s[1]; t[5] *= s[1]; t[6] *= s[1];
  t[8] *= s[2]; t[9] *= s[2]; t[10] *= s[2];
  return m;
}

/** Aplica la parte 3x3 de una Matrix4 a un vector (convención columna). */
function applyMat3(m, x, y, z, out) {
  const t = m.elements;
  out[0] = t[0] * x + t[4] * y + t[8] * z;
  out[1] = t[1] * x + t[5] * y + t[9] * z;
  out[2] = t[2] * x + t[6] * y + t[10] * z;
  return out;
}

/**
 * Node de escena.py. Guarda `base`, `local` y `world`; `move()` hace
 * local = base @ trs(...). Cada Node acumula "parts" (mallas con material).
 */
export class Node {
  constructor(name, parent = null, base = null) {
    this.name = name;
    this.parent = parent;
    this.base = base || trs();
    this.local = this.base.clone();
    this.world = new Matrix4();
    this.parts = [];
  }

  move(p, r, s) {
    this.local.multiplyMatrices(this.base, trs(p, r, s));
    return this;
  }

  reset() {
    this.local.copy(this.base);
    return this;
  }

  /**
   * surface() de escena.py. `xyz` y `normal` son grids (h, w, 3) aplanados en
   * Float64Array de h*w*3; `uv` es h*w*2. Si falta `uv`, se genera el meshgrid
   * [0,1] (lo que usa `tube`). Si falta `normal`, se calcula por gradiente
   * (`unit(cross(d/dj, d/di))`), que es el camino que usa `feather()`.
   */
  surface(h, w, xyz, material, uv, normal) {
    if (!normal) {
      normal = gradientNormals(h, w, xyz);
    }
    if (!uv) {
      uv = new Float64Array(h * w * 2);
      for (let i = 0; i < h; i++) {
        for (let j = 0; j < w; j++) {
          const o = (i * w + j) * 2;
          uv[o] = w > 1 ? j / (w - 1) : 0;
          uv[o + 1] = h > 1 ? i / (h - 1) : 0;
        }
      }
    }
    // ids = (arange(h-1)[:,None]*w + arange(w-1)).ravel()
    // idx = ids[:,None] + [0,1,w,w,1,w+1]  → 2 triángulos por quad
    const quads = (h - 1) * (w - 1);
    const idx = new Uint32Array(quads * 6);
    let k = 0;
    for (let i = 0; i < h - 1; i++) {
      for (let j = 0; j < w - 1; j++) {
        const p = i * w + j;
        idx[k++] = p; idx[k++] = p + 1; idx[k++] = p + w;
        idx[k++] = p + w; idx[k++] = p + 1; idx[k++] = p + w + 1;
      }
    }
    this.parts.push({ h, w, xyz, normal, uv, idx, material });
  }
}

/**
 * Camino `normal is None` de `Node.surface()`:
 *   normal = unit(cross(np.gradient(xyz, axis=1), np.gradient(xyz, axis=0)))
 *
 * `np.gradient` usa diferencias centradas en el interior y a un solo lado en
 * los bordes (paso 1, porque no se le pasa espaciado). Eso importa: la malla de
 * `feather()` cierra el ángulo en 0 y TAU, así que la primera y la última
 * columna son el mismo punto pero reciben una normal ligeramente distinta a la
 * del interior. El original tiene exactamente la misma costura; replicarla es
 * lo que mantiene el port 1:1 (y es invisible: ahí el sombreado ya coincide
 * porque el shader voltea la normal según la vista).
 */
function gradientNormals(h, w, xyz) {
  const nrm = new Float64Array(h * w * 3);
  const gj = [0, 0, 0];
  const gi = [0, 0, 0];
  for (let i = 0; i < h; i++) {
    for (let j = 0; j < w; j++) {
      const o = (i * w + j) * 3;
      for (let c = 0; c < 3; c++) {
        // d/dj (axis=1 en numpy)
        if (w === 1) gj[c] = 0;
        else if (j === 0) gj[c] = xyz[(i * w + 1) * 3 + c] - xyz[(i * w) * 3 + c];
        else if (j === w - 1) gj[c] = xyz[(i * w + w - 1) * 3 + c] - xyz[(i * w + w - 2) * 3 + c];
        else gj[c] = (xyz[(i * w + j + 1) * 3 + c] - xyz[(i * w + j - 1) * 3 + c]) / 2;
        // d/di (axis=0 en numpy)
        if (h === 1) gi[c] = 0;
        else if (i === 0) gi[c] = xyz[(w + j) * 3 + c] - xyz[j * 3 + c];
        else if (i === h - 1) gi[c] = xyz[((h - 1) * w + j) * 3 + c] - xyz[((h - 2) * w + j) * 3 + c];
        else gi[c] = (xyz[((i + 1) * w + j) * 3 + c] - xyz[((i - 1) * w + j) * 3 + c]) / 2;
      }
      nrm[o] = gj[1] * gi[2] - gj[2] * gi[1];
      nrm[o + 1] = gj[2] * gi[0] - gj[0] * gi[2];
      nrm[o + 2] = gj[0] * gi[1] - gj[1] * gi[0];
      normalize3(nrm, o);
    }
  }
  return nrm;
}

/** unit() de escena.py sobre un solo vector, in-place. */
function normalize3(v, o) {
  const n = Math.hypot(v[o], v[o + 1], v[o + 2]);
  const d = n < 1e-10 ? 1e-10 : n;
  v[o] /= d; v[o + 1] /= d; v[o + 2] /= d;
}

/**
 * ball() de escena.py.
 *   n   → resolución (longitudes n+1, latitudes n/2+1)
 *   rot → giro en Z aplicado a vértices y normales
 *   tear→ "gota": estrecha x/z hacia arriba (y=+1), da la forma de huevo
 */
export function ball(g, p, s, m, n = 24, rot = 0, tear = 0) {
  const w = n + 1;                       // columnas: a ∈ [0, TAU]
  const h = Math.floor(n / 2) + 1;       // filas:    b ∈ [-pi/2, pi/2]
  const xyz = new Float64Array(h * w * 3);
  const nrm = new Float64Array(h * w * 3);
  const uv = new Float64Array(h * w * 2);
  const R = trs([0, 0, 0], [0, 0, rot], [1, 1, 1]); // v@R en numpy == Rz(rot)·v
  const tmp = [0, 0, 0];
  for (let i = 0; i < h; i++) {
    const b = -Math.PI / 2 + (i * Math.PI) / (h - 1);
    const cb = Math.cos(b), sb = Math.sin(b);
    for (let j = 0; j < w; j++) {
      const a = (j * TAU) / (w - 1);
      const x = Math.cos(a) * cb;
      const y = sb;
      const z = -Math.sin(a) * cb;
      const o3 = (i * w + j) * 3;
      const o2 = (i * w + j) * 2;

      // v = (x*(1-tear*y), y, z*(1-tear*y)); vert = Rz(rot)·(v*s) + p
      const sq = 1 - tear * y;
      applyMat3(R, x * sq * s[0], y * s[1], z * sq * s[2], tmp);
      xyz[o3] = tmp[0] + p[0];
      xyz[o3 + 1] = tmp[1] + p[1];
      xyz[o3 + 2] = tmp[2] + p[2];

      // no = Rz(rot) · unit((x, y + tear*(1-y*y), z) / s)
      nrm[o3] = x / s[0];
      nrm[o3 + 1] = (y + tear * (1 - y * y)) / s[1];
      nrm[o3 + 2] = z / s[2];
      normalize3(nrm, o3);
      applyMat3(R, nrm[o3], nrm[o3 + 1], nrm[o3 + 2], tmp);
      nrm[o3] = tmp[0]; nrm[o3 + 1] = tmp[1]; nrm[o3 + 2] = tmp[2];

      // uv = (x, y) de la esfera unitaria — NO [0,1]. El shader depende de esto.
      uv[o2] = x;
      uv[o2 + 1] = y;
    }
  }
  g.surface(h, w, xyz, m, uv, nrm);
}

/**
 * tube() de escena.py: barrido circular a lo largo de una polilínea.
 *   pts → array de [x,y,z] (longitud N)
 *   r   → radio escalar o array de N radios
 */
export function tube(g, pts, r, m, k = 10) {
  const N = pts.length;
  const w = k + 1;
  const radii = Array.isArray(r) || ArrayBuffer.isView(r) ? r : new Array(N).fill(r);

  // tang = unit(np.gradient(p, axis=0)): diferencias centradas, bordes a un lado
  const tang = new Float64Array(N * 3);
  for (let i = 0; i < N; i++) {
    for (let c = 0; c < 3; c++) {
      let v;
      if (i === 0) v = pts[1][c] - pts[0][c];
      else if (i === N - 1) v = pts[N - 1][c] - pts[N - 2][c];
      else v = (pts[i + 1][c] - pts[i - 1][c]) / 2;
      tang[i * 3 + c] = v;
    }
    normalize3(tang, i * 3);
  }

  // ref = eje con el |componente| máximo más chico (el "menos alineado")
  const maxAbs = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    for (let c = 0; c < 3; c++) maxAbs[c] = Math.max(maxAbs[c], Math.abs(tang[i * 3 + c]));
  }
  let ax = 0;
  // np.argmin devuelve el PRIMER mínimo ante empates; replicamos con '<' estricto.
  if (maxAbs[1] < maxAbs[ax]) ax = 1;
  if (maxAbs[2] < maxAbs[ax]) ax = 2;
  const ref = [0, 0, 0];
  ref[ax] = 1;

  const xyz = new Float64Array(N * w * 3);
  const nrm = new Float64Array(N * w * 3);
  const side = new Float64Array(3);
  const up = new Float64Array(3);
  for (let i = 0; i < N; i++) {
    const tx = tang[i * 3], ty = tang[i * 3 + 1], tz = tang[i * 3 + 2];
    // side = unit(cross(tang, ref))
    side[0] = ty * ref[2] - tz * ref[1];
    side[1] = tz * ref[0] - tx * ref[2];
    side[2] = tx * ref[1] - ty * ref[0];
    normalize3(side, 0);
    // up = cross(tang, side)  (ya unitario: tang ⟂ side y ambos unitarios)
    up[0] = ty * side[2] - tz * side[1];
    up[1] = tz * side[0] - tx * side[2];
    up[2] = tx * side[1] - ty * side[0];

    const rad = radii[i];
    for (let j = 0; j < w; j++) {
      const a = (j * TAU) / (w - 1);
      const ca = Math.cos(a), sa = Math.sin(a);
      const o = (i * w + j) * 3;
      const nx = side[0] * ca + up[0] * sa;
      const ny = side[1] * ca + up[1] * sa;
      const nz = side[2] * ca + up[2] * sa;
      nrm[o] = nx; nrm[o + 1] = ny; nrm[o + 2] = nz;
      xyz[o] = pts[i][0] + rad * nx;
      xyz[o + 1] = pts[i][1] + rad * ny;
      xyz[o + 2] = pts[i][2] + rad * nz;
    }
  }
  g.surface(N, w, xyz, m, null, nrm);
}

/**
 * ring() de escena.py: una envoltura delgada sobre `tube()`. Genera n+1 puntos
 * sobre un arco de circunferencia y los barre.
 *   flat=true  → el anillo queda en el plano XZ (horizontal, el del halo)
 *   flat=false → en el plano XY (vertical)
 *
 * Importante: con start=0 y end=TAU el primer y el último punto COINCIDEN. El
 * `np.gradient` de `tube()` usa diferencia a un lado en los extremos, así que
 * la costura del anillo no es perfectamente continua — igual que en el kit.
 */
export function ring(g, p, r, w, m, flat = false, start = 0, end = TAU, n = 128, k = 10) {
  const pts = new Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const t = start + ((end - start) * i) / n;
    const a = r * Math.cos(t);
    const b = r * Math.sin(t);
    pts[i] = flat
      ? [a + p[0], p[1], b + p[2]]
      : [a + p[0], b + p[1], p[2]];
  }
  tube(g, pts, w, m, k);
}
