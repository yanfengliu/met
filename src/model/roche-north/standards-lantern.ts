/** The lower four share one height. The fifth lantern rises above the arm crossing.
 * The upper cornice scallops and the socket are visible in P5 and the 2015
 * oblique of the bank. Dimensions in millimetres. */
import { Matrix4 } from 'three';
import { MeshBuilder } from '../lib/index.js';
import { band, circle, radial, repeat, scroll, TAU, turned } from './standards-cast.js';

function holder(b: MeshBuilder): void {
  turned(b, 12, [
    [0, 2958], [42, 2958], [52, 3037], [70, 3067], [101, 3076],
    [106, 3097], [59, 3106], [52, 3121],
    [55, 3154], [73, 3184], [137, 3215], [158, 3220],
    [162, 3233], [153, 3245], [158, 3269],
    [0, 3266],
  ]);
  repeat(b, 4, one => {
    scroll(one, 4, [
      [0, 3123, 52, 5], [0, 3159, 69, 12, 7], [0, 3193, 105, 23, 12], [0, 3225, 143, 6, 9],
    ]);
  });
}

function frame(b: MeshBuilder): void {
  repeat(b, 4, one => {
    // Splayed post and its flaring cap. The two little curls return towards
    // the glass from either side of the post.
    scroll(one, 5, [
      [0, 3247, 148, 17], [0, 3310, 156, 11],
      [0, 3533, 189, 12], [0, 3565, 193, 17], [0, 3605, 199, 20],
    ]);
    scroll(one, 5, [
      [0, 3567, 195, 7, 12], [0, 3600, 210, 24, 13], [0, 3656, 224, 30, 17],
      [0, 3690, 246, 40, 14], [0, 3718, 260, 19, 7],
    ]);
    for (const s of [-1, 1]) {
      scroll(one, 4, [
        [8 * s, 3634, 210, 10], [21 * s, 3599, 211, 12], [38 * s, 3588, 209, 10],
        [51 * s, 3599, 204, 9], [45 * s, 3611, 203, 7],
      ]);
    }
  }, TAU / 8);
}

function canopy(b: MeshBuilder): void {
  // Four shallow arches. Two staggered rows of fish scales are worked
  // into the metal itself. Keep the end rings level to close the casting.
  const row = (y: number, r: number, arch = 0, drop = 0) => circle(24, a => {
    const archHeight = arch * (.5 + .5 * Math.cos(a * 4));
    const scallop = .5 + .5 * Math.cos(a * 8 + (drop < 0 ? Math.PI : 0));
    return radial(a, r, y + archHeight - Math.abs(drop) * scallop);
  });
  band(b, [
    row(3600, 77), row(3546, 189, 35), row(3551, 204, 35),
    row(3582, 205, 27), row(3614, 206, 18, 23), row(3619, 219, 18, 23),
    row(3661, 199, 4, -29), row(3666, 209, 4, -29),
    row(3697, 150, 0, 16), row(3710, 95),
  ], false, false, [1, 2, 4, 5, 6, 7]);
  // The cap sits on a perforated ventilator. Leave the apertures open.
  turned(b, 10, [
    [0, 3698], [104, 3698], [111, 3715], [65, 3727],
    [0, 3727],
  ]);
  repeat(b, 8, one => {
    scroll(one, 3, [[0, 3713, 74, 16], [0, 3754, 79, 10], [0, 3789, 88, 18]]);
  });
  turned(b, 10, [
    [0, 3772], [91, 3772], [116, 3797], [117, 3807],
    [100, 3824], [56, 3841], [22, 3845], [21, 3857], [33, 3864],
    [32, 3872], [16, 3879], [0, 3879],
  ]);
  turned(b, 8, [
    [0, 3874], [20, 3880], [30, 3895], [32, 3911], [26, 3929], [13, 3938], [0, 3940],
  ]);
}

function bulb(metal: MeshBuilder, glass: MeshBuilder, light: MeshBuilder): void {
  turned(glass, 12, [[0, 3261], [142, 3261], [187, 3603], [0, 3603]]);
  turned(metal, 8, [
    [0, 3445], [25, 3445], [36, 3472], [39, 3517], [52, 3534],
    [66, 3607], [0, 3607],
  ]);
  turned(glass, 8, [
    [0, 3317], [30, 3326], [48, 3348], [52, 3378], [42, 3404], [25, 3432], [23, 3450], [0, 3450],
  ]);
  // Continuous glowing loop. No point light or camera-facing halo.
  scroll(light, 4, [
    [-6, 3447, 0, 4], [-8, 3401, 0, 4], [-22, 3384, 0, 6], [-20, 3361, 0, 7],
    [0, 3350, 0, 8], [20, 3361, 0, 7], [22, 3384, 0, 6], [8, 3401, 0, 4], [6, 3447, 0, 4],
  ]);
}

export function lanterns(metal: MeshBuilder, glass: MeshBuilder, light: MeshBuilder): void {
  const body = new MeshBuilder(), panes = new MeshBuilder(), wire = new MeshBuilder();
  holder(body);
  frame(body);
  canopy(body);
  bulb(body, panes, wire);
  function install(dst: MeshBuilder, part: MeshBuilder): void {
    const geometry = part.build();
    for (let i = 0; i < 5; i++) {
      const a = TAU / 8 + i * TAU / 4;
      const centre = i === 4;
      const location = radial(a, centre ? 0 : 680, centre ? 430 : 0);
      dst.append(geometry, new Matrix4().makeRotationY(centre ? -TAU / 4 : a).setPosition(location));
    }
  }
  install(metal, body);
  install(glass, panes);
  install(light, wire);
}
