/** The moulded and fractured Favrile tiles, the glass mosaic and the
 * lanterns' leaded decoration. All paths are drawn in the maker's local
 * repeat, independent of the lighting and view. */
import { TAU, sequence } from './loggia-parts.js';

type Brush = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const cream = '#e5ddc5', milk = '#f6f1dd', yellow = '#edc652', blue = '#2251a0', navy = '#152d62';

function box(c: Brush, x: number, y: number, w: number, h: number, colour: Paint, rim = 0): void {
  c.fillStyle = colour;
  c.fillRect(x, y, w, h);
  if (rim) {
    c.strokeStyle = '#67614b';
    c.lineWidth = rim;
    c.strokeRect(x, y, w, h);
  }
}

function disc(c: Brush, x: number, y: number, r: number, colour: Paint): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = colour;
  c.fill();
}

function quatrefoil(c: Brush, x: number, y: number, r: number, rusty: boolean): void {
  c.save();
  c.translate(x, y);
  c.scale(r / 48, r / 48);
  box(c, -49, -49, 98, 98, '#c6c1aa');
  box(c, -18, -18, 36, 36, rusty ? '#bd4020' : '#2d8cb8', 1);
  for (let i = 0; i < 4; i++) {
    box(c, -18, -35, 36, 16, i % 2 ? navy : blue, .9);
    box(c, -18, -49, 36, 14, milk, .9);
    box(c, 20, -36, 16, 16, '#88aebb', .9);
    box(c, 36, -49, 13, 13, i % 2 ? navy : blue);
    c.save();
    c.translate(34, -34);
    c.rotate(Math.PI / 4);
    box(c, -10, -10, 20, 20, '#dfdfd4', .9);
    c.restore();
    c.rotate(TAU / 4);
  }
  c.restore();
}

function tesserae(c: Brush): void {
  const rnd = sequence(31);
  c.save();
  c.translate(10, 318);
  box(c, -10, -4, 727, 805, '#d4c6b2');
  const trim = (x: number, y: number, w: number, h: number): void => {
    box(c, x - 3, y - 3, w + 6, h + 6, '#827362');
    box(c, x, y, w, h, cream);
    box(c, x + 8, y + 8, w - 12, h - 12, '#b29c7b');
  };
  trim(130, 44, 536, 272);
  trim(130, 289, 170, 463);
  box(c, 138, 260, 158, 50, '#b29c7b');
  // Horizontal yellow arm and its long vertical return.
  for (let j = 0; j < 22; j++) for (let i = 0; i < (j > 7 ? 5 : 16); i++) {
    const x = 140 + i * 32, y = 54 + j * 31;
    const border = !i || i === 15 || j === 0 || j === 21 || (i === 4 && j >= 7) || (i > 4 && j === 7);
    c.globalAlpha = .74 + rnd() * .26;
    box(c, x + .9, y + .8, 30.4, 29.7, border ? milk : rnd() < .5 ? yellow : '#ffdc70');
  }
  c.globalAlpha = 1;
  box(c, 191, 85, 420, 154, blue);
  for (let i = 0; i < 3; i++) quatrefoil(c, 278 + i * 123, 162, 60, i === 1);
  for (const y of [284, 486]) box(c, 213, y, 14, 29, '#ba442a', 1);
  for (const y of [362, 453, 567, 626]) {
    c.fillStyle = '#246fa0';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const t = (i + .5) * TAU / 8;
      c.lineTo(220 + 25 * Math.cos(t), y + 25 * Math.sin(t));
    }
    c.closePath();
    c.fill();
    box(c, 212, y - 11, 16, 22, cream, 1);
  }
  box(c, 198, 389, 44, 37, '#3998bf', 1);
  // Central vertical string of five alternating red and blue centres.
  box(c, -8, 0, 122, 793, cream);
  for (let j = 0; j < 40; j++) for (let i = 0; i < 3; i++) {
    box(c, i * 30, 3 + j * 19.5, 29.5, 18.6, rnd() < .57 ? '#f2d372' : '#fcf0db', .7);
  }
  box(c, -5, 65, 80, 660, '#264b9d');
  for (let i = 0; i < 5; i++) quatrefoil(c, 0, 143 + i * 126, 62, i % 2 === 1);
  // Repeated points in the carved stone around each panel.
  const points = (x: number, y: number, t: number, n: number, scale: number): void => {
    c.save();
    c.translate(x, y);
    c.rotate(t);
    c.scale(scale, scale);
    for (let j = 0; j < n; j++) {
      const dx = j * 34;
      box(c, dx, -2, 34, 8, '#8e7d63');
      for (let i = 0; i < 4; i++) box(c, dx + 4 * i, -i * 4 - 3, 34 - 8 * i, 7, i === 3 ? '#faebc9' : '#c4b399');
      box(c, dx + 14, -9, 6, 6, '#706855');
    }
    c.restore();
  };
  points(658, 34, Math.PI, 15, 1);
  points(100, 784, -Math.PI / 2, 26, .88);
  points(316, 335, 0, 10, 1);
  points(316, 751, -Math.PI / 2, 11, 1.1);
  points(322, 763, Math.PI, 5, 1);
  c.restore();
}

