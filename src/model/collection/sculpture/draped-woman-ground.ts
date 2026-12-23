/** Plinth and lower chiton. One sandal rests flat. The underside of the other
 * cuts back from the ball of the foot into the dark opening under the heel. */
import { bell, curve, loft, shell, spot, spow, TAU } from './carve.js';
import type { Out } from './out.js';
import { hash, mix, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { across, rough, skin } from './draped-woman-cloth.js';

// The slab is worked to the outline of the feet and skirt. Its low forward
// bulge under the left shoe makes a conspicuous change in the line of the rim.
const outline = [
  [-40,182], [21,213], [59,240], [105,242], [167,213], [209,156], [238,50],
  [228,-55], [179,-146], [71,-194], [-67,-229], [-190,-211], [-249,-185],
  [-269,-112], [-273,3], [-244,84], [-156,133],
];

function slab(o: Out): void {
  const n = outline.length * (o.far ? 1 : 10), m = o.far ? 3 : 12;
  const course = [[0,-9], [4,-4], [21,0], [39,1], [47,-2], [50,-9], [50,-23]];
  o.part('plinth', () => o.as('bed', () => {
    skin(o, n, m, (i, j) => {
      const a = i * outline.length / n, h = j * (course.length - 1) / m;
      const x = across(outline, a, 0), y = curve(course, h, 0), z = across(outline, a, 1);
      const chip = 2.79 * rough(x, y, z) + 2.49 * noise(x / 26, y / 6, z / 22);
      const s = 1 + (curve(course, h, 1) + chip + 4 * noise(x / 42, z / 49)) / 231;
      const v = smooth(0, 9, y) * (chip * .61 + 2.27 * noise(x / 40, z / 38));
      return [x * s, y + v, z * s, .91 + .034 * chip + .064 * smooth(3, 14, y)];
    }, [[-10, 0, 3], [-13, 50, 0]]);
  }));
  // Thin light-coloured links visible in the narrow slit under the pleats.
  for (const [x,z] of [[-132,81], [-88,107], [-44,128], [16,154], [159,103]] as const) {
    o.part('link', () => o.as('plaster', () => {
      loft(o, [[x,41,z,3.2,3.6],[x - 1.4,129,z - 5,2.6,3.4]], [4,8]);
    }));
  }
}

function skirt(o: Out): void {
  // The front grooves grow noticeably deeper and are deliberately spaced by
  // hand. Along the return the chisel has only marked out the smaller flutes.
  const lanes = [
    [-5,4], [3,15], [24,31], [42,18], [55,12], [66,24], [77,19], [101,12], [121,9],
    [137,9], [162,13], [175,9], [189,11], [202,6], [224,8], [234,15], [247,8],
    [268,6], [279,9], [294,14], [311,23], [323,27], [332,14], [342,38],
  ];
  const n = o.far ? 54 : 252, m = o.far ? 5 : 32;
  o.part('chiton', () => {
    skin(o, n, m, (i,j) => {
      const a = TAU * i / n, s = Math.sin(a), c = Math.cos(a), t = j / m;
      const elbow = smooth(.72, .03, t);
      const u = 360 * i / n + 2 * Math.sin(a * 6 + t * 3)
        + 2.3 * noise(s * 5, c * 6, t * 2) + 3.51 * t * c - 9 * elbow * bell((s - .12) / .47) * Math.max(0, c);
      let fold = 0;
      for (const [k,d] of lanes) {
        if (d === undefined || k === undefined) continue;
        const phase = u - k;
        const h = phase - 360 * Math.round(phase / 360);
        if (Math.abs(h) > 14) continue;
        const w = 2.63 + 2.18 * hash(k,7) + .32 * Math.sin(4 * t + k);
        const join = smooth(.91,.12,t) * bell((k - 332) / 31);
        const fork = h - 1.23 * w - 2.97 * join;
        fold += d * (.41 * bell((h + w * 1.29) / (w * 1.24)) - 1.09 * bell(h / w))
          - 9.8 * join * bell(fork / (w * .51));
      }
      const up = t + (o.far ? 0 : .07 * Math.sin(-2 * Math.PI * t));
      const drape = smooth(0, .8, c) * bell((s - .26 - t * .05) / .19);
      const rim = smooth(.21, 0, t);
      const lift = 8 * Math.sin(a * 3 - .34) + drape * 33 + 7 * s - 31 * smooth(.01,-.53,c);
      const y = mix(79 + lift, 559, up) + 4 * noise(u / 7, t * 3) * rim;
      const radius = (1 - .5 * smooth(464,556,y)) * fold + 3.8 * noise(c * 10, s * 8, t * 2) + 2.8 * Math.cos(36 * a + t * 4)
        - 3.6 * rim * rim + 3.2 * Math.sin(19 * a + 1.31 * Math.cos(a * 8) + 2 * t)
        + 1.15 * Math.sin(56 * a + 1.23 * Math.sin(9 * a) - t * 6.2);
      const taper = smooth(195,504,y);
      const x = 25 + 7 * t + (216 + radius - 36 * t - 8 * taper) * spow(s, .89);
      const z = -8 + 39 * t + (194 + radius - 15 * t - 40 * taper) * spow(c, .88) + drape * (12 * rim + 2) + 13 * smooth(-.22,-.77,c) - 8 * smooth(.3,.8,s) * rim;
      const f = rough(x, y, z);
      return [x + s * f, y + f * rim * 2, z + c * f, .996 - (o.far ? .57 : .31) * smooth(-2,-27,radius) - .086 * rim];
    }, [[-4,90,-3],[7,547,16]]);
  });
  // The narrow train clings to the ankle, then veers sharply up toward the
  // kneecap. Four short ridges pinch together over the instep.
  o.part('train', () => {
    shell(o, o.far ? 17 : 92, o.far ? 6 : 38, (a,t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const toe = smooth(.23, .83, c - .11 * s);
      const y = mix(50 + 78 * toe + 4 * s, 476, t);
      const up = (y - 62) / 420;
      const below = smooth(363, 99, y);
      const x = -139 - 62 * below + (66 - 7 * below) * spow(s, .76);
      const z = -135 + 199 * up + (70 + 16 * up) * spow(c, .79);
      const arch = y - 72 * Math.pow(s + .57 + .11 * t, 2);
      let r = 4 * noise(s * 4, c * 4, t * 2) + 5.9 * Math.cos(11 * a + 1.8 * up);
      for (const k of [175,196,218,244,275]) {
        const gap = (arch - k) / 10;
        r += 9.9 * smooth(-.34,.52,c) * smooth(.59,-.31,s) * (bell(gap) - .88 * bell(gap - 1.2));
      }
      r += 7.5 * spot((s + .74) / .2, (y - 246) / 77) + 1.64 * rough(x,y,z);
      const taper = smooth(173,62,y);
      const out = smooth(.6,-.39,s) * smooth(-.15,.71,c);
      return [x + s * r - out * (10 + 20 * smooth(126,269,y)) * smooth(492,320,y), y + 3.1 * Math.sin(a * 7) * (1 - t),
        z + c * r + 8 * taper + (65 - 45 * taper) * out * smooth(411,303,y)];
    });
  });
}

function feet(o: Out, left: boolean): void {
  const sine = left ? .052 : -.48, cosine = Math.sqrt(1 - sine * sine);
  const frame = (u: number, v: number, h: number): V3 => [
    (left ? 84 : -186) + u * cosine + v * sine,
    (left ? 48 : 85 - .395 * v) + h,
    (left ? 127 : -36) + v * cosine - u * sine,
  ];
  // A section runs around both the high sandal and exposed toes. Retreat
  // into the clefts in the front of the stone as the section passes the
  // heads of the toes. On the lifted foot the outermost digit has broken off.
  const profile = [
    [-4,49,91],[1,53,98],[24,55,104],[36,56,105],[40,54,105],
    [42,53,100],[44,52,98],[51,52,101],[57,52,102],[62,52,100],
    [67,51,93],[72,50,77],[78,48,58],[91,45,36],[112,35,3],[119,23,-18],
  ];
  const n = o.far ? 16 : 112, m = o.far ? 8 : 32;
  const rows = Array.from({ length: m + 1 }, (_, j) => {
    const t = j * (profile.length - 1) / m;
    return [curve(profile,t,0),curve(profile,t,1),curve(profile,t,2)] as const;
  });
  o.part(left ? 'flat' : 'raised', () => {
    skin(o, n, m, (i, j) => {
      const b = TAU * i / n, a = b - .6 * Math.sin(b);
      const s = Math.sin(a), c = Math.cos(a);
      const [h,w,front] = rows[j] ?? [0,0,0];
      const high = smooth(40, 49, h), forward = smooth(-.13,.65,c);
      const u = w * s * (1 - .37 * smooth(.14, -.93, c));
      const p = (left ? u : -u) + .067 * (h - 48);
      const step = smooth(41, 55, h) * smooth(87,60,h);
      const bend = smooth(66,95,h), outer = smooth(-36,47,p);
      const split = bell((p + 20) / 3.6) + .9 * bell((p - 2) / 3.1)
        + .79 * bell((p - 22) / 3.4) + .59 * bell((p - 39) / 2.7);
      const arch = 1.4 * bell((p + 30) / 12) + bell((p + 9) / 8)
        + bell((p - 12) / 7) + .7 * bell((p - 30) / 6);
      const roll = left ? 0 : smooth(24,43,p) * high * (1 - bend) * 23;
      const clipped = 3.4 * bell((h - 43) / 2.4);
      const cut = step * (16 * split - 2.7 * arch);
      const wear = outer * 9.2 + high * ((left ? 7 : 14) * outer + 4 * bell((p + 38) / 14));
      const rear = -93 + 23 * bend;
      const mid = .5 * (front + rear);
      const v = c > 0 ? mid + (front - mid) * Math.pow(c,.41)
        - forward * (1 - bend) * (wear + roll + cut + clipped)
        : mid + (mid - rear) * spow(c,.8);
      const f = rough(u,v,h) * (1 + roll * .053);
      const ball = 7 * bend * smooth(-.9, .5, c) + 22 * high * smooth(.23,-.81,c);
      return [...frame(u + s * f, v + c * f, h + ball + .78 * f),
        1 + .035 * f - forward * (.32 * step * split + .06 * clipped)];
    });
  });
}

export function ground(o: Out): void {
  slab(o);
  skirt(o);
  feet(o, false);
  feet(o, true);
}
