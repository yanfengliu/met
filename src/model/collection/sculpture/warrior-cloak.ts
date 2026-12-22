/** The strongly pleated mantle runs across the left shoulder. Following
 * the high and low ridges separately keeps the long crossing folds in
 * front and the irregular turned-under edge below the left hip. */
import { bell, curve, spot, TAU } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre line from hem over shoulder to the back, half width, fall on
// the arm side, depth change across the fold and wrap around the flank.
const path = [
  [-127, 1004, 134, 102, 23,   9, 24], [-127, 1010, 136, 102, 23,  9, 24],
  [-126, 1024, 137, 102, 22,   8, 24], [-126, 1068, 134, 99, 17,  4, 21],
  [-135, 1122, 125, 91,   9,  -6, 20], [-142, 1183, 103, 83,  1, -14, 21],
  [-139, 1238, 82, 76,    4, -29, 27], [-125, 1290, 63, 75, -5, -32, 23],
  [-107, 1353, 46, 79,   -9, -36, 18], [-100, 1415, 17, 70, -15, -44, 19],
  [-96, 1486, -4, 70, -13, -45, 18], [-89, 1554, -18, 71, -13, -51, 20],
  [-84, 1620, -23, 71,   -8, -48, 19], [-79, 1678, -32, 60, -11, -49, 19],
  [-86, 1743, -39, 57,  -15, -41, 24], [-89, 1804, -61, 67, -14, -45, 21],
  [-80, 1854, -95, 71, -17, -36, 23], [-79, 1883, -132, 76, -16, -25, 18],
  [-77, 1899, -175, 77, -18, -16, 11], [-74, 1889, -219, 76, -19, -11, 11],
  [-79, 1853, -257, 71, -22, -2, -7], [-89, 1797, -293, 72, -20, 8, -15],
  [-96, 1741, -312, 76, -15, 19, -22], [-115, 1670, -308, 79, -12, 23, -24],
  [-127, 1589, -302, 82, -8, 23, -24], [-131, 1498, -287, 92, 13, 21, -30],
  [-137, 1456, -279, 96, 32, 24, -34], [-138, 1447, -274, 94, 34, 24, -34],
] as const;

// Each series follows one deep channel. Two of the ridges divide above
// the chest, then draw tightly together on the inner upper thigh.
const tracks = [
  [-.75, -.52, -.19, .33, .68],
  [-.74, -.56, -.18, .23, .74],
  [-.84, -.59, -.25, .033, .57],
  [-.78, -.59, -.28, -.04, .39],
  [-.66, -.49, -.17, -.014, .51],
  [-.72, -.43, -.09, .34, .82],
  [-.69, -.37, -.24, .31, .64],
  [-.61, -.15, -.04, .29, .53],
  [-.62, -.19, .08, .34, .63],
  [-.69, -.21, .13, .37, .68],
  [-.58, -.32, .01, .45, .64],
  [-.77, -.41, -.06, .37, .56],
  [-.64, -.39, .09, .47, .74],
  [-.72, -.42, .16, .35, .64],
  [-.6, -.39, .18, .34, .59],
] as const;

// Five grooves from the turned bottom edge up to the gathers at the
// hip. The roll at right separates into two triangular tips. Each tip
// rolls back into a fold on the same piece of marble.
const lower = [
  [-.7, -.32, .005, .186, .54], [-.69, -.33, .006, .183, .51],
  [-.66, -.37, -.018, .182, .47], [-.57, -.32, -.093, .218, .48],
  [-.47, -.27, .011, .229, .51], [-.44, -.14, .03, .31, .57],
  [-.51, -.239, .015, .214, .55], [-.53, -.239, .039, .17, .401],
  [-.71, -.343, -.098, .124, .442], [-.71, -.406, -.124, .123, .537],
  [-.748, -.474, -.274, .051, .465], [-.731, -.471, -.24, .062, .462],
  [-.702, -.432, -.09, .249, .684], [-.67, -.396, -.165, .326, .732],
] as const;