function tiles(c: Brush): void {
  const rnd = sequence(17);
  box(c, 0, 0, 1004, 229, '#c2b9a8');
  for (const y of [13, 196]) for (let i = 0; i < 88; i++)
    box(c, 7.5 + i * 11.25, y, 8.5, 14, rnd() < .5 ? '#1551a2' : '#2c80bd', .9);
  const blues = ['#448fce', '#4c79ca', '#2a62c1', '#4882d0', '#3477b8', '#42aaaf'];
  for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) {
    const x = 7 + 45 * i, y = 35 + 50 * j;
    const glaze = c.createLinearGradient(x, y + 10, x + 32, y + 51);
    glaze.addColorStop(0, '#203e7c');
    glaze.addColorStop(.4, blues[Math.floor(rnd() * 6)] ?? '#2684b1');
    glaze.addColorStop(1, rnd() > .72 ? '#c5af7c' : '#61b6c5');
    box(c, x, y, 43, 48, glaze, 1);
    c.save();
    c.beginPath();
    c.rect(x + 1, y + 1, 41, 46);
    c.clip();
    c.translate(x + 21.5, y + 24);
    c.scale(.9, 1);
    if ((i + j) % 2 === 0) {
      // A raised quatrefoil alternates with a scalloped wreath.
      for (const pass of [-1, 1]) {
        c.beginPath();
        for (let k = 0; k <= 80; k++) {
          const a = TAU * k / 80;
          const r = 16 + ((i % 4 < 2) ? 1.2 * Math.sin(16 * a) : 3 * Math.cos(4 * a));
          c.lineTo(r * Math.cos(a), r * Math.sin(a) + pass);
        }
        c.strokeStyle = pass < 0 ? '#91d9ed' : '#0b2f63';
        c.lineWidth = 1.85;
        c.stroke();
      }
      disc(c, 0, 0, 12, '#1e54905c');
      const spiral = i % 4 >= 2;
      for (let k = 0; k < 24; k++) {
        c.rotate(TAU / 24);
        if (spiral && k % 6) continue;
        c.beginPath();
        c.arc(0, 12, spiral ? 2.9 : 1.6, 0, 5.1);
        c.lineWidth = 1.4;
        c.strokeStyle = '#0d366baa';
        c.stroke();
        disc(c, .4, 11.6, spiral ? 1.8 : 1.1, '#94d6f7a9');
      }
    } else {
      // Flat shards under the blue and green flashed surface.
      for (let k = 0; k < 114; k++) {
        const u = rnd() * 50 - 25, v = rnd() * 50 - 25;
        c.beginPath();
        c.moveTo(u, v);
        c.lineTo(u + rnd() * 11 - 6, v - rnd() * 9);
        c.lineTo(u + rnd() * 9, v + rnd() * 7 - 2);
        c.fillStyle = rnd() < .5 ? '#98cdc590' : rnd() < .6 ? '#1a2f5c62' : '#deb87574';
        c.fill();
      }
    }
    c.restore();
  }
  box(c, 1030, 0, 270, 232, '#958974');
  for (let i = 0; i < 6; i++) box(c, i < 4 ? 1112 + i * 22 : 1134 + (i - 4) * 22, i < 4 ? 186 : 164,
    18, 18, i % 2 ? '#287eb7' : '#164488', 1);
}

