/** Hand-drawn sunk relief after The Met 68.154, especially EGDP016821, EGDP020163,
 * EGDP020164 and DP258099. See docs/research/dendur.md. Darker cuts are deeper.
 * The drawings are a vocabulary of shapes, not a transcription of the inscriptions. */
import { CanvasTexture } from 'three';

type Context = CanvasRenderingContext2D;

function pen(c: Context) {
  return (d: string, width = 4, fill = 0): void => {
    const path = new Path2D(d);
    if (fill) {
      c.fillStyle = `rgb(${String(fill)} 0 0)`;
      c.fill(path);
    }
    c.lineWidth = width;
    c.strokeStyle = width >= 4 ? '#180000' : '#670000';
    c.stroke(path);
  };
}

function place(c: Context, x: number, y: number, sx: number, sy: number, paint: () => void): void {
  c.save();
  c.translate(x, y);
  c.scale(sx, sy);
  paint();
  c.restore();
}

const signs = [
  'M3 22 Q22 -3 49 20 Q22 37 3 22Z M18 16 Q18 32 27 28 Q35 23 30 15 M6 23 L1 34 M40 24 Q44 36 51 29',
  'M3 29 H50 M4 17 l6 -7 5 7 6 -7 6 7 6 -7 6 7 6 -7 5 7',
  'M5 9 H47 L36 18 H15Z M26 18 V33 M13 32 H40',
  'M6 17 Q9 2 19 6 Q27 9 27 15 Q28 23 49 26 Q33 36 13 25 L16 13Z M14 26 L10 34 H17 M25 30 L26 34 H33',
  'M5 23 Q9 6 26 6 Q41 6 48 23 H5Z M3 32 H50 M28 8 V22',
  'M9 32 Q1 6 14 8 Q25 9 24 31 H8 M35 32 V4 H46 V32Z',
  'M5 11 H49 M3 31 Q26 9 46 31Z M16 20 V30 M33 20 V30',
  'M24 18 C-4 -4 56 -4 26 18 V36 M6 20 H45 M10 26 H40',
];

function column(c: Context, x: number, y: number, rows: number, seed: number, oval = false): void {
  place(c, x, y, .91, .91, () => {
    const draw = pen(c);
    const h = rows * 37;
    if (oval) {
      draw(`M2 25 C2 -9 54 -9 54 25 V${String(h - 14)} q0 20 -26 20 q-26 0 -26 -20Z M0 ${String(h + 12)} h56`, 4);
    } else draw(`M-3 0 V${String(h)} M59 0 V${String(h)}`, 2);
    for (let i = 0; i < rows; i++) {
      const mark = signs[(seed + 3 * i + Math.floor(i * i / 4)) % signs.length];
      if (mark) place(c, oval ? 9 : 3, i * 37 + (oval ? 9 : 0), oval ? .72 : .92, .83, () => { draw(mark, 3.4); });
    }
  });
}

/** Profile looking to the right. The eyes and shoulders remain frontal. */
function head(c: Context, crown: 'disc' | 'falcon' | 'white' | 'double'): void {
  const draw = pen(c);
  draw('M-43 16 Q-51 -47 6 -54 Q50 -60 52 -9 L60 6 L51 10 L53 18 L49 21 L51 26 Q53 43 22 38 L18 69 L-35 64Z', 5, 205);
  if (crown === 'falcon') {
    draw('M-18 -25 Q56 -48 72 2 Q58 -4 35 10 L12 37 H-21 Q-12 8 -38 2Z', 5, 184);
    draw('M22 -17 L36 -15 L22 -4 L4 -16Z M17 -5 L4 22 M38 -11 Q60 -15 66 1', 3);
  } else {
    draw('M46 -4 Q29 -19 9 -8 Q25 3 46 -4 M33 -9 l-5 7 M9 -15 Q24 -28 45 -11 M52 18 L37 18 M48 23 H40 M50 10 l-5 -3', 3);
    draw('M-9 -6 C-21 -36 -39 -2 -19 15 Q-11 23 -8 -6 M-23 -3 l5 8', 3);
  }
  if (crown === 'white' || crown === 'double') {
    draw('M-44 27 L-61 -39 Q-106 -130 -54 -169 Q-41 -189 -47 -202 C-57 -234 -14 -240 -11 -212 Q-6 -149 31 -108 Q47 -87 46 -34 L-11 -22Z', 5, 216);
    if (crown === 'double') draw('M-54 -21 L-88 -170 L-82 -170 Q-75 -96 -19 -80 L45 -77 L46 -32Z M-82 -170 Q-4 -62 17 -151 Q13 -177 -2 -157', 5, 193);
    draw('M-43 8 L-59 -3 L-44 74 L-32 52 M22 39 L36 79 L47 76 L42 39', 4, 174);
    draw('M45 -27 Q28 -32 49 -55 Q62 -83 56 -97 Q77 -92 61 -70 M-47 -26 L43 -45', 3);
  } else {
    draw('M-4 73 L11 -17 Q27 -43 47 -39 Q28 -76 -38 -52 Q-65 -34 -52 99 L-17 116Z', 5, 174);
    for (let i = 0; i < 6; i++) place(c, i * 6, 0, 1, 1, () => { draw('M-44 -26 Q-53 35 -40 91', 2); });
    draw('M-54 -75 C-83 -179 62 -180 39 -75 Q-10 -45 -54 -75Z', 5, 218);
    if (crown === 'disc') draw('M-16 -64 Q-94 -74 -66 -182 Q-63 -127 -48 -109 M10 -63 Q70 -78 62 -177 Q60 -149 41 -116', 5);
  }
}

