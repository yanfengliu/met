/** The three lights. The crown and inscription panels have the same borders, with a red and green
 * diaper between the figures. The A, B and U in the short titles are reconstructed. */
export const lancets = (panel: 1 | 2 | 3): string => /* glsl */ `
void jCanopy(float x, float y, bool centre) {
  float a = abs(x);
  if (y < 228.) {
    // Gold and ivory finials between the dark blue shoulders. The large ruby at the spring of each arch.
    float neck = 8. + .034 * (y - 207.) * (y - 207.);
    jLine(jIvory, a - neck - 3., 1.65);
    jLine(jOchre, a - neck - 4., .49);
    jPane(jIvory, a - neck);
    if (a < neck) {
      jLine(jHoney, jRepeat(x, 4.), .85);
      jLine(jInk, jRepeat(x, 4.) - .87, .36);
    }
    float dome = y - 202. + .035 * x * x;
    jLine(jInk, dome, 3.);
    jLine(jHoney, dome, 2.);
    jLine(jIvory, dome + .7, .59);
    jPane(jHoney, jDisc(x, y - 214., 6.1, 6.));
    jPane(jRuby, jDisc(x, y - 214., 3.7, 3.7));
    jWash(jPearl, jDisc(x - 1., y - 215.2, 1., 1.1));
    if (y < 202.) {
      jLine(jIvory, jRepeat(x + 1.7, 5.), 1.);
      jLine(jOchre, jRepeat(y, 4.), .58);
    }
  }
  // Raised arc in perspective: courses of gold and white, the voussoirs radiating about the point below.
  float r = sqrt(x * x + (y - 254.) * (y - 254.));
  if (y < 254.) {
    jPane(jOchre, abs(r - 30.8) - 5.5);
    jLine(jIvory, r - 32., 2.45);
    jLine(jHoney, r - 28.1, 1.34);
    jLine(jIvory, r - 26.6, .66);
    if (abs(r - 31.5) < 3.2) jLine(jInk, jRepeat(29. * atan(x, 254. - y), 4.), .46);
  }
  if (centre) {
    float s = sqrt(x * x + (y - 259.) * (y - 259.));
    float sun = 17. + 2.6 * cos(12. * atan(abs(x) + .01, 259. - y));
    jPane(jHoney, s - sun);
    if (s < sun) {
      jLine(jOchre, jRepeat(12. * atan(x, 259.01 - y), 5.1), 1.1);
      jLine(jIvory, s - sun + 2.2, .63);
      jPane(jRuby, s - 8.);
      jWash(jHoney, s - 5.8);
    }
  }
  // S-shaped foliate spandrels.
  float curl = jDisc(a - 19.4, y - 242., 4.7, 5.);
  float leaf = jDisc(a - 24., y - 251., 4., 6.);
  jLine(jOchre, min(curl, leaf), 2.3);
  jLine(jIvory, min(curl, leaf), 1.12);
  jWash(jHoney, curl + 2.9);
  jLine(jIvory, jStroke(a, y, 25., 253., 18., 257.), .9);
  jLine(jIvory, jDisc(a - 12., y - 234., 2.8, 3.), .86);
}

void jPier(float a, float y) {
  // Enamel on the columns, continuous from the abacus down to the foot.
  float u = a - 28.8;
  jPane(jIvory, abs(u) - 4.6);
  jLine(jOchre, u - 2.8, .78);
  jLine(jHoney, u + 3.2, .71);
  jLine(jInk, u + 2.5, .35);
  float bead = jRepeat(y - 264., 15.2);
  jLine(jTaupe, bead, .61);
  jPane(jHoney, jDiamond(u, bead, 2.2, 3.3));
  jWash(jPearl, jDiamond(u, bead, 1.1, 1.65));
  float capital = min(abs(y - 262.), abs(y - 383.));
  jWash(jOchre, capital - 4.);
  jLine(jLead, capital - 4.2, .6);
  jLine(jIvory, capital - 2., .82);
  jLine(jHoney, capital, .98);
}

void jDiaper(float x, float y) {
  float a = abs(x);
  float u = (x + .656 * (y - 275.)) / 17.5, v = (x - .656 * (y - 275.)) / 17.5;
  float tile = max(abs(fract(u) - .5), abs(fract(v) - .5));
  float close = 13. * (.5 - max(abs(fract(u) - .5), abs(fract(v) - .5)));
  jPaint = mod(floor(u) + floor(v), 2.) < .5 ? jWine : jViolet;
  jLine(jRuby, 13. * (tile - .31), .34);
  jWash(jInk, 13. * (tile - .15));
  jLine(jRuby, 13. * (tile - .14), .35);
  jLine(jTaupe, close, .85);
  jLine(jLead, close + .26, .65);
  jPane(jJade, abs(a - 20.) - 2.3);
  jPane(jHoney, abs(a - 23.) - 1.3);
  jLine(jIvory, a - 22.6, .46);
}

// Gold capitals in the side predellas, within a chamfered cartouche.
void jName(float x, float y, bool man) {
  float pitch = man ? 5.25 : 4.7, u = x / pitch + (man ? 2.5 : 3.);
  int k = int(floor(u));
  if (k < 0 || k >= (man ? 5 : 6)) return;
  float a = (fract(u) - .5) * 5., b = (y - 405.) * .88;
  float d = 10.;
  if (man && k == 0) d = min(jStroke(a,b,1.,-2.7,1.,1.5), jStroke(a,b,1.,1.5,-1.1,2.6));
  else if (man && k == 1) d = max(-2.7 - b, max(jRect(a,b,1.48,2.7), min(1.48 - abs(a), 2.7 - b)));
  else if (man && k == 2) d = min(jStroke(a,b,-1.4,-2.7,-1.4,2.7), abs(jDisc(a + .4, abs(b) - 1.35, 1.74, 1.35)));
  else if (man && k == 4) d = min(jStroke(a,b,-1.4,-2.7,-1.4,2.7), jStroke(a,b,-1.4,2.7,1.45,2.7));
  else if (!man && (k == 1 || k == 3)) d = min(jStroke(a,b,0.,-2.6,0.,2.6), jStroke(a,abs(b),-.9,2.6,.9,2.6));
  else if (!man && k == 2) d = min(min(jStroke(a,b,-1.35,-2.7,-1.35,2.7), abs(jDisc(a+.45,b+1.3,1.71,1.42))), jStroke(a,b,-.6,.1,1.44,2.7));
  else if (!man && (k == 0 || k == 5)) d = min(jStroke(abs(a),b,1.6,-2.6,1.6,2.6), jStroke(abs(a),b,1.6,-2.6,0.,.5));
  else d = min(jStroke(abs(a),b,0.,-2.7,1.65,2.7), jStroke(a,b,-.92,.82,.92,.82));
  jLine(jIvory, d, .39);
}

void jPredella(float x, float y, float id) {
  float a = abs(x), b = abs(y - 405.);
  jPaint = jIvory;
  float chevron = jRepeat(x + .77 * b, 3.9);
  jLine(jOchre, chevron, .61);
  jLine(jLead, b - 10., 1.15);
  jLine(jHoney, b - 8.7, 1.);
  jWash(jBlue, y - 394.);
  jLine(jIvory, y - 392., .43);
  float panel = max(max(a - 19., b - 8.), .7 * (a + b - 24.));
  jPane(jHoney, panel);
  jWash(jIvory, panel + 1.8);
  jLine(jOchre, panel + 2., .63);
  if (a < 16. && b < 6.) {
    if (id == 2.) {
      jPane(jHoney, jDiamond(x, y - 405., 7., 5.6));
      jWash(jOchre, jDisc(x, y - 405., 2.7, 2.7));
    } else {
      jPaint = mix(jInk, jOchre, .36 + .06 * b);
      jName(x, y, id == 1.);
    }
  }
  if (a > 20.) {
    jPane(jOchre, jDiamond(a - 26., b, 6.6, 5.8));
    jWash(jHoney, jDiamond(a - 26., b, 4.5, 3.7));
    jLine(jInk, a - 20., .51);
  }
}

void jLancet(float x, float y) {
  const float id = ${String(panel)}.;
  float a = abs(x);
  jPaint = id == 2. ? jLead : mix(jBlue, jSky, .1 + .23 * sin(.26 * x + .18 * y));
  if (y >= 390.) {
    jPredella(x, y, id);
    return;
  }
  if (y < 261.) jCanopy(x, y, id == 2.);
  else if (id == 2.) jDiaper(x, y);
  else {
    // Plum velvet behind each figure, chequered paving at the feet.
    jPaint = mix(jViolet, jLead, .41 + .38 * sin(.57 * x));
    float vine = jRepeat(y + 3.3 * sin(.51 * x), 13.);
    jLine(jInk, vine, .52);
    jLine(jTaupe, jDisc(a - 21., vine, 2., 3.), .44);
    if (y > 378.) {
      float pavement = floor((x - 2. * y) / 13.) + floor(y / 5.2);
      jPaint = mod(pavement, 2.) == 0. ? jTaupe : jIvory;
    }
  }
  ${panel === 2 ? '' : 'if (y > 233. && y < 388.) jSinger(x, y);'}
  if (a > 22. && y > 254.) jPier(a, y);
  float bar = y < 281. ? y - 261. : jRepeat(y - 288., 22.5);
  if (y > 255.) jLine(jLead, bar, .96);
}
`;
