/**
 * Tomb Chapel of Raemkai, Gallery 102. The Met's Gallery_102_3623 shows the returns, limestone
 * courses and rows of figures. The false door and carvings are an abbreviated elevation within
 * the recorded envelope. The procession is a drawing, not a transcription of the relief.
 */
import { DataTexture, LinearFilter, MeshStandardMaterial, RedFormat, RepeatWrapping } from 'three';

import { MeshBuilder } from '../lib/index.js';

export const RAEMKAI = 590874;

export const chapel = (() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 1, -0.47]);
  // Stagger the vertical joints. The ends of the courses turn towards the visitor.
  for (let i = 0; i < 5; i++) {
    const y = i / 5;
    const seam = i % 2 ? 0.255 : 0.334;
    for (const side of [-1, 1]) {
      const block = (inner: number, outer: number, face: number): void => {
        const lo = side < 0 ? -outer : inner;
        const hi = side < 0 ? -inner : outer;
        b.box([lo, y + 0.001, -0.47], [hi, y + 0.199, face]);
      };
      block(0.133, seam - 0.0008, -0.324 + (i % 3) * 0.009);
      block(seam + 0.0008, 0.453, -0.308 - (i % 2) * 0.012);
      block(0.454, 0.5, 0.5);
    }
  }
  // Three successively shallower jambs, a recessed panel and an offering ledge.
  b.box([-0.132, 0, -0.47], [0.132, 1, -0.43]);
  for (let i = 0; i < 3; i++) {
    const w = 0.132 - 0.032 * i;
    const h = 0.94 - 0.097 * i;
    const z = -0.16 - i * 0.073;
    b.box([-w, h - 0.091, -0.43], [w, h, z]);
    for (const x of [-w, w - 0.03]) b.box([x, 0.071, -0.43], [x + 0.03, h - 0.093, z - 0.01]);
  }
  b.box([-0.132, 0, -0.43], [0.132, 0.07, -0.055]);
  return b.build();
})();

/** One register of the carving. Draw the profile, kilt, limbs, dish and offerings in relief. */
function procession(): DataTexture {
  const n = 256;
  const marks = new Uint8Array(n * n);
  const stroke = (width: number, ...points: [number, number][]): void => {
    for (const [i, [x, y]] of points.entries()) {
      const next = points[i + 1];
      if (!next) continue;
      const dx = next[0] - x;
      const dy = next[1] - y;
      const steps = Math.ceil(Math.hypot(dx, dy));
      for (let t = 0; t <= steps; t++) {
        const u = Math.round(x + t * dx / steps);
        const v = Math.round(y + t * dy / steps);
        for (let j = -width; j <= width; j++) {
          for (let k = -width; k <= width; k++) {
            if (j * j + k * k <= width * width) marks[(v + j) * n + u + k] = 255;
          }
        }
      }
    }
  };
  stroke(2, [0, 16], [255, 16]);
  stroke(2, [110, 172], [113, 186], [96, 187], [95, 196], [89, 197], [94, 206], [95, 214], [119, 223], [133, 213], [134, 191], [125, 188], [129, 173]);
  stroke(4, [96, 212], [121, 214], [126, 196]);
  stroke(2, [99, 205], [104, 205]);
  stroke(2, [112, 174], [92, 165], [69, 140], [42, 159], [37, 154], [69, 123], [98, 149], [116, 112]);
  stroke(2, [125, 174], [148, 167], [161, 153], [172, 110], [166, 103], [147, 150], [141, 113]);
  stroke(2, [115, 116], [143, 116], [157, 82], [90, 77], [115, 116]);
  for (let x = 102; x < 129; x += 8) stroke(1, [126, 113], [x, 81]);
  stroke(2, [112, 77], [74, 28], [49, 20], [86, 20], [90, 32], [128, 78]);
  stroke(2, [132, 80], [159, 33], [141, 20], [177, 20], [171, 31], [148, 80]);
  stroke(2, [11, 168], [76, 168], [65, 159], [22, 159], [11, 168]);
  stroke(2, [22, 170], [30, 183], [45, 183], [52, 193], [63, 190], [67, 170]);
  stroke(2, [188, 19], [199, 42], [184, 77], [191, 94], [211, 94], [220, 77], [205, 42], [214, 19]);
  stroke(2, [179, 95], [223, 95]);
  const texture = new DataTexture(marks, n, n, RedFormat);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export const limestone = new MeshStandardMaterial({ name: 'gallery-raemkai', color: 0xd6bd86, roughness: 0.92 });
limestone.customProgramCacheKey = () => 'met-raemkai';
limestone.onBeforeCompile = (shader) => {
  shader.uniforms['procession'] = { value: procession() };
  shader.vertexShader = 'varying vec3 vStone;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position;');
  shader.fragmentShader = 'varying vec3 vStone;\nuniform sampler2D procession;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
    float x = abs(vStone.x);
    float along = x + vStone.z * 0.27;
    float grain = fract(52.982 * fract(dot(floor(vec2(along, vStone.y) * vec2(1700.0, 860.0)), vec2(0.06711, 0.00584))));
    float stone = 0.87 + 0.18 * grain + 0.05 * sin(vStone.y * 93.0 + x * 14.0);
    if (x > 0.132 && vStone.z > -0.4) {
      float course = floor(vStone.y * 5.0);
      float field = x > 0.453 ? along + 0.084 : x;
      vec2 q = vec2((field - 0.133) * 9.37 + 0.16 * course, vStone.y * 5.0);
      float cut = texture2D(procession, q).r;
      float lip = texture2D(procession, q + vec2(0.01)).r;
      stone *= 0.84 + 0.035 * course - 0.56 * cut + 0.37 * lip;
    } else {
      stone *= 0.37 + 0.63 * smoothstep(-0.45, -0.15, vStone.z);
    }
    diffuseColor.rgb *= stone;
  `);
};