/** An offering figure or a deity. Feet on y=0, from the standing and enthroned scenes. */
function figure(c: Context, king: boolean, seated: boolean, second: boolean): void {
  const draw = pen(c);
  if (seated) {
    draw('M-85 0 V-279 L-66 -267 V-179 H69 V0 H36 V-102 H-46 V0Z M-85 -159 H69', 6, 194);
    draw('M-57 -248 Q-60 -174 -10 -180 H79 L120 -21 L113 -10 L106 0 H222 Q234 -14 196 -17 L151 -30 Q144 -107 138 -181 Q139 -214 121 -219 L39 -248Z', 6, 214);
    draw('M135 -22 L156 -10 L183 -10 M83 -222 L88 -181 M-47 -202 H71', 3);
  } else {
    draw('M-39 -278 L-65 -171 Q-77 -145 -89 -53 L-106 -18 L-105 0 H-4 Q11 -9 -3 -14 L-65 -25 L-32 -122 Q-16 -132 2 -188 L21 -268Z', 5, 201);
    draw('M5 -259 L57 -163 Q61 -113 103 -39 L101 -12 L98 0 H209 Q223 -9 208 -14 L149 -26 L115 -168 L74 -282Z', 5, 219);
    draw('M-67 -26 L-95 -13 M149 -26 L119 -15 M100 -136 L82 -158 M129 -48 L109 -74', 3);
  }
  const y = seated ? -378 : -476;
  place(c, 0, y, 1, 1, () => {
    // Pleated kilt, belt and torso.
    draw('M-49 69 Q1 48 57 72 Q79 91 47 134 L46 174 L-35 171 L-53 112 Q-69 80 -49 69Z', 5, 218);
    draw('M-35 168 L49 172 L106 265 L-49 257Z M-36 180 L54 185 M7 255 L54 185', 5, 186);
    for (let i = 0; i < 5; i++) place(c, i * 9, 0, 1, 1, () => { draw('M58 205 L26 251', 2); });
    if (second && !king && !seated) draw('M-31 138 Q0 152 41 134 L139 430 L-76 430Z M-69 415 H129', 4, 194);
    if (king) {
      // Vessels in the hands, bracelets, farther arm first.
      draw('M40 86 Q73 73 107 116 L157 66 L145 44 L174 47 L181 60 L168 76 Q132 163 109 161 L49 128', 5, 199);
      draw('M-43 103 C-44 78 -28 72 -2 89 L78 126 L123 58 L114 43 L143 45 L150 71 L103 156 Q91 174 63 168 L-11 131Z', 5, 225);
      for (const x of [134, 163]) place(c, x, 45, 1, 1, () => {
        draw('M-10 0 Q-28 -21 -8 -32 L-14 -42 H15 L8 -32 Q26 -17 13 0Z M-15 -29 H16 M-10 6 L12 7', 4, 186);
      });
      draw('M116 65 L142 82 M109 75 L137 91 M-18 89 L-29 117 M13 100 L1 132', 3);
    } else {
      draw('M-50 84 Q-73 114 -83 188 L-85 276 L-93 289 L-87 317 L-64 319 L-57 295 L-64 276 L-54 189 L-31 125', 5, 188);
      draw('M-49 76 Q-31 73 1 116 L55 161 L155 137 L177 123 L192 130 L190 151 L168 160 L56 195 Q31 205 -27 144Z', 5, 216);
      draw('M129 142 L136 171 M121 146 L130 174 M-3 111 L-33 135 M175 130 L207 130', 3);
      draw(`M171 126 L171 -12 L154 -35 L179 -48 L201 -26 L179 -16 L179 123 M175 157 V${String(-y)}`, 5);
    }
    draw('M-32 64 Q0 112 42 69 M-38 68 Q1 130 46 74 M-44 77 Q7 144 48 82', 3);
    head(c, king ? (second ? 'double' : 'white') : (second ? 'disc' : 'falcon'));
  });
}

