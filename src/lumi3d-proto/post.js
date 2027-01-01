/**
 * LUMI 3D · PROTOTIPO AISLADO — post-proceso, port de `optica.glsl`.
 *
 * Cadena:
 *   1. El personaje se dibuja en `beauty` (RGBA16F, con MSAA si hay), donde
 *      rgb = luz lineal y a = emisión + 1 (el +1 es la cobertura; ver
 *      `shaders.js`).
 *   2. Pirámide de 7 reducciones a la mitad. El primer escalón quita el +1.
 *   3. Composición: bloom (niveles 2..7, pesos del kit), viñeta, tonemap
 *      `film()`, gamma, grade y grano. Sale con alpha premultiplicado para que
 *      el widget se recorte sobre la página.
 *
 * Por qué NO `UnrealBloomPass` de three/examples: pesa ~20 KB más de bundle y
 * hace un bloom distinto (umbral + 5 mips con blur gaussiano separable y
 * curva de dirt). El del kit es una pirámide de cajas pesada por la máscara de
 * emisión; replicarlo es a la vez más barato (7 draws triviales sin blur) y
 * más fiel. Medición del coste real en el HUD/benchmark de la página.
 *
 * Por qué una pirámide de render targets y no `generateMipmap` sobre un solo
 * RGBA16F: `generateMipmap` exige que el formato sea color-renderable Y
 * filtrable, lo que depende de extensiones (`EXT_color_buffer_float`) y del
 * driver. Siete quads de 1 tap × 4 cuestan lo mismo y no dependen de nada.
 */
import {
  WebGLRenderTarget,
  HalfFloatType,
  RGBAFormat,
  LinearFilter,
  ClampToEdgeWrapping,
  NoColorSpace,
  Scene,
  Mesh,
  BufferGeometry,
  BufferAttribute,
  RawShaderMaterial,
  GLSL3,
  Vector2,
  OrthographicCamera,
} from 'three';

import {
  POST_VERTEX_SHADER,
  DOWNSAMPLE_FRAGMENT_SHADER,
  COMPOSITE_FRAGMENT_SHADER,
} from './shaders.js';

/** Mips 2..7 del original. El 0 y el 1 no se suman (el kit tampoco). */
const FIRST_GLOW_LEVEL = 2;
const LAST_GLOW_LEVEL = 7;

/** ¿Puede este contexto renderizar a medio flotante? */
export function supportsHalfFloatTargets(renderer) {
  const gl = renderer.getContext();
  return !!(gl.getExtension('EXT_color_buffer_half_float')
    || gl.getExtension('EXT_color_buffer_float'));
}

function makeTarget(w, h, depth, samples) {
  const rt = new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping,
    wrapT: ClampToEdgeWrapping,
    colorSpace: NoColorSpace,
    depthBuffer: depth,
    stencilBuffer: false,
    generateMipmaps: false,
    samples,
  });
  return rt;
}

export class Post {
  /**
   * @param {import('three').WebGLRenderer} renderer
   * @param {object} opts { msaa, bloom, vignette, floor, grain, glowAlpha }
   */
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.msaa = opts.msaa ?? 4;
    this.width = 0;
    this.height = 0;

    // Triángulo que tapa la pantalla (3 vértices, sin índices).
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(
      new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3,
    ));
    geo.boundingSphere = null;

    this.downMaterial = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: DOWNSAMPLE_FRAGMENT_SHADER,
      uniforms: {
        uSrc: { value: null },
        uTexel: { value: new Vector2() },
        uUnpack: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      transparent: false,
    });

    this.compositeMaterial = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: COMPOSITE_FRAGMENT_SHADER,
      uniforms: {
        uBeauty: { value: null },
        uM2: { value: null },
        uM3: { value: null },
        uM4: { value: null },
        uM5: { value: null },
        uM6: { value: null },
        uM7: { value: null },
        uBloom: { value: opts.bloom === false ? 0 : 1 },
        uVignette: { value: opts.vignette ?? 1 },
        uFloor: { value: opts.floor ?? 0 },
        uGrain: { value: opts.grain ?? 1 },
        uGlowAlpha: { value: opts.glowAlpha ?? 1.6 },
      },
      depthTest: false,
      depthWrite: false,
      transparent: false,
    });

    this.quad = new Mesh(geo, this.downMaterial);
    this.quad.frustumCulled = false;
    this.quad.matrixAutoUpdate = false;
    this.quad.matrixWorldAutoUpdate = false;
    this.quadScene = new Scene();
    this.quadScene.add(this.quad);
    // Cámara inerte: el vertex shader del post ignora toda matriz.
    this.quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.beauty = null;
    this.levels = [];
  }

  get bloom() { return this.compositeMaterial.uniforms.uBloom.value > 0.5; }
  set bloom(on) { this.compositeMaterial.uniforms.uBloom.value = on ? 1 : 0; }

  setUniform(name, value) {
    const u = this.compositeMaterial.uniforms[name];
    if (u) u.value = value;
  }

  setSize(w, h) {
    if (w === this.width && h === this.height) return;
    this.dispose(true);
    this.width = w;
    this.height = h;

    this.beauty = makeTarget(w, h, true, this.msaa);
    this.levels = [];
    let lw = w;
    let lh = h;
    for (let i = 1; i <= LAST_GLOW_LEVEL; i++) {
      lw = Math.max(1, Math.floor(lw / 2));
      lh = Math.max(1, Math.floor(lh / 2));
      this.levels.push(makeTarget(lw, lh, false, 0));
    }
  }

  /** Dibuja el quad con `material` sobre `target` (null = lienzo). */
  _blit(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  /** Llamar DESPUÉS de haber renderizado la escena en `post.beauty`. */
  resolve() {
    const u = this.downMaterial.uniforms;
    if (this.bloom) {
      let src = this.beauty;
      for (let i = 0; i < this.levels.length; i++) {
        u.uSrc.value = src.texture;
        u.uTexel.value.set(1 / src.width, 1 / src.height);
        u.uUnpack.value = i === 0 ? 1 : 0;   // quita el +1 de cobertura
        this._blit(this.downMaterial, this.levels[i]);
        src = this.levels[i];
      }
    }

    const c = this.compositeMaterial.uniforms;
    c.uBeauty.value = this.beauty.texture;
    for (let lvl = FIRST_GLOW_LEVEL; lvl <= LAST_GLOW_LEVEL; lvl++) {
      // `levels[0]` es el nivel 1, así que el nivel N está en levels[N-1].
      c[`uM${lvl}`].value = this.bloom ? this.levels[lvl - 1].texture : null;
    }
    this._blit(this.compositeMaterial, null);
  }

  /** @param {boolean} keepMaterials true al redimensionar. */
  dispose(keepMaterials = false) {
    if (this.beauty) this.beauty.dispose();
    for (const l of this.levels) l.dispose();
    this.beauty = null;
    this.levels = [];
    if (!keepMaterials) {
      this.downMaterial.dispose();
      this.compositeMaterial.dispose();
      this.quad.geometry.dispose();
    }
  }
}
