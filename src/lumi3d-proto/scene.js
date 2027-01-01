/**
 * LUMI 3D · PROTOTIPO AISLADO — montaje three.js.
 *
 * Contexto WebGL PROPIO y aislado. NO comparte nada con el motor de cimática
 * (`src/core/simulation.js` / `cymatics.js`): son sistemas separados y deben
 * seguir siéndolo.
 */
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  RawShaderMaterial,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  Matrix4,
  Vector2,
  Vector3,
  DoubleSide,
  GLSL3,
  NoToneMapping,
  LinearSRGBColorSpace,
  ColorManagement,
} from 'three';

import { buildLumi } from './rig.js';
import { VERTEX_SHADER, FRAGMENT_SHADER } from './shaders.js';
import { Post, supportsHalfFloatTargets } from './post.js';
import {
  poseShot3, SHOT_FOV_DEG, SHOT_ASPECT,
  IDLE_FOV_DEG, IDLE_TARGET, IDLE_FULL_FOV_DEG, IDLE_FULL_TARGET,
} from './pose.js';
import { LumiStateMachine } from './states.js';

// El shader hace su propio tonemap + gamma (film() de optica.glsl). Cualquier
// gestión de color extra de three.js sería un doble encoding.
ColorManagement.enabled = false;

/**
 * Tope del ratio de píxel del lienzo, en píxeles de dispositivo por px CSS.
 *
 * El prototipo multiplicaba `devicePixelRatio` por el supersample fijo (×2) con
 * un tope de 4: en un teléfono de dpr 3 eso pedía ×6 (recortado a ×4), o sea
 * 4-9× el área de búfer de un escritorio dpr 1 — y el coste del post-proceso
 * (la pirámide de bloom) escala con el ÁREA, no con la geometría.
 *
 * Regla nueva: `min(dpr × supersample, max(3, dpr))`.
 *   dpr 1 → ×2  (idéntico al prototipo: todas las mediciones de los hitos
 *                anteriores siguen siendo válidas tal cual)
 *   dpr 2 → ×3  (supersample efectivo 1.5; 56% del área de la regla vieja)
 *   dpr 3 → ×3  (sin supersample: el búfer coincide EXACTO con los píxeles
 *                físicos de la pantalla; 25% del área de la regla vieja)
 *   dpr 4 → ×4  (el suelo `max(…, dpr)` impide que se vea borroso: nunca se
 *                renderiza por debajo de la resolución física del panel)
 *
 * El 3 sale de que por encima de ~3 px de dispositivo por px CSS el ojo ya no
 * resuelve más detalle en un widget de 84px, y de que a dpr≥3 el propio panel
 * ya hace de antialias; el MSAA ×4 del búfer de belleza sigue activo en todos
 * los casos, así que los bordes no dependen del supersample.
 */
const MAX_PIXEL_RATIO = 3;

function pixelRatioFor(supersample, maxRatio) {
  const dpr = window.devicePixelRatio || 1;
  return Math.min(dpr * supersample, Math.max(maxRatio, dpr));
}

/** Fusiona todas las `parts` de un Node en una sola BufferGeometry. */
function geometryFor(node) {
  let nv = 0;
  let ni = 0;
  for (const p of node.parts) {
    nv += p.h * p.w;
    ni += p.idx.length;
  }
  const position = new Float32Array(nv * 3);
  const aNo = new Float32Array(nv * 3);
  const aUv = new Float32Array(nv * 2);
  const aMat = new Float32Array(nv * 4);
  const aDet = new Float32Array(nv * 3);
  const index = new Uint32Array(ni);

  let vo = 0; // offset en vértices
  let io = 0;
  for (const p of node.parts) {
    const count = p.h * p.w;
    position.set(p.xyz, vo * 3);
    aNo.set(p.normal, vo * 3);
    aUv.set(p.uv, vo * 2);
    const [r, g, b, metal, rough, light, kind] = p.material;
    for (let i = 0; i < count; i++) {
      const o4 = (vo + i) * 4;
      aMat[o4] = r; aMat[o4 + 1] = g; aMat[o4 + 2] = b; aMat[o4 + 3] = metal;
      const o3 = (vo + i) * 3;
      aDet[o3] = rough; aDet[o3 + 1] = light; aDet[o3 + 2] = kind;
    }
    for (let i = 0; i < p.idx.length; i++) index[io + i] = p.idx[i] + vo;
    vo += count;
    io += p.idx.length;
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(position, 3));
  geo.setAttribute('aNo', new BufferAttribute(aNo, 3));
  geo.setAttribute('aUv', new BufferAttribute(aUv, 2));
  geo.setAttribute('aMat', new BufferAttribute(aMat, 4));
  geo.setAttribute('aDet', new BufferAttribute(aDet, 3));
  geo.setIndex(new BufferAttribute(index, 1));
  return { geo, triangles: ni / 3, vertices: nv };
}

