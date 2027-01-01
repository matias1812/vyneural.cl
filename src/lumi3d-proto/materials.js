/**
 * LUMI 3D · PROTOTIPO AISLADO — tabla de materiales, port de `mat()` de escena.py.
 *
 * Cada material son 7 floats que viajan como atributos por vértice:
 *   aMat  = vec4(r, g, b, metal)
 *   aDet  = vec3(rough, light/emit, kind)
 * `kind` selecciona la rama de superficie dentro de `luz.glsl`.
 *
 * Incluye los materiales de la CABEZA, las ALAS y el HALO. Los de escenografía
 * (bronze, steel, slate, glass, fabric, blue, violet, wall, floor, rose) siguen
 * fuera a propósito: el prototipo es el personaje, no el laboratorio.
 */

function mat(hex, metal = 0, rough = 0.3, light = 0, kind = 0) {
  return [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255,
    metal, rough, light, kind,
  ];
}

export const MATERIALS = {
  // Nombre original                      hex     metal rough light kind
  pearl: mat('e4dcff', 0.09, 0.28, 0, 1),   // 'Piedra lunar' — la cabeza
  vane0: mat('c9c4ff', 0.18, 0.36, 0, 2),   // 'Nácar 0' — plumas
  vane1: mat('ade1fa', 0.18, 0.36, 0, 2),   // 'Nácar 1'
  vane2: mat('9b93e6', 0.18, 0.36, 0, 2),   // 'Nácar 2'
  vane3: mat('e9e4ff', 0.18, 0.36, 0, 2),   // 'Nácar 3' — reborde del párpado + plumas
  vane4: mat('a09cd9', 0.18, 0.36, 0, 2),   // 'Nácar 4' (el índice 4 no sale sorteado
  //                                           por la tabla de plumas; se incluye para
  //                                           que VANES sea la lista completa del kit)
  gold: mat('ffbd67', 0.86, 0.24, 0, 3),    // 'Latón satinado' — cachetes, cejas, raquis
  ink: mat('180e38', 0.18, 0.33, 0, 0),     // 'Tinta'        — sonrisa, pestaña, ojo
  eye: mat('3689cc', 0.14, 0.16, 0, 5),     // 'Ópalo del iris'
  dark: mat('0d0923', 0.07, 0.12, 0, 6),    // 'Pupila'
  shine: mat('fffaff', 0, 0.12, 2.4, 0),    // 'Reflejo' — brillos emisivos
  hot: mat('ffbc64', 0.2, 0.22, 4.5, 0),    // 'Filamento' — chispa cálida / aro del halo
  aqua: mat('53ffe3', 0.1, 0.2, 3.0, 0),    // 'Menta' — aro exterior del halo
  ice: mat('9ecfff', 0.12, 0.2, 3.4, 0),    // 'Hielo' — contraluz frío del iris
};

/** `vanes` de escena.py, en orden: la tabla de plumas indexa por posición. */
export const VANES = [
  MATERIALS.vane0, MATERIALS.vane1, MATERIALS.vane2, MATERIALS.vane3, MATERIALS.vane4,
];