function scene(c: Context, seated: boolean): void {
  for (let i = 0; i < 15; i++) column(c, 31 + i * 64, 38, [1, 2, 6, 7, 2, 2, 3, 7, 5, 5, 4, 2, 1, 1, 6][i] ?? 2, i + (seated ? 3 : 0), i === 8 || i === 9);
  const draw = pen(c);
  draw('M18 29 H1006 M18 746 H1006 M18 761 H1006 M17 18 H1007 V776 H17Z', 5);
  for (const x of [287, 585, 956]) column(c, x, 378, 5, x);
  place(c, 133, 744, .89, 1, () => { figure(c, false, seated, true); });
  place(c, 440, 744, .89, 1, () => { figure(c, false, seated, false); });
  place(c, 846, 744, -.95, 1, () => { figure(c, true, false, seated); });
  draw('M593 596 H701 V607 H593Z M610 735 H681 L657 701 V611 H630 V701Z M621 592 Q588 570 621 549 L604 533 H640 L628 548 Q665 576 628 592Z', 4, 193);
}

/** Winged sun between two upright cobras, with three rows of flight feathers. */
function wings(c: Context): void {
  const draw = pen(c);
  for (const sign of [-1, 1]) place(c, 1024, 0, sign, 1, () => {
    for (const [scale, n] of [[1, 30], [.75, 25], [.47, 24]] as const) place(c, 0, 0, scale, .6 + scale * .4, () => {
      for (let i = n - 1; i >= 0; i--) {
        const t = i / n;
        const y = (1 - t ** 3) * 235 + 51;
        const x = 146 + t * 828;
        const point = `M${String(x)} ${String(y)}`;
        draw(point + ' q43 7 23 23 l-174 34 q-18 -7 3 -31Z', 5, 202);
      }
    });
    draw('M96 81 Q342 127 897 48 Q751 118 566 147 Q248 191 95 134Z', 7, 187);
    draw('M121 299 Q230 247 164 166 Q195 125 244 147 Q222 166 218 177 Q266 309 175 326Z', 6, 189);
  });
  draw('M897 206 a127 127 0 1 1 254 0 a127 127 0 1 1 -254 0', 9, 224);
}

function lotus(c: Context): void {
  const draw = pen(c);
  for (let i = 0; i < 16; i++) place(c, i * 128 + 64, 0, 1, 1, () => {
    draw('M-7 246 L-4 91 Q-26 65 -51 29 Q-14 46 0 15 Q11 44 52 29 Q29 60 6 91 L8 246Z M-12 78 L13 78 M0 20 V83', 5, 181);
    draw('M-39 245 V147 Q-79 121 -40 76 Q-7 123 -31 147 V245Z M-51 117 L-38 143 L-22 117 M46 250 Q25 146 62 101', 4, 212);
  });
  draw('M0 10 H2048 M0 248 H2048 M0 234 H2048', 5);
}

let atlas: CanvasTexture | undefined;

/** Allocate on first use in the renderer. Node model builds and collision never need a canvas. */
export function reliefDrawing(): CanvasTexture {
  if (atlas) return atlas;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No drawing context for Dendur');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.fillStyle = '#f00';
  c.fillRect(0, 0, 2048, 2048);
  scene(c, false);
  place(c, 1024, 0, 1, 1, () => { scene(c, true); });
  place(c, 0, 800, 1, 1, () => { wings(c); });
  place(c, 0, 1200, 1, 1, () => { lotus(c); });
  // Two jambs with an undulating serpent and a band of signs each.
  for (let i = 0; i < 8; i++) place(c, i * 256, 1472, 1, 1, () => {
    column(c, 12, 12, 16, i + 2);
    column(c, 77, 12, 16, i + 3, i % 2 === 0);
    pen(c)('M152 561 Q229 451 185 389 T195 262 T186 128 Q135 43 216 16 L240 42 L210 56 Q185 131 224 173 T207 292 T213 435 T182 561Z', 5, 186);
  });
  atlas = new CanvasTexture(canvas);
  atlas.flipY = false;
  atlas.anisotropy = 4;
  return atlas;
}