export class Lumi3D {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} opts
   *   detail       multiplicador de subdivisión (1 = fidelidad del kit)
   *   mode         'idle' | 'shot3'
   *   size         lado en px CSS
   *   supersample  factor sobre devicePixelRatio
   *   wings, halo  false para construir solo un trozo (medición por bloque)
   *   post         false para saltarse el post-proceso entero
   *   bloom        false para el post sin bloom
   *   vignette, floor, grain, glowAlpha, msaa   ajustes del post
   */
  constructor(canvas, opts = {}) {
    const detail = opts.detail ?? 1;
    // `states` es el modo del widget (máquina de estados completa); `shot3`
    // sigue siendo la réplica literal de la toma del kit para comparar 1:1.
    this.mode = opts.mode === 'shot3' ? 'shot3' : 'states';
    this.supersample = opts.supersample ?? 2;
    // Tope del ratio de píxel REAL del lienzo (píxeles de dispositivo por px
    // CSS). Ver `setSize()` para el razonamiento del número.
    this.maxPixelRatio = opts.maxPixelRatio ?? MAX_PIXEL_RATIO;

    const withWings = opts.wings !== false;
    const withHalo = opts.halo !== false;
    this.rig = buildLumi(detail, { wings: withWings, halo: withHalo });

    // El encuadre de idle depende de si hay alas: con solo la cabeza se usa el
    // teleobjetivo del hito anterior; con el personaje completo hace falta
    // abrir a 31° o las puntas de las plumas quedan fuera de cuadro.
    const full = withWings || withHalo;
    this.states = new LumiStateMachine(opts.seed ?? 313, full ? IDLE_FULL_TARGET : IDLE_TARGET);
    if (opts.state) this.states.lock(opts.state);
    /** Lo que devolvió la máquina en el último `update()` (para el HUD). */
    this.view = null;

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(
      this.mode === 'shot3' ? SHOT_FOV_DEG : (full ? IDLE_FULL_FOV_DEG : IDLE_FOV_DEG),
      this.mode === 'shot3' ? SHOT_ASPECT : 1,
      0.1,
      30,
    );

    this.material = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        // `modelMatrix` / `viewMatrix` / `projectionMatrix` los inyecta
        // WebGLRenderer solo; `camera` (posición de cámara en mundo) se setea
        // a mano para no depender de que three.js rellene `cameraPosition`.
        camera: { value: new Vector3() },
        time: { value: 0 },
        uDirect: { value: 0 },
      },
      // El kit no activa GL_CULL_FACE y el shader voltea la normal: DoubleSide
      // es lo único equivalente.
      side: DoubleSide,
      transparent: false,
      depthTest: true,
      depthWrite: true,
    });

    this.meshes = [];
    this.triangles = 0;
    this.vertices = 0;
    this.drawCalls = 0;
    for (const node of this.rig.nodes) {
      if (!node.parts.length) continue;
      const { geo, triangles, vertices } = geometryFor(node);
      const mesh = new Mesh(geo, this.material);
      mesh.name = node.name;
      mesh.matrixAutoUpdate = false;
      mesh.matrixWorldAutoUpdate = false; // el world lo calculamos nosotros
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.meshes.push({ node, mesh });
      this.triangles += triangles;
      this.vertices += vertices;
      this.drawCalls++;
    }

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;

    // --- post-proceso ---
    // Si el contexto no sabe renderizar a medio flotante no hay forma honesta
    // de hacer bloom (en 8 bits la luz se recorta a 1.0 antes del tonemap y el
    // resplandor desaparece), así que se cae al camino directo del hito
    // anterior en vez de fingir un bloom sobre datos ya recortados.
    this.hdrSupported = supportsHalfFloatTargets(this.renderer);
    const wantPost = opts.post !== false && this.hdrSupported;
    this.post = wantPost
      ? new Post(this.renderer, {
        msaa: Math.min(opts.msaa ?? 4, this.renderer.capabilities.maxSamples || 0),
        bloom: opts.bloom !== false,
        // La viñeta radial es literal del kit en los dos modos.
        vignette: opts.vignette ?? 1,
        // El oscurecido del tercio inferior (`.28+.72*smoothstep(.02,.37,uv.y)`)
        // en el kit apaga el SUELO del laboratorio, que queda por debajo del
        // personaje en un cuadro 9:16. En un recorte cuadrado ese tercio ya es
        // LUMI, así que aplicarlo le comería el mentón y las alas bajas: va
        // activo solo en shot3, donde el encuadre sí coincide con el del kit.
        floor: opts.floor ?? (this.mode === 'shot3' ? 1 : 0),
        grain: opts.grain ?? 1,
        glowAlpha: opts.glowAlpha ?? 1.6,
      })
      : null;
    this.material.uniforms.uDirect.value = this.post ? 0 : 1;

    this._tmp = new Matrix4();
    this._camPos = new Vector3();
    this._target = new Vector3();
    this.orbitAz = 0;
    this.pointer = null;
    this.setSize(opts.size ?? 200);
  }

  /** Enciende/apaga el post completo en caliente (para medir su coste). */
  setPostEnabled(on) {
    if (on && !this.post) return false;
    this._postOff = !on;
    this.material.uniforms.uDirect.value = on && this.post ? 0 : 1;
    return true;
  }

  setSize(size) {
    const w = this.mode === 'shot3' ? Math.round(size * SHOT_ASPECT) : size;
    const h = this.mode === 'shot3' ? size : size;
    this.renderer.setPixelRatio(pixelRatioFor(this.supersample, this.maxPixelRatio));
    this.renderer.setSize(w, h, true);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const buf = this.renderer.getDrawingBufferSize(new Vector2());
    if (this.post) this.post.setSize(buf.x, buf.y);
  }

  /** @param {number} t segundos · @param {number} dt delta del frame */
  update(t, dt) {
    const view = this.mode === 'shot3'
      ? poseShot3(this.rig, t % 4) // la toma del kit dura 120 fotogramas a 30 fps
      : this.states.apply(this.rig, t, dt, this.pointer, this.orbitAz);
    this.view = view;

    // world = parent.world @ local, igual que render.py. `rig.nodes` está en
    // orden de creación, que ya es orden padre→hijo.
    for (const node of this.rig.nodes) {
      if (node.parent) node.world.multiplyMatrices(node.parent.world, node.local);
      else node.world.copy(node.local);
    }
    for (const { node, mesh } of this.meshes) {
      mesh.matrix.copy(node.world);
      mesh.matrixWorld.copy(node.world);
    }

    this._camPos.set(view.camera[0], view.camera[1], view.camera[2]);
    this._target.set(view.target[0], view.target[1], view.target[2]);
    this.camera.position.copy(this._camPos);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this._target);
    this.camera.updateMatrixWorld(true);

    this.material.uniforms.camera.value.copy(this._camPos);
    this.material.uniforms.time.value = t;
  }

  render() {
    if (this.post && !this._postOff) {
      this.renderer.setRenderTarget(this.post.beauty);
      this.renderer.render(this.scene, this.camera);
      this.post.resolve();            // deja el target en null (el lienzo)
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    for (const { mesh } of this.meshes) mesh.geometry.dispose();
    this.material.dispose();
    if (this.post) this.post.dispose();
    this.renderer.dispose();
  }
}
