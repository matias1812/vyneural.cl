/**
 * LUMI 3D · PROTOTIPO AISLADO — port de `luz.glsl` (GLSL 330) a GLSL ES 300,
 * más el tonemap `film()` + gamma de `optica.glsl` aplicados en el mismo pase.
 *
 * Qué cambió respecto al original y POR QUÉ
 * ----------------------------------------
 * 1. `#version 330` → `#version 300 es`: lo inyecta three.js vía
 *    `glslVersion: THREE.GLSL3` sobre un RawShaderMaterial. Con RawShaderMaterial
 *    three.js NO antepone ningún chunk propio, así que el shader es literalmente
 *    este texto (verificado en WebGLProgram.js: los `#define attribute in` etc.
 *    solo se inyectan cuando `isRawShaderMaterial !== true`).
 * 2. Añadido `precision highp float; precision highp int;`: obligatorio en ES,
 *    y RawShaderMaterial tampoco los antepone. `highp` importa: `sharp` llega a
 *    ~290 y `rand()` usa `floor(tex*1024.)`; en `mediump` ambos degradan.
 * 3. `in`/`out`/`texture()` ya eran sintaxis moderna → sin cambios.
 * 4. Eliminados los uniforms y ramas que no aplican a una cabeza suelta:
 *    `scenic`, `interior`, `routine`, `cool`, `mirrorVP`, `mirrorTex`,
 *    `displayTex`, y los `kind` 4 (malla acústica), 7 (bóveda), 8 (suelo),
 *    9 (basalto) y 10 (monitor). `time` se conserva (sin uso activo) fuera.
 * 5. `kind==2` SÍ se conserva aunque el encargo lo daba por omitible: la cabeza
 *    lo usa en el reborde nacarado del párpado (`vanes[3]` en escena.py:126).
 * 6. El alpha. El original escribe `frag = vec4(light, emit)` y el alpha
 *    alimenta el bloom por mips de `optica.glsl`. Aquí hace falta ADEMÁS saber
 *    qué píxeles tienen geometría, porque el widget se recorta sobre la página
 *    (el kit renderiza sobre un fondo opaco y no necesita cobertura). Se
 *    resuelve con un desplazamiento de 1: el material escribe `emit + 1` y el
 *    búfer se limpia a 0, así que en el post:
 *        cobertura = clamp(a, 0, 1)      (fraccionaria si hay MSAA)
 *        emit      = max(a - 1, 0)       (el valor del kit, intacto)
 *    No hace falta un segundo attachment ni un alpha negativo (que three
 *    premultiplicaría al limpiar y rompería el color de fondo).
 * 7. `uDirect` conserva el camino antiguo (tonemap dentro de este shader,
 *    alpha = 1, sin post). Existe para poder MEDIR el coste del post-proceso
 *    contra la línea base del hito anterior, no como modo de uso.
 * 8. De `optica.glsl` se porta ahora casi todo en `post.js`: bloom por pirámide
 *    de mips, viñeta, tonemap, gamma, grade y grano.
 *
 * Lo que SIGUE sin portarse de `optica.glsl`, y por qué
 * -----------------------------------------------------
 * · DoF. No es una pérdida: `coc = clamp((|z-focus|-.68)*.96, 0, 2.67)` con
 *   `focus = |cámara - cabeza| - .29`. Todo el personaje cae dentro de ±0.8 de
 *   la cabeza, así que su `coc` va de 0 (cara, plumas delanteras) a ~0.39 en
 *   las puntas más lejanas → radio de desenfoque < 0.4 px. El DoF del kit
 *   existe para difuminar la ESCENOGRAFÍA, que aquí no se renderiza.
 * · El término de contacto `shade`: 14 muestras de la textura de profundidad
 *   en espiral, `shade += smoothstep(.004,.04,diff)*(1-smoothstep(.052,.45,diff))`,
 *   y luego `c *= 1 - shade*.045`. ESTO SÍ ES UNA DIFERENCIA REAL: oscurece
 *   hasta un ~60 % los huecos entre superficies separadas por 0.004-0.45
 *   unidades, que es exactamente la separación entre plumas superpuestas
 *   (0.018 por pluma, 0.17 entre cobertoras y primarias). Sin él las alas
 *   quedan algo más planas entre sí que en el render del kit. Portarlo pide
 *   una `DepthTexture` en el búfer de belleza (y que resuelva bien con MSAA) y
 *   14 muestras más por píxel: pendiente, no olvidado.
 * · El grano se aplica aquí a resolución de búfer (supersampleada) y en el kit
 *   a resolución de salida, así que sale más fino.
 */