function cap(o: Out, row: number, n: number, reverse: boolean): void {
  const at = (i: number): V3 => {
    const j = 3 * (row + (i + n) % n);
    return [o.pos[j] ?? 0, o.pos[j + 1] ?? 0, o.pos[j + 2] ?? 0];
  };
  // Sew across the short span between corresponding points of the two
  // faces so even the deepest folds need no long triangles at the hem.
  const q = n / 4;
  // Both ends turn under, with the shorter turn behind the arm. Round the edge from each
  // projecting crest to its own point on the back, preserving the
  // changes in thickness and the short worn returns in the channels.
  const steps = o.far ? 3 : reverse ? 8 : 5;
  const first = o.grid(2 * q + 1, steps + 1, (i, j) => {
    const p = at(i - q), b = at(3 * q - i);
    if (i === 0 || i === 2 * q || j === 0) return p;
    if (j === steps) return b;
    const a = j * Math.PI / steps, t = .5 - .5 * Math.cos(a);
    const x = p[0] + t * (b[0] - p[0]);
    const z = p[2] + t * (b[2] - p[2]);
    const thick = Math.max(0, reverse ? p[2] - b[2] : b[2] - p[2]);
    const edge = 1.25 + .57 * Math.cos(x * .17) + .44 * noise(x / 9.1, z / 8.5);
    const sag = Math.sin(a) * Math.min(reverse ? 13.5 : 8, thick * (reverse ? .46 : .39));
    const wear = 1 - .38 * bell((x + 141) / 14) + .14 * Math.cos(.074 * z - x * .21);
    return [x, p[1] + t * (b[1] - p[1]) - sag * (.73 * wear + .28 * edge), z];
  }, { flip: reverse, shade: (_i, j) => .96 - .14 * Math.sin(j * Math.PI / steps) });
  // Across the sweep's two seams carry on the local tone and the
  // bisector of the normals. The creases between folds stay sharp.
  const span = 2 * q + 1;
  for (let i = 1; i < 2 * q; i++) {
    for (const j of [0, steps]) {
      const a = row + (j === 0 ? i + 3 * q : 3 * q - i) % n;
      const b = first + j * span + i;
      const sum = (k: number): number => (o.nor[3 * a + k] ?? 0) + (o.nor[3 * b + k] ?? 0);
      const length = Math.hypot(sum(0), sum(1), sum(2));
      if (length > 1.3) {
        for (let k = 0; k < 3; k++) o.nor[3 * a + k] = o.nor[3 * b + k] = Math.fround(sum(k) / length);
      }
      o.shade[b] = o.shade[a] ?? 1;
    }
  }
}

