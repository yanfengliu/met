/** The underdress and most of the blown mantle in one surface. The upper
 * folds travel diagonally round the hips. The hem bends around two legs,
 * dipping to the forward ankle and rising to a high loop at the rear. */
import { bell, shell, spot } from './carve.js';
import type { Out } from './out.js';
import { clamp, mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

// X and Z in six runs round the skirt. In order these cross the front
// knee, hanging bells, far thigh, rear knee, back and gathered edge.
const stations = [
  [304,
    -156,84, -139,98, -123,119, -100,129, -83,143, -53,158, -31,163, -9,156, 12,134, 32,104,
    42,136, 46,222, 84,237, 103,143, 122,103, 109,213, 158,243, 201,205, 215,126, 196,1,
    198,-103, 244,-18, 292,99, 271,-94, 329,46, 321,-69, 267,-112, 233,-153, 315,-165, 316,-236,
    207,-200, 218,-270, 183,-312, 141,-288, 103,-251, 80,-343, 0,-303, 3,-179, -35,-213, -79,-176,
    -59,-41, -126,-79, -151,-28, -147,8, -167,2, -190,-46, -183,-4, -197,23, -227,12, -205,73,
    -257,72, -249,139, -219,147, -200,119, -205,163, -168,203, -167,126, -152,160, -137,186, -129,132,
  ],
  [361,
    -154,96, -138,111, -118,119, -108,144, -81,156, -54,184, -33,192, -9,169, 17,152, 31,128,
    41,149, 47,190, 70,219, 98,175, 115,132, 118,216, 151,247, 188,183, 202,102, 172,-15,
    163,-96, 247,-29, 295,67, 255,-79, 320,35, 322,-64, 266,-136, 238,-186, 307,-202, 270,-248,
    188,-204, 222,-267, 208,-326, 146,-256, 117,-255, 105,-323, 35,-329, 3,-187, -28,-205, -64,-188,
    -60,-67, -123,-81, -136,-28, -140,5, -163,-18, -177,-26, -161,14, -193,32, -218,-18, -211,48,
    -249,62, -249,128, -216,156, -192,113, -209,152, -181,190, -162,144, -126,144, -134,177, -118,135,
  ],
  [434,
    -152,123, -132,131, -128,151, -101,172, -84,202, -61,206, -28,209, -6,208, 16,162, 42,141,
    49,150, 57,210, 73,223, 81,164, 92,138, 103,239, 153,255, 180,168, 183,91, 167,12,
    168,-119, 211,-7, 279,47, 258,-52, 312,33, 332,-48, 288,-129, 263,-191, 290,-234, 267,-252,
    213,-201, 219,-246, 195,-292, 164,-292, 138,-208, 133,-337, 77,-333, 20,-195, 8,-219, -39,-172,
    -28,-99, -74,-72, -116,-65, -123,23, -151,2, -162,6, -169,33, -205,26, -215,17, -221,43,
    -257,98, -216,134, -197,112, -193,135, -201,173, -176,186, -149,161, -141,169, -124,196, -118,152,
  ],
  [508,
    -156,154, -133,183, -118,205, -105,218, -79,233, -50,233, -22,220, -8,214, 13,184, 28,167,
    47,163, 53,215, 68,245, 78,177, 84,187, 99,258, 139,227, 154,159, 135,94, 141,43,
    166,-28, 211,12, 262,28, 231,-98, 295,-3, 327,-31, 293,-139, 271,-191, 275,-221, 239,-222,
    218,-181, 216,-225, 192,-275, 165,-255, 150,-210, 152,-305, 108,-310, 79,-179, 67,-230, 15,-213,
    -1,-136, -38,-124, -76,-77, -94,22, -114,-6, -146,-11, -171,-13, -180,47, -197,37, -200,8,
    -231,54, -234,114, -204,115, -195,142, -204,181, -165,219, -153,156, -144,202, -107,221, -111,183,
  ],
  [610,
    -160,162, -139,192, -117,208, -90,225, -71,232, -45,226, -25,223, -2,233, 2,195, 14,171,
    22,193, 32,240, 38,251, 43,198, 50,197, 58,250, 94,259, 113,206, 110,158, 136,117,
    178,67, 201,23, 254,63, 216,-59, 285,32, 308,-39, 280,-128, 252,-191, 235,-208, 225,-198,
    209,-168, 194,-204, 170,-243, 149,-211, 132,-197, 129,-258, 97,-263, 84,-182, 70,-224, 6,-197,
    -3,-152, -34,-133, -70,-106, -94,-21, -120,-55, -143,-77, -171,-30, -153,13, -170,29, -191,-21,
    -221,21, -222,89, -213,120, -218,158, -214,198, -191,196, -178,170, -164,198, -146,211, -141,186,
  ],
  [715,
    -157,162, -140,183, -122,208, -101,215, -82,205, -62,210, -50,198, -41,229, -24,211, -28,180,
    -14,191, -9,221, -9,250, 6,211, 11,190, 18,244, 56,247, 69,218, 92,202, 114,167,
    144,141, 152,129, 204,144, 192,42, 243,99, 271,-9, 236,-93, 220,-137, 207,-158, 192,-141,
    193,-131, 178,-160, 164,-182, 145,-179, 131,-165, 127,-192, 107,-201, 82,-175, 61,-202, 24,-193,
    -1,-170, -21,-163, -47,-161, -65,-133, -79,-115, -110,-136, -140,-130, -144,-55, -159,-51, -169,-66,
    -188,-47, -191,-14, -197,22, -209,57, -208,97, -205,141, -199,153, -184,154, -167,181, -160,175,
  ],
  [799,
    -168,151, -153,164, -140,165, -124,192, -103,191, -97,207, -83,184, -81,211, -69,213, -68,179,
    -61,195, -59,237, -45,224, -41,198, -32,202, -28,236, -4,242, 24,218, 46,231, 85,198,
    108,175, 143,174, 169,165, 152,93, 205,150, 236,53, 208,-21, 207,-68, 186,-99, 169,-87,
    165,-94, 156,-101, 142,-129, 109,-123, 97,-96, 105,-144, 80,-158, 54,-104, 36,-150, 8,-148,
    -2,-130, -23,-125, -41,-144, -67,-144, -75,-112, -98,-105, -115,-128, -142,-106, -150,-56, -169,-61,
    -180,-52, -189,-31, -192,1, -192,47, -206,68, -191,97, -178,121, -168,139, -157,151, -156,160,
  ],
  [854,
    -165,142, -166,164, -150,175, -137,191, -125,179, -119,205, -104,191, -105,215, -97,213, -92,184,
    -86,199, -83,234, -70,216, -64,193, -59,205, -55,239, -24,231, -7,218, 15,240, 55,213,
    93,205, 134,179, 137,160, 149,116, 166,150, 188,94, 172,45, 167,-1, 153,-36, 138,-14,
    136,-9, 124,-53, 109,-78, 87,-54, 85,-34, 74,-97, 51,-91, 26,-65, 11,-99, -12,-88,
    -32,-71, -41,-69, -65,-97, -90,-74, -89,-34, -105,-14, -128,-60, -145,-40, -139,-5, -167,-21,
    -175,-4, -165,15, -172,51, -184,66, -174,95, -182,118, -177,135, -166,129, -163,149, -158,153,
  ],
  [918,
    -157,162, -155,177, -144,176, -139,185, -130,190, -122,202, -116,185, -118,215, -110,214, -105,185,
    -102,210, -89,233, -83,225, -77,199, -75,213, -65,234, -50,229, -24,219, -13,247, 25,228,
    66,219, 89,215, 103,198, 114,167, 127,153, 140,135, 137,112, 134,83, 116,58, 105,70,
    93,49, 98,34, 73,5, 61,22, 52,16, 48,-13, 30,-14, 15,9, -7,-19, -19,-12,
    -33,10, -47,12, -69,-6, -90,11, -76,22, -100,25, -125,14, -135,31, -139,50, -150,47,
    -163,56, -158,77, -169,86, -164,110, -170,121, -162,128, -161,138, -163,149, -156,156, -157,157,
  ],
];

const hem = [
  37, 27, 8, 4, -18, -35, -41, -27, -9, 38, 76, 142, 101, 76, 43, 15, 3, 10, 30, 38,
  117, 35, 22, 54, 71, 8, 3, 39, 65, 56, 44, 46, 69, 114, 103, 57, 69, 81, 161, 61,
  5, 29, 48, -14, 28, 15, 22, 16, 32, 25, 51, 107, 90, 22, 56, 89, 32, 37, 5, 21,
];

function spline(t: number, at: (i: number) => number): number {
  const i = Math.floor(t), u = t - i, v = 1 - u;
  return (v ** 3 * at(i - 1) + (4 + (3 * u - 6) * u ** 2) * at(i)
    + (4 + (3 * v - 6) * v ** 2) * at(i + 1) + u ** 3 * at(i + 2)) / 6;
}

// Use the direction of each ridge as well as its distance from the axis.
// The bent cloth can double back in profile. Keep a small angular margin
// round the long folds all the way down to the inside of the skirt.
const count = hem.length, tau = Math.PI * 2;
const heights = [-23, -18, -8, 13, 24, 37, 47, 75, 108];

function ring(row: number[], j: number): [number, number][] {
  const phase = -.98 - .21 * smooth(4, 8, j);
  const a0 = Math.cos(phase), a1 = Math.sin(phase);
  const cx = 15 - 32 * smooth(4, 8, j), cz = heights[j] ?? 0;
  const ring = Array.from({ length: count }, (_, i): [number, number] => {
    const x = (row[1 + i * 2] ?? 0) - cx, z = (row[2 + i * 2] ?? 0) - cz;
    const a = Math.atan2(a0 * x - a1 * z, a0 * z + a1 * x);
    const expected = i / count * tau;
    return [phase + a + tau * Math.round((expected - a) / tau), Math.hypot(x, z)];
  });
  for (let pass = 0; pass < 35; pass++) {
    for (let i = 0; i < count; i++) {
      const left = ring[i], right = ring[(i + 1) % count];
      if (!left || !right) continue;
      const delta = (left[0] + .076 - (right[0] + (i + 1 < count ? 0 : tau))) * .55;
      if (delta > 0) { left[0] -= delta; right[0] += delta; }
    }
  }
  return ring;
}

const net = stations.map(ring);

// Two diverging ridges above the planted knee, the hollow below the
// belt and the broad flap crossing the far leg. Work in the direction
// of the folds to keep the intervening thigh and shin planes smooth.
function pullLines(p: number, t: number, y: number): number {
  if (p > 25 || t < -.98 || t > 8.5) return 0;
  const ridge = (v: number): number => bell(v) - .46 * bell((v - 1.22) / .7);
  const fold = p + 1.87 * t;
  const draw = smooth(0, 2, p) * smooth(10, 7, p) * smooth(480, 620, y);
  const front = draw * (9.8 * ridge((fold - 14.4) / .91) + 8.7 * ridge((fold - 12.8) / .78)
    + 7.1 * ridge((fold - 10.8) / .81));
  const valley = 16 * spot((p - 18.6) / 1.3, (t - 6.31) / .69);
  const distant = p - .58 * t + .23 * Math.sin(t);
  const flap = smooth(2.45, 4.62, t) * (17 * ridge((distant - 16.11) / .54)
    + 15 * ridge((distant - 17.7) / .47) + 10 * ridge((distant - 18.4) / .46));
  const band = smooth(.11, 1.97, p) * smooth(9.2, 7.2, p) * (7 * ridge((t - .33) / .24) + 8 * ridge((t - .81) / .23));
  return (front - valley + flap + band) * smooth(8.32, 7.32, t);
}

export function skirt(o: Out): void {
  const end = stations.length - 1;
  const sides = o.far ? 72 : count * 4, div = o.far ? 1 : 4;
  const steps = div * (end + 4);
  const rows = Array.from({ length: steps + 1 }, (_, j) => {
    const t = j / div - 2;
    const sample = (v: (k: number) => number): number => spline(t, k => v(clamp(k, 0, end)));
    const span = Array.from({ length: count }, (_, i) => {
      const a = sample(k => net[k]?.[i]?.[0] ?? 0), r = sample(k => net[k]?.[i]?.[1] ?? 0);
      return [a, r] as const;
    });
    return {span, h: sample(k => stations[k]?.[0] ?? 0), cz: sample(k => heights[k] ?? 0)};
  });
  const cut = (a: number, u: number): V3 => {
    const j = Math.round(u * steps), t = j / div - 2, row = rows[j];
    if (!row) throw new Error('Missing skirt section');
    const p = a * count / tau;
    const cx = 15 - 32 * smooth(4, 8, t);
    const theta = spline(p, k => (row.span[(k + count) % count]?.[0] ?? 0) + tau * Math.floor(k / count));
    const radius = spline(p, k => row.span[(k + count) % count]?.[1] ?? 0);
    const drop = spline(p, k => hem[(k + count) % count] ?? 0);
    const w = smooth(-2.4, .46, t) * smooth(end + 2.47, end - .21, t);
    const d = radius * (.35 + .65 * w);
    const x = cx + d * Math.sin(theta), z = row.cz + d * Math.cos(theta);
    const y = row.h + .69 * drop * smooth(4.1, .21, t) + 52 * smooth(5, 8, t) * smooth(239, -25, z);
    const front = smooth(-12, 130, z), rear = smooth(1, -97, z);
    const knee = spot((x + 55) / 51, (y - 463) / 74);
    const side = smooth(132, 257, x);
    const hollow = spot((x - 172) / 54, (y - 554) / 187) * smooth(-129, 17, z);
    const arc = p + .43 * Math.sin(3 * a - 8 * u) + .83 * Math.sin(1.7 * a + t * .44);
    const flying = smooth(.78, 2.56, t) * smooth(8.7, 6.88, t);
    const ridge = (v: number): number => bell(v) - .44 * bell((v - 1.04) / .63);
    const seam = x + .58 * (y - 636) - 27;
    const streak = ridge(seam / 14) + .72 * ridge((seam + 23) / 14) + .47 * ridge((seam + 58) / 17);
    const back = 11 * Math.sin(2.13 * arc + .46 * Math.sin(11 * a)) + 6 * Math.sin(2.89 * p + t * .6);
    const frontRidges = front * (8 * streak + 7 * Math.cos(2.58 * arc + t * .59) * smooth(512, 851, y));
    const aside = side * (7 * Math.cos(2.86 * p - t * .79) - 6 * Math.sin(1.87 * arc));
    const wind = flying * (o.far ? .51 : 1) * (frontRidges + rear * back + aside);
    const short = front * smooth(16, -26, x) * smooth(-143, -82, x);
    const cuff = short * (5.9 * ridge((t - .44) / .2) + 4.7 * ridge((t - .82) / .24));
    const depth = smooth(-1.87, .32, t) * smooth(end + .73, end, t);
    // The main pleat begins against the belt and turns through a chasm
    // between the legs. The sharp ridge is continuous into its turned hem.
    const blade = p + .29 * Math.sin(.88 * t + .7);
    const border = 17 * ridge((blade - 15) / .39) + 14 * ridge((blade - 15.91) / .38)
      - 29 * bell((blade - 13.84) / .69) - 16 * bell((blade - 10.33) / .67);
    const rim = 10 * ridge((p - 22.1 + t * .13) / .56) - 29 * bell((p - 20.84 + .14 * t) / .72)
      - 29 * bell((p - 23.07 + .17 * t) / .51);
    const pull = front * bell((p - 3.8) / 4)
      * (7.5 * ridge((p - 9.1 + .93 * t) / .64) + 9 * ridge((p - 8.7 + 1.47 * t) / .52));
    const stitched = 8 * ridge((t - .47) / .26) * (1.28 + .32 * Math.sin(1.7 * p));
    const trim = smooth(-.11, .8, t) * smooth(7.55, 4.9, t);
    const bellows = 8 * Math.sin(2.86 * p + t * 1.6 + Math.cos(2.76 * t)) * smooth(1.64, .24, t);
    const extra = (border + rim + bellows + pull) * trim + stitched;
    const drape = pullLines(p, t, y);
    const carved = depth * (wind + cuff + front * knee * 20 - hollow * 39
      + (o.far ? .23 : .8) * extra + (o.far ? .46 : 1) * drape);
    const flare = (o.far ? 39 : 23.52) * spot((y - 450) / 184, (x - 113) / 116) * rear * smooth(-150, -275, z);
    const inner = smooth(-1.05, -2, t), roof = smooth(end + 1.02, end + 2, t);
    // The wind drives the cloth away from the right calf, swinging
    // across the back before turning sharply round the rear leg.
    const swing = 41 * bell((y - 459) / 136) - 86 * bell((y - 691) / 142);
    const xFold = x + carved * Math.sin(theta);
    const zFold = z + carved * Math.cos(theta) - flare;
    const stream = smooth(-44, -226, zFold) * swing * smooth(299, 68, xFold);
    const tuck = smooth(-73, 274, xFold) * Math.max(0, -zFold - 61) * .39;
    const spread = (o.far ? 13.85 : -.94) * smooth(239, 307, xFold);
    const lift = 27 * spot((p - 35) / 1.46, (t - .1) / 2.04);
    const twist = 23 * smooth(146, 302, xFold) * smooth(34, -91, zFold);
    // The side panel lies behind the scalloped fold gathered at the cane.
    const inset = 39 * spot((p - 50) / 2.57, (y - 412) / 93) * smooth(-1.94, -.21, t);
    // The broad strip in front of the far thigh laps over the open
    // edge. Its two long crests meet the roll above the inner knee.
    const fall = spot((xFold - 127) / 54, (y - 381) / 83) * smooth(57, 192, zFold);
    const reach = spot((xFold - 63) / 25, (y - 438) / 58) * smooth(111, 193, zFold);
    return [xFold + stream + spread - tuck + inset - 22 * fall,
      mix(y + (t < 1 ? 7 : 58) * (1 - w) - 16 * short * smooth(2.2, .3, t) + lift,
        t < 1 ? 452 : 1040, inner + roof),
      zFold + twist + 31 * fall + 6 * reach];
  };
  o.part('shift', () => { shell(o, sides, steps, cut); });
}