export const VERTEX_SHADER = /* glsl */ `
precision highp float;
precision highp int;

// Provistos automáticamente por WebGLRenderer incluso para RawShaderMaterial
// (WebGLRenderer.setProgram: projectionMatrix siempre; viewMatrix cuando
// material.isShaderMaterial — RawShaderMaterial hereda ese flag; modelMatrix
// desde renderBufferDirect con object.matrixWorld).
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

in vec3 position;   // pt  en render.py
in vec3 aNo;        // no
in vec2 aUv;        // uv  (para ball() es (x,y) de la esfera unitaria)
in vec4 aMat;       // mat  = vec4(rgb, metal)
in vec3 aDet;       // attr = vec3(rough, light, kind)

out vec3 pos, normal;
out vec2 tex;
out vec4 color;
out vec3 details;

void main(){
    pos = (modelMatrix * vec4(position, 1.)).xyz;
    // Igual que el vertex shader del kit. La inversa-transpuesta hace falta de
    // verdad: breath y parpadeo aplican escalas NO uniformes (hasta 0.002 en Y
    // con el ojo cerrado), con normalMatrix uniforme las normales se romperían.
    normal = transpose(inverse(mat3(modelMatrix))) * aNo;
    color = aMat;
    details = aDet;
    tex = aUv;
    gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.);
}
`;