function fabric(o: Out): void {
  const n = o.far ? 52 : 128, count = o.far ? 30 : 112;
  const rows = Array.from({ length: count + 1 }, (_, i) => {
    const t = o.far
      ? i <= 16 ? i * .75 : i - 4
      : i <= 60 ? i / 5 : i <= 84 ? 12 + (i - 60) / 4 : 18 + 8 * (i - 84) / 28;
    const at = (j: number): number => curve(path, t, j);
    const delta = (j: number): number => curve(path, t + .25, j) - curve(path, t - .25, j);
    const dy = delta(1), dz = delta(2), k = Math.hypot(dy, dz);
    const line = Array.from({ length: 5 }, (_, j) => {
      const w = smooth(11, 14, t);
      return curve(tracks, t / 2, j) * w + curve(lower, Math.min(t, 13), j) * (1 - w);
    });
    return { x: at(0), y: at(1), z: at(2), w: at(3), fall: at(4), bend: at(5), wrap: at(6),
      ny: -dz / k * smooth(12, 16, t) * smooth(25, 22, t),
      nz: t <= 12 ? 1 : t >= 24 ? -1 : dy / k, line, t };
  });
  const shade = new Float32Array(n * rows.length);
  const start = o.grid(n, rows.length, (i, j) => {
    const r = rows[j] ?? rows[0];
    if (!r) throw new Error('Missing mantle station');
    const a = TAU * i / n, c = Math.cos(a);
    const s = .36 * Math.sin(a) + .64 * 2 * Math.asin(Math.sin(a)) / Math.PI;
    const returns = c < 0;
    const t = r.t;
    const turn = smooth(11.1, 14.7, t) * smooth(17.1, 14.4, t);
    const end = Math.max(smooth(4.8, .18, t), smooth(24, 26, t));
    const p = s + .013 * Math.sin(t * 2 + s * 7) + .028 * Math.sin(11 * s + t * .52);
    let cut = 0;
    for (let f = 0; f < r.line.length; f++) {
      const u = p - (r.line[f] ?? 0);
      const width = .138 + .022 * Math.cos(t * .7 + f * 4.8) - .023 * smooth(13, 11, t);
      const strength = .83 + .28 * Math.sin(t * .52 + f * 2.3);
      cut = Math.max(cut, strength * (.51 * bell(u / width) + .62 * bell(u / (width * .65))));
    }
    const cross = bell((t - 12.3 + 3.4 * s) / .35) * bell((s + .55) / .47);
    const pinch = bell((t - 7.2 - .98 * s) / .58) * bell((s - .51) / .22);
    const thin = 2.6 * Math.sin(35 * s + Math.cos(s * 11 - t * .36) * 2.7);
    const edge = 8.2 * bell((Math.abs(s) - .92) / .053);
    const grain = noise(s * 25, 37 * t);
    const worn = smooth(18, 12, t) * (1 - .56 * end);
    const pit = noise(s * 9, t * 2.7);
    const gouge = worn * (4.6 * pit - 3.6 * smooth(.24, .82, .5 * grain + .5 * pit));
    const carving = (o.far ? .79 : 1) * (1 - .26 * end - .18 * smooth(19, 22, t));
    const fold = 33 - carving * (21 * cut + 12 * cross + 10 * pinch) + .63 * thin + .43 * edge + .23 * gouge;
    const h = (returns ? -24 + .19 * fold : Math.max(3.5, fold)) * Math.sqrt(Math.min(1, Math.abs(c) * 2.1));
    const hem = (4.5 * Math.sin(s * 9) - 6 * Math.cos(21 * s + .26) - 17 * bell((s + .78) / .15) - 3 * bell((s - .44) / .16)) * end;
    const rough = .81 * grain * (1 - .93 * end);
    // Over the shoulder the ridges broaden. The deepest channels close
    // as the stone turns over the crest, especially beside the neck.
    const top = smooth(14.96, 17.57, t) * smooth(21.7, 18.8, t);
    const drop = 25.5 - 16.3 * bell((s + .013) / .37) + 1.7 * s;
    const level = top * smooth(.04, .57, c);
    const lip = smooth(.05, -.72, s) * bell((t - 16.33) / 1.78);
    const gather = 22 * lip * bell((s + .56) / .282) * smooth(.03, .41, c);
    // The innermost lip turns across the chest. The two upper ridges
    // narrow and divide at the crest, without exposed ends at the neck.
    const accent = smooth(.08, .42, c);
    const lipPath = s + .832 + .29 * (t - 12.51);
    const flap = accent * smooth(10.1, 11.23, t) * smooth(13.18, 12.27, t);
    const fan = accent * smooth(12.44, 14.7, t) * smooth(18.34, 16.19, t);
    const spur = s - .03 - .2 * Math.sin(3.2 + .85 * t) - .052 * (t - 15.6);
    const split = bell((spur + .047) / .124) - .71 * bell((spur - .105) / .09);
    const tip = bell(lipPath / .151);
    const under = bell((lipPath - .184) / .111);
    const low = smooth(12.4, 10.48, t) * smooth(.6, 2.53, t) * accent;
    const tongue = s - .24 - .072 * (t - 9.24) ** 2;
    const flapTop = smooth(8.86, 9.51, t) * smooth(11.16, 10.48, t);
    const flapBase = smooth(7.38, 8.03, t) * smooth(9.24, 8.62, t);
    const edgeLine = t - 8.91 + .92 * (s - .38);
    const undercut = bell((edgeLine - .17) / .156) * bell((s - .465) / .22)
      + .94 * bell((t - 7.73 + .49 * (s - .29)) / .126) * bell((s - .43) / .39);
    const outcrop = 12.1 * bell(tongue / .183) * flapTop
      + 19.4 * spot((s - .421) / .227, (edgeLine - .39) / .248)
      + 18.8 * bell((s - .37) / .275) * flapBase
      + 8.3 * spot((s - .534) / .199, (t - 10.67) / .19);
    const vane = bell((s - .102 + .04 * Math.sin(t)) / .102) * bell((t - 6.27) / 1.08);
    const bruise = spot((s + .54) / .521, (t - 6.08 + .22 * s) / .874);
    const apron = low * (outcrop + 13 * vane - 5.2 * undercut + 7 * bruise
      + .82 * grain + 2.7 * pit + .25 * thin);
    const depth = h + rough + level * (.72 * (20 - h)) + apron
      + flap * (15.8 * tip - 3.1 * under) + 7 * fan * split;
    const earth = low * (.29 * undercut + .21 * bruise - .128 * pit);
    shade[j * n + i] = 1 - (returns ? .14 : (.52 - .23 * level) * cut
      + .25 * cross + .16 * pinch - .012 * gouge + .28 * flap * under - .16 * fan * split + earth);
    return [
      r.x + s * r.w + 7 * turn * Math.sin(s * 2.1 + t * .84),
      r.y + r.ny * depth + r.fall * s + hem - top * drop + .54 * gather * smooth(17.84, 16.4, t),
      r.z + r.nz * depth + r.bend * s - r.wrap * s * s + 25 * lip + .77 * gather,
    ];
  }, { wrap: true, shade: (i, j) => shade[j * n + i] ?? 1 });
  cap(o, start, n, true);
  cap(o, start + count * n, n, false);
}

export function cloak(o: Out): void {
  o.as('mantle', () => { o.part('cloak', () => { fabric(o); }); });
}
