/** A hand-drawn reading of Agnes Northrop's three lights for Linden Hall.
 * One landscape spans nine arched panes. The foreground planting changes
 * from foxgloves on the left to hydrangeas and hollyhocks on the right.
 * The path coordinates describe the drawing alone. No image is loaded. */
import { TAU, sequence } from './loggia-parts.js';

type Ink = string | CanvasGradient;
type Palette = readonly string[];
const lead = '#26271e';
const needles = ['#077072', '#094655', '#087d74', '#234958', '#105d46', '#134337', '#149587', '#0877a0'];
const olive = ['#355127', '#3d8135', '#86ab32', '#8c9723', '#859e46', '#86b374', '#4b6f32'];
const roses = ['#eb786e', '#cd344b', '#efa7a2', '#ff7872', '#d7315a', '#fbe5b0'];

export function garden(c: CanvasRenderingContext2D): void {
  const rnd = sequence(1912);
  const pick = (palette: Palette): string => palette[Math.floor(rnd() * palette.length)] ?? lead;
  function gradient(x: number, y: number, w: number, h: number, colours: Palette): CanvasGradient {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    colours.forEach((colour, i) => { g.addColorStop(i / (colours.length - 1), colour); });
    return g;
  }
  function path(d: string, ink: Ink | null, width = 2, line = lead): void {
    const p = new Path2D(d);
    if (ink !== null) {
      c.fillStyle = ink;
      c.fill(p);
    }
    if (width > 0) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function bar(x: number, y: number, w: number, h: number, ink: Ink, edge = 0): void {
    c.fillStyle = ink;
    c.fillRect(x, y, w, h);
    if (edge) {
      c.strokeStyle = lead;
      c.lineWidth = edge;
      c.strokeRect(x, y, w, h);
    }
  }
  function ellipse(x: number, y: number, rx: number, ry: number, ink: Ink, rotation = 0, width = 1.3): void {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rotation, 0, TAU);
    c.fillStyle = ink;
    c.fill();
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = lead;
      c.stroke();
    }
  }
  function branch(x: number, y: number, x1: number, y1: number, width: number, ink: string, bend = 0): void {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + x1) / 2 + bend, (y + y1) / 2 - bend, x1, y1);
    c.strokeStyle = lead;
    c.lineWidth = width + 2;
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  }
  function leaf(x: number, y: number, r: number, a: number, palette: Palette): void {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(r / 24, r / 24);
    path('M0 0 Q-9 -9 7 -21 L12 -23 L18 -30 Q24 -22 19 -8 Q14 1 0 0Z', pick(palette));
    path('M0 0 Q12 -11 16 -24 M7 -7 L4 -16 M11 -12 L19 -17', null, 1.2);
    c.restore();
  }
  function flower(x: number, y: number, r: number, palette: Palette): void {
    const t = rnd() * TAU;
    const col = pick(palette);
    for (let j = 0; j < 5; j++) {
      const a = t + j * TAU / 5;
      ellipse(x + r * .52 * Math.cos(a), y + r * .52 * Math.sin(a), .56 * r, .49 * r,
        rnd() < .58 ? col : pick(palette), a, .89);
    }
    ellipse(x, y, r * .31, r * .24, rnd() > .5 ? '#903e4b' : '#e4b845', t);
  }

  // Thin bands of cloud, then distant hills and a break in the cypresses.
  bar(0, 0, 1668, 878, gradient(0, 46, 0, 408, ['#326079', '#7ac6d5', '#fffdf1', '#dae9e7', '#7fbccb']));
  for (let j = 0; j < 17; j++) {
    const x = rnd() * 1700, y = 95 + rnd() * 191, w = 170 + rnd() * 380;
    ellipse(x, y, w, 2 + rnd() * 10, rnd() < .6 ? '#f9f6d2ad' : '#94c4e399', -.018, .95);
  }
  path('M-5 299 Q168 226 380 278 T742 331 L828 303 L884 309 Q1084 235 1190 270 L1337 290 Q1534 241 1675 247 L1675 395 L-5 395Z',
    gradient(0, 253, 0, 115, ['#4075a1', '#647fba', '#9c8f97', '#dac085']));
  bar(0, 366, 1668, 255, gradient(0, 366, 0, 225, ['#c9d6af', '#e3eaa8', '#9bc2cd', '#d8e075', '#b2ae36']), 1);
  for (let i = 0; i < 28; i++) {
    const x = 60 + rnd() * 1180;
    if (x > 816 && x < 859) continue;
    const y = 325 + 28 * rnd(), h = 30 + 135 * rnd(), w = 6 + rnd() * 12;
    ellipse(x, y - h * .28, w, h * .39, pick(['#4c8e8b', '#486387', '#6a8da3', '#34685e']), -.027, 1.3);
    path(['M', x - w, y - .4 * h, 'L', x, y - h, 'L', x + w, y - .4 * h].join(' '), '#598c85', 1.4);
  }
  const tree = (x: number, foot: number, height: number, w: number): void => {
    c.save();
    c.translate(x, foot);
    c.scale(w / 14, height / 140);
    path('M-12 0 C-18 -49 -9 -125 -1 -139 Q14 -96 13 -53 L10 4Z',
      gradient(-12, 0, 24, 0, ['#113d47', '#2e6e61', '#447f99', '#616b74']));
    path('M-4 -116L-3 -64L5 -81 M-8 -79L-4 -40L-9 -55 M4 -47L1 -11', null, 1);
    c.restore();
  };
  for (const x of [50, 84, 115, 148, 205, 224, 247, 263, 284, 300, 313, 349, 376, 423,
    657, 682, 699, 736, 756, 785, 799, 814, 858, 874, 899, 911, 926, 974, 1166, 1182]) {
    const t = (Math.sin(33 * x) + 1) / 2;
    tree(x, 343, 54 + 91 * t, 8 + 6 * t);
  }
  path('M0 276 Q150 323 281 329 C426 326 513 290 723 350 L825 386 L815 476 Q595 445 410 420 L0 499Z',
    gradient(0, 293, 0, 150, ['#16586c', '#79619d', '#abb95e', '#e0d856']));
  path('M850 396 Q891 335 1046 315 Q1160 322 1332 347 L1290 419 L923 462Z',
    gradient(0, 322, 0, 142, ['#29576d', '#725c96', '#799849', '#8ab836']));
  for (let i = 0; i < 920; i++) {
    const x = 15 + rnd() * 1220, y = 324 + rnd() * 97;
    if (x > 795 && x < 860) continue;
    ellipse(x, y, 1 + 3 * rnd(), 1 + 3 * rnd(), pick(['#7f6199', '#c8d998', '#fadc86', '#94ad5f']), .2, .4);
  }
  path('M748 415Q821 391 894 408L957 460H711Z',
    gradient(795, 403, 0, 63, ['#b67b58', '#dfbb6c', '#b4b16d']));

  // A low parapet, shallow flight and basin on the long light's axis.
  bar(0, 555, 1668, 268, gradient(0, 555, 0, 249, ['#ddd9a6', '#aac6af', '#5f958d', '#788f73']));
  for (const y of [555, 564, 577, 601, 672, 723, 761, 794]) bar(0, y, 1668, 2, '#3c4231');
  path('M759 796L775 524H887L913 796Z', '#9dab8d');
  for (const [y, w, h] of [[522, 55, 10], [533, 57, 10], [545, 59, 14], [562, 60, 24], [593, 61, 33], [631, 65, 46],
    [681, 66, 35], [722, 69, 29], [756, 78, 30]] as const) {
    bar(834 - w, y, 2 * w, h, gradient(833, y, 0, h, ['#60736c', '#c8bc9b', '#fbe9be']), 1.7);
  }
  for (const side of [-1, 1]) {
    const x = side < 0 ? 544 : 887;
    for (let i = 0; i < 95; i++) {
      const a = x + rnd() * 225, h = 430 + rnd() * 156;
      leaf(a, h, 9 + 24 * rnd(), -1.7 * rnd(), olive);
      if (i % 2) flower(a, h - 21, rnd() * 9 + 4, side > 0 ? ['#42828c', '#74bed1', '#5d91ca', '#f6c766'] : roses);
    }
    const d = 834 + side * 110;
    bar(d - 49, 593, 98, 11, '#dbc8a2', 2);
    bar(d - 42, 604, 84, 8, '#99b6a2', 2);
  }
  const limestone = gradient(810, 455, 45, 2, ['#64665d', '#dbcfad', '#ffedcd', '#849097']);
  path('M813 520L815 489L827 478V457L843 457V478L854 489L855 520Z M816 447L830 430V390L817 386H852L841 391V430L852 447Z', limestone);
  path('M787 448Q834 499 881 448Z M815 380Q834 413 853 380Z', '#e2dec0');
  ellipse(834, 448, 48, 4, limestone);
  ellipse(834, 381, 21, 4, limestone);
  for (const [y, w] of [[518, 60], [492, 24], [442, 15], [421, 10], [414, 11], [372, 9]] as const)
    bar(834 - w, y, 2 * w, 5, limestone, 1.5);
  path('M828 373L833 362L830 351L831 347L826 343L825 338L832 334L835 331L828 329L824 326L826 322L831 321L835 325L845 328Q850 331 843 337L839 335L837 348L839 356L837 365L840 372Z', limestone, 1.2);
  path('M829 343L835 339L835 329 M834 351L836 363L831 372 M826 326L832 327', null, 1);
  path('M827 340Q805 387 809 445 M843 344Q863 390 860 444 M790 447V517 M880 448V517 M810 455V516 M859 456V516',
    null, 2, '#f6faff');

  // Near trunks frame each opening. Pine boughs fork into fans of needles.
  function pine(x: number, bottom: number, w: number, bias: number): void {
    const bark = gradient(x - w * .5, 0, w, 0, ['#342b28', '#825229', '#b77d3e', '#704123', '#382e20']);
    const tip = x + bias;
    path(['M', x - w * .7, bottom, 'Q', x - w * .35, bottom - 70, tip - w * .21, 25,
      'L', tip + w * .19, 25, 'Q', x + w * .4, bottom - 28, x + w * .67, bottom, 'Z'].join(' '), bark);
    for (let i = 0; i < 7; i++) {
      const a = (rnd() - .5) * w;
      branch(x + a, bottom - rnd() * 72, tip + .38 * a, 35 + rnd() * bottom * .38, .4 + rnd() * 1.8, '#9a672b', 3);
    }
    for (let j = 0; j < 11; j++) {
      const side = j % 2 ? 1 : -1, a = x + (bias * (1 - j / 14));
      const y = 72 + j * (w > 32 ? 43 : 26);
      const dx = side * (49 + rnd() * 146), dy = -33 - rnd() * 71;
      if (y > 240 && (a > 1200 || a < 130 || (a + dx > 754 && a + dx < 907))) continue;
      branch(a, y, a + dx, y + dy, Math.max(3, w * .145), '#845424', -15);
      for (let k = 0; k < 4; k++) {
        const f = .39 + .19 * k;
        const u = a + dx * f, v = y + dy * f;
        const s = u + side * (rnd() - .35) * 86, t = v - 20 - 24 * rnd();
        branch(u, v, s, t, 2, '#a17934', -5);
        const fan = rnd() * .7 - .35;
        for (let q = 0; q < 7; q++) {
          const angle = fan + q * .37 - 1.11, r = 12 + rnd() * 11;
          ellipse(s + Math.sin(angle) * r * .65, t - Math.cos(angle) * r * .71, 5, .67 * r, pick(needles), angle, .84);
        }
      }
    }
  }
  for (const [x, y, w, tilt] of [[42, 411, 12, 3], [87, 425, 17, 5], [225, 436, 19, -4], [461, 511, 23, 1],
    [1206, 441, 16, 4], [1247, 499, 12, 8], [1328, 405, 15, 1], [1419, 498, 13, -3], [1440, 474, 19, 9],
    [1554, 410, 11, -8], [1614, 401, 13, -8], [629, 782, 63, -15], [1011, 791, 68, 3]] as const) pine(x, y, w, tilt);
  path('M557 687L631 754L735 799L740 842H557Z M926 815L1002 758L1177 545V830Z', '#95703a');
  const foliage = sequence(712);
  for (let i = 0; i < 15; i++) {
    const x = i % 2 ? 620 : 1009, y = 55 + 11 * i;
    const tip = x + (i % 2 ? 1 : -1) * (150 + 131 * foliage());
    const h = y - 19 - 45 * foliage();
    branch(x, y, tip, h, 3 + 3 * foliage(), '#71432b', (i % 3 - 1) * 28);
    for (let k = 0; k < 12; k++) {
      const dx = tip + 35 * (foliage() - .5), dy = h - 39 * foliage();
      ellipse(dx, dy, 7 + 10 * foliage(), 4 + 12 * foliage(), needles[(i + k) % needles.length] ?? lead, -.85, .91);
      branch(dx, dy, tip, h + 2, .65, '#40776c');
    }
  }
  for (const x of [37, 78, 101, 134, 191, 216, 243, 342, 409, 1165, 1208, 1269, 1316, 1368, 1459, 1535, 1617]) {
    const tall = x > 1000;
    const height = 120 + 183 * rnd();
    const lean = 31 * (rnd() - .5);
    branch(x, 552, x + lean, 552 - height, 4, '#697438');
    for (let j = 0; j < 17; j++) {
      const t = j / 17;
      const dx = x + lean * t, y = 550 - t * height;
      if (t < .56 || tall) leaf(dx, y, (1 - .75 * t) * (25 + rnd() * 23), j % 2 ? -.06 : -1.11, olive);
      if (t < (tall ? .45 : .6)) continue;
      const r = (tall ? 17 : 11) * (1.63 - 1.3 * t);
      if (tall) flower(dx + (j % 2 ? -1 : 1) * r, y, r, roses);
      else ellipse(dx + 6 * Math.sin(j), y, 5, r, pick(['#e4c8b2', '#f6c5d0', '#c7839a', '#a67a86']), j % 2 ? -.5 : .6);
    }
  }
  for (let i = 0; i < 29; i++) {
    const x = 250 + rnd() * 284;
    leaf(x, 551, 20 + rnd() * 23, -2 * rnd(), olive);
    flower(x, 478 + rnd() * 56, 9 + rnd() * 12, roses);
  }
  for (let i = 0; i < 84; i++) {
    const x = i % 2 ? 32 + rnd() * 478 : 1135 + rnd() * 484;
    const y = 537 + rnd() * 29;
    leaf(x, y, 10 + 12 * rnd(), i % 3 ? -1 : -.4, olive);
    if (i % 5 === 0) {
      branch(x, 554, x + 13, 580, 1.5, '#6d8441', 5);
      leaf(x + 3, 565, 8, 2.15, olive);
      leaf(x + 9, 571, 11, -2.57, olive);
    }
  }

  // Restrained flashes in individual pieces of glass and horizontal saddle bars.
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = .42;
  for (let i = 0; i < 10580; i++) {
    const x = rnd() * 1668, y = rnd() * 835;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 2 + rnd() * 13, y - rnd() * 9);
    c.lineTo(x + 9 + rnd() * 21, y + rnd() * 10);
    c.lineTo(x + 3 + rnd() * 9, y + 3 + rnd() * 10);
    c.fillStyle = pick(['#163953a9', '#e9d594bf', '#efebedb8', '#5647309d', '#222430af']);
    c.fill();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  for (const y of [95, 207, 319, 432, 543, 635, 726]) bar(0, y, 1668, 3, '#282622e3');
}