export const FRAGMENT_SHADER = /* glsl */ `
precision highp float;
precision highp int;

in vec3 pos, normal;
in vec2 tex;
in vec4 color;
in vec3 details;

uniform vec3 camera;
uniform float time;
// 1 = camino sin post-proceso (tonemap aquí mismo, como en el hito anterior).
// 0 = escribe luz lineal + emisión para que post.js haga bloom/viñeta/tonemap.
uniform float uDirect;

out vec4 frag;

float sat(float a){ return clamp(a, 0., 1.); }
float gauss(float x){ return exp(-x * x); }
float rand(vec2 p){ return fract(52.982 * fract(dot(p, vec2(.06711056, .00583715)))); }

// Entorno del laboratorio: no es un cubemap, son 4 lóbulos gaussianos en la
// dirección de reflexión. Es el responsable directo del nácar de la piel.
vec3 env(vec3 r, float rough){
    float w = .045 + rough * .31;
    vec3 col = vec3(.13, .13, .3) * (.73 + r.y * .5);
    col += vec3(1., .75, .54) * gauss((r.x + .65) / w) * smoothstep(-.51, .27, r.y) * 2.;
    col += vec3(.36, .84, 1.) * gauss((r.x - .72) / w) * 2.8;
    col += vec3(.64, .32, 1.) * gauss((r.y - .36) / w) * 2.2;
    col += vec3(1., .62, .45) * gauss((r.y + .74) / w) * .64;
    return col;
}

vec3 key(vec3 N, vec3 V, vec3 L, vec3 rgb, float sharp, float power, vec3 specular, vec3 diffuse){
    vec3 H = normalize(L + V);
    float spec = pow(sat(dot(N, H)), sharp);
    return rgb * (diffuse * sat((dot(N, L) + .15) / 1.15) + specular * spec * power);
}

// optica.glsl: tonemap ACES aproximado, con el pre-escalado .72 del kit.
vec3 film(vec3 c){
    c *= .72;
    return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
}

void main(){
    vec3 V = normalize(camera - pos);
    vec3 N = normalize(normal);
    // El kit no activa GL_CULL_FACE; voltea la normal aquí. El material va en
    // DoubleSide para reproducirlo exactamente.
    if (dot(N, V) < 0.) N = -N;

    float m = color.w, rough = details.x, emit = details.y;
    int kind = int(details.z + .5);

    vec3 base = color.rgb * color.rgb;          // sRGB → lineal aproximado
    float micro = rand(floor(tex * 1024.)) - .5;

    if (kind == 1){
        // Piel nacarada. tex = (x,y) de la esfera unitaria: el rubor cae en
        // |x|≈.56, y≈-.19 (los cachetes) y la cuenca en |x|≈.34, y≈.11.
        vec2 cheek = (abs(tex) - vec2(.56, .19)) * vec2(6., 9.);
        base = mix(base, vec3(1., .34, .35), .46 * exp(-dot(cheek, cheek)) * step(tex.y, 0.));
        vec2 socket = (vec2(abs(tex.x), tex.y) - vec2(.34, .11)) * vec2(2.85, 2.36);
        base *= 1. - .64 * exp(-pow(dot(socket, socket), 2.));
        base *= 1. + micro * .034;
    }
    if (kind == 2){
        // Nácar con barbas (plumas). En la cabeza solo lo usa el reborde del párpado.
        float u = abs(tex.x);
        float vane = tex.y - u * .104 - .037 * u * u;
        float filament = sin(vane * 365.) * .6 + sin(156. * vane) * .4;
        float lines = 1. - smoothstep(.0, .21, abs(fract(vane * 13.) - .5));
        base *= .96 + .092 * filament - .17 * lines + .04 * micro;
        base *= .56 + .49 * smoothstep(.23, .91, tex.y);
        base = mix(base, vec3(1., .71, .43), smoothstep(.94, .995, u) * .53);
        N = normalize(N + vec3(.028 * filament, .017 * filament, 0));
    }
    if (kind == 3) base *= 1. + micro * .13;
    if (kind == 5){
        // Iris: fibras radiales + degradado turquesa→azul + anillo cálido exterior.
        float radius = length(tex);
        float a = atan(tex.y, tex.x);
        float detail = .12 * sin(a * 79. + radius * 5.) + .19 * sin(a * 134. - radius * 8.) + .07 * sin(a * 189.);
        base = mix(vec3(.04, .17, .83), vec3(.08, .88, 1.), sat(-tex.y + .15));
        base *= .84 + detail;
        base = mix(base, vec3(1., .4, .045), .81 * gauss((radius - .76) / .028));
        base *= 1. - .78 * smoothstep(.87, 1., radius);
        emit = .48;
    }

    float nv = sat(dot(N, V)), rim = pow(1. - nv, 3.);
    vec3 reflection = reflect(-V, N);
    vec3 spec = mix(vec3(.037), base, m);
    vec3 diff = base * (1. - m);
    float scale = kind == 6 ? .09 : 1.;
    float sharp = 1.65 / (rough * rough * rough + .004);

    vec3 light = base * (vec3(.105, .082, .243) + N.y * vec3(.108, .086, .14));
    light += key(N, V, normalize(vec3(-.66, .91, .84)), vec3(1.18, 1.02, .95), sharp, 3. * scale, spec, diff);
    light += key(N, V, normalize(vec3(.83, .13, .46)), vec3(.155, .246, .52), sharp * 1.6, 2. * scale, spec, diff);
    light += key(N, V, normalize(vec3(.72, .68, -.63)), vec3(1., .58, 1.6), 31., 3.6, spec, diff);
    light += key(N, V, normalize(vec3(-.92, .1, -.58)), vec3(.35, 1.3, 1.84), 39., 2.8, spec, diff);
    light += env(reflection, rough) * (spec + .42 * rim) * scale;

    if (kind == 1 || kind == 2){
        light += rim * vec3(.25, .65, 1.06);
        light += vec3(.27, .092, .25) * pow(sat(-N.y), 3.);
    }
    if (kind == 2) light *= .45 + .55 * smoothstep(.52, 1.1, length(pos.xy));
    if (kind == 6) light *= .35;
    light += emit * base;
    if (kind == 1) light *= .88;
    if (kind == 2) light *= .75;

    if (uDirect > .5){
        // Línea base sin post: tonemap + gamma + grade aquí mismo.
        vec3 outc = pow(film(light), vec3(.4545));
        outc = outc * vec3(1.02, .973, 1.) + vec3(.012, .009, .022);
        frag = vec4(outc, 1.);
    } else {
        // Igual que el kit (frag=vec4(light,emit)), con el +1 de cobertura.
        frag = vec4(light, emit + 1.);
    }
}
`;

/* ------------------------------------------------------------------ */
/* Post-proceso (port de optica.glsl)                                  */
/* ------------------------------------------------------------------ */