function stems(c: Brush): void {
  const rnd = sequence(9);
  box(c, 1010, 430, 1038, 460, '#dfd6ba');
  for (let i = 0; i < 48; i++) {
    const x = 1024 + 21 * i;
    for (let j = 0; j < 3; j++) {
      let y = 442;
      while (y < 867) {
        const height = 35 + rnd() * 63;
        const hue = rnd();
        box(c, x + 3 + 5 * j, y, 4.6, height - .7, hue < .26 ? '#14382b' : hue < .65 ? '#245943' : '#578466');
        box(c, x + 3 + 5 * j, y + 2, .86, height * .47, '#e2f8ec7e');
        y += height;
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    const y = 885 + j * 28;
    box(c, 1010, y, 1038, 28, '#ac9374');
    const cord = c.createLinearGradient(0, y, 0, y + 28);
    cord.addColorStop(0, '#a99472');
    cord.addColorStop(.32, '#efe0c6');
    cord.addColorStop(.64, '#f4e6ce');
    cord.addColorStop(1, '#b59c78');
    box(c, 1010, y + 1, 1038, 26, cord);
    for (let i = 0; i < 42; i++) {
      c.fillStyle = '#ab9069';
      c.beginPath();
      c.moveTo(1018 + i * 25, y + 2);
      c.lineTo(998 + i * 25, y + 27);
      c.lineTo(1005 + i * 25, y + 27);
      c.fill();
    }
  }
  disc(c, 1160, 1080, 95, '#bca16d');
  for (let i = 0; i < 13; i++) {
    const t = i * TAU / 13;
    disc(c, 1160 + 57 * Math.cos(t), 1080 + 57 * Math.sin(t), 14, '#927855');
    disc(c, 1162 + 57 * Math.cos(t), 1078 + 57 * Math.sin(t), 10, '#ffffff');
  }
  disc(c, 1160, 1080, 34, '#fff5cd');
  for (let i = 0; i < 110; i++) {
    const t = i * 2.4, r = 8.3 * Math.sqrt(i);
    disc(c, 1160 + r * Math.cos(t), 1080 + r * Math.sin(t), rnd() * 6 + 2, rnd() < .5 ? '#fff8dfad' : '#6d3d255a');
  }
}

/** The pods have dark amber flutes below a pale, flaring cap. The green
 * buds split around the first red tips of the petals. */
function pods(c: Brush): void {
  const rnd = sequence(59);
  c.save();
  c.translate(866, 898);
  for (let i = -2; i <= 2; i++) {
    const x = i * 50;
    const colour = c.createLinearGradient(x - 24, 0, x + 24, 0);
    colour.addColorStop(0, '#8b4a26');
    colour.addColorStop(.19, '#f6dda1');
    colour.addColorStop(.48, '#fffbef');
    colour.addColorStop(.92, '#ca976a');
    colour.addColorStop(1, '#804635');
    box(c, x - 25, -88, 50, 185, colour);
    c.beginPath();
    c.moveTo(x - 25, -41);
    c.quadraticCurveTo(x, 4 + rnd() * 12, x + 25, -41);
    c.lineTo(x + 25, -92);
    c.lineTo(x - 25, -92);
    c.fillStyle = '#fff9eb';
    c.fill();
    c.strokeStyle = '#875336';
    c.lineWidth = 5;
    c.stroke();
    c.beginPath();
    c.moveTo(x - 10, -29);
    c.quadraticCurveTo(x, -61, x, -72);
    c.quadraticCurveTo(x + 6, -43, x + 14, -36);
    c.quadraticCurveTo(x - 3, -17, x - 10, -29);
    c.fillStyle = '#9a5529';
    c.fill();
  }
  c.translate(0, 252);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.beginPath();
    c.moveTo(0, 69);
    c.quadraticCurveTo(-13, -3, 82, -63);
    c.lineTo(0, -99);
    c.fillStyle = '#961e34';
    c.fill();
    c.lineWidth = 6;
    c.strokeStyle = '#5a3525';
    c.stroke();
    for (let i = 0; i < 29; i++) {
      const x = rnd() * 90;
      c.beginPath();
      c.moveTo(0, 97);
      c.quadraticCurveTo(x * .46, 40, x + 21, -x * .4);
      c.strokeStyle = rnd() > .5 ? '#34581e33' : '#89794032';
      c.lineWidth = 3 + rnd();
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}

/** Glaze pools in the fold between adjacent petals and catches light
 * on either side. The number of folds matches the rim of each flower. */
function corolla(c: Brush, x: number, y: number, lobes: number): void {
  const rnd = sequence(60 + lobes);
  c.save();
  c.translate(x, y);
  for (let i = 0; i < lobes; i++) {
    c.rotate(TAU / lobes);
    for (let j = 0; j < 53; j++) {
      const a = (j / 53 - .5) * TAU / lobes;
      const r = 110 + rnd() * 39;
      c.beginPath();
      c.moveTo(28 * Math.cos(a), 28 * Math.sin(a));
      c.quadraticCurveTo(84 * Math.cos(a), 83 * Math.sin(a) - 5, r * Math.cos(a), r * Math.sin(a));
      c.strokeStyle = '#663636';
      c.lineWidth = 2 + rnd() * 3;
      c.globalAlpha = .042 + rnd() * .086 + .18 * Math.pow(Math.abs(j / 26.5 - 1), 3);
      c.stroke();
    }
    c.globalAlpha = .32;
    c.beginPath();
    c.arc(0, 0, 136, -2.8 / lobes, 2.8 / lobes);
    c.lineWidth = 4;
    c.strokeStyle = '#f9ead3';
    c.stroke();
  }
  c.restore();
}

function recesses(c: Brush): void {
  // Four descending ranks of little hollowed arches on each bracket.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) {
    const x = 870 + (j - 1.5 + i * .5) * 41.5, y = 523 + i * 61;
    c.beginPath();
    c.moveTo(x - 16, y + 36);
    c.bezierCurveTo(x - 16, y - 16, x + 16, y - 16, x + 16, y + 36);
    c.closePath();
    const shade = c.createLinearGradient(x - 14, y + 4, x + 7, y + 40);
    shade.addColorStop(0, '#7a7471');
    shade.addColorStop(1, '#eae8e6');
    c.fillStyle = shade;
    c.fill();
  }
}

export function mosaic(c: Brush): void {
  box(c, 0, 0, 2048, 1280, '#ffffff');
  tiles(c);
  tesserae(c);
  stems(c);
  pods(c);
  corolla(c, 1449, 170, 4);
  corolla(c, 1690, 1119, 5);
  corolla(c, 1810, 170, 6);
  recesses(c);
}

export function lanternGlass(c: Brush): void {
  const rnd = sequence(93);
  const glow = c.createLinearGradient(0, 0, 0, 768);
  for (const [t, col] of [[0, '#6a341e'], [.1, '#dd7322'], [.28, '#ffac40'], [.51, '#fa6b1e'],
    [.72, '#ea9d51'], [.85, '#c28c5d'], [1, '#915127']] as const) glow.addColorStop(t, col);
  box(c, 0, 0, 512, 768, glow);
  for (let k = 0; k < 3900; k++)
    disc(c, rnd() * 512, rnd() * 768, rnd() * 5, rnd() < .5 ? '#ffffff0f' : '#4f115212');
  const ink = '#291c13';
  for (let j = 0; j < 3; j++) {
    const y = 125 + j * 255, scale = .71 + j * .145;
    c.save();
    c.translate(128, y);
    c.scale(1, scale);
    for (const r of [94, 87, 69]) {
      disc(c, 0, 0, r, ink);
      disc(c, 0, 0, r - 7, '#f1bd7e');
    }
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      box(c, -69, -37, 85, 26, '#f4d397', 8);
      box(c, -86, 0, 18, 5, ink);
      box(c, -80, 25, 17, 5, ink);
    }
    disc(c, 0, 0, 11, ink);
    c.restore();

    c.save();
    c.translate(384, y);
    c.scale(1, scale);
    for (let k = 0; k < 4; k++) {
      c.rotate(TAU / 4);
      box(c, 0, 0, 92, 92, '#efc599', 8);
      c.fillStyle = j === 2 ? '#194584' : '#256195';
      c.strokeStyle = ink;
      c.lineWidth = 8;
      c.beginPath();
      c.roundRect(13, 13, 66, 66, 14);
      c.stroke();
      c.fill();
    }
    c.restore();
  }
}