/** Triángulo que cubre la pantalla; ignora la cámara a propósito. */
export const POST_VERTEX_SHADER = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main(){
    vUv = position.xy * .5 + .5;
    gl_Position = vec4(position.xy, 0., 1.);
}
`;

/**
 * Un escalón de la pirámide: caja de 4 muestras, exactamente lo que hace
 * `build_mipmaps()` del original. `uUnpack` vale 1 solo en el primer escalón
 * (el que lee el búfer de belleza) para quitar el +1 de cobertura ANTES de
 * promediar — hacerlo después falsearía el borde de la silueta.
 */
export const DOWNSAMPLE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uTexel;     // 1 / tamaño de la FUENTE
uniform float uUnpack;
out vec4 frag;
void main(){
    vec4 a = texture(uSrc, vUv + uTexel * vec2(-.5, -.5));
    vec4 b = texture(uSrc, vUv + uTexel * vec2( .5, -.5));
    vec4 c = texture(uSrc, vUv + uTexel * vec2(-.5,  .5));
    vec4 d = texture(uSrc, vUv + uTexel * vec2( .5,  .5));
    frag = vec4(
        (a.rgb + b.rgb + c.rgb + d.rgb) * .25,
        (max(a.a - uUnpack, 0.) + max(b.a - uUnpack, 0.)
       + max(c.a - uUnpack, 0.) + max(d.a - uUnpack, 0.)) * .25
    );
}
`;

/**
 * Composición final: port de `optica.glsl` sin el DoF.
 *
 * El bloom es LITERAL: el original suma los niveles de mip 2..7 del búfer de
 * belleza pesados por `min(emit + .012, .67) * .083`. Aquí esos 6 niveles
 * llegan como 6 texturas de la pirámide en vez de como mips de una sola, que
 * es lo mismo con un `generateMipmap` menos (y sin depender de que el driver
 * acepte mipmaps sobre RGBA16F). El `.012` de base NO es ruido: es el que
 * produce la halación suave sobre TODA la silueta, no solo sobre los emisores.
 *
 * Los niveles son relativos al búfer de belleza, igual que en el kit, y el kit
 * también renderiza a 2× y resuelve a la mitad — con `ss=2` el radio relativo
 * del bloom coincide. Con `ss=1` sale a la mitad de ancho.
 */
export const COMPOSITE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
in vec2 vUv;

uniform sampler2D uBeauty;
uniform sampler2D uM2, uM3, uM4, uM5, uM6, uM7;
uniform float uBloom;      // 0/1
uniform float uVignette;   // peso de 1-.75*dot(d,d)
uniform float uFloor;      // peso de .28+.72*smoothstep(.02,.37,uv.y)
uniform float uGrain;      // peso del grano
uniform float uGlowAlpha;  // cuánto abre el bloom la silueta recortada

out vec4 frag;

// Color de limpieza del kit (render.py: target.clear(.007,.005,.024,0.)).
const vec3 BG = vec3(.007, .005, .024);

vec3 film(vec3 c){
    c *= .72;
    return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
}
vec3 tapGlow(sampler2D s, vec2 uv){
    vec4 t = texture(s, uv);
    return t.rgb * min(t.a + .012, .67) * .083;
}

void main(){
    vec4 b = texture(uBeauty, vUv);
    // Con MSAA el resolve promedia: cov sale fraccionaria en el borde y
    // b.rgb ya viene premultiplicado por esa cobertura (el fondo es 0).
    float cov = clamp(b.a, 0., 1.);

    vec3 glow = vec3(0.);
    if (uBloom > .5){
        glow = tapGlow(uM2, vUv) + tapGlow(uM3, vUv) + tapGlow(uM4, vUv)
             + tapGlow(uM5, vUv) + tapGlow(uM6, vUv) + tapGlow(uM7, vUv);
    }

    // Composición sobre el fondo del kit, para que el tonemap vea los mismos
    // números que veía en el render original.
    vec3 c = b.rgb + BG * (1. - cov) + glow;

    vec2 d = (vUv - .5) * vec2(1., 1.46);
    c *= 1. - .75 * dot(d, d) * uVignette;
    c *= mix(1., .28 + .72 * smoothstep(.02, .37, vUv.y), uFloor);

    vec3 outc = pow(film(c), vec3(.4545));
    outc = outc * vec3(1.02, .973, 1.) + vec3(.012, .009, .022);
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
    outc += grain * .009 * uGrain;

    // El resplandor tiene que poder salirse de la silueta: si no, el halo se
    // recortaría en seco contra la página.
    float a = clamp(cov + max(glow.r, max(glow.g, glow.b)) * uGlowAlpha, 0., 1.);
    frag = vec4(outc * a, a);   // alpha premultiplicado
}
`;
