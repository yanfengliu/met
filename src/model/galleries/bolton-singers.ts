/** Vitreous paint and silver stain. Jubal pipes in the left light. Miriam inclines her head towards
 * her raised hand and holds a timbrel against the folds of her white gown. Coordinates in bolton.ts. */
const common = /* glsl */ `
void jHead(float x, float y, bool man) {
  // Both profiles turn toward the middle light. The veil falls past the curls at Miriam's nape.
  float u = man ? x + 1. + .07 * (y - 249.) : -x - 7. + .31 * (y - 249.);
  float v = y - (man ? 248. : 249.);
  float locks = jDisc(u + 2.4, v - 2., man ? 10.5 : 9.2, 12.9);
  if (man) {
    jPane(jSilk, jDisc(u + 9.4 + .38 * v, v - 10., 4.1, 9.));
    jLine(jOchre, jStroke(u, v, -11., 6., -15., 14.), .53);
  } else {
    float w = u + 8. + .13 * v;
    jPane(jSkin, jDisc(w, v - 10., 6., 11.));
    jLine(jUmber, jStroke(u, v, -9., 6., -7., 17.), .83);
  }
  jPane(man ? jInk : jOchre, locks);
  float face = max(jDisc(u, v + .4, 7.65, 10.4), -u - 5.2 - .26 * v);
  float nose = jStroke(u, v, 5.9, -1.2, 8.2, 1.8) - 1.04;
  float chin = jDisc(u - 3.2, v - 6.3, 3.96, 3.36);
  float cheek = min(min(face, nose), chin);
  jPane(mix(jUmber, jSkin, smoothstep(-5., .8, u)), cheek);
  if (cheek < 0.) {
    jWash(jSilk, jDisc(u - 3.7, v + 4.4, 3.1, 3.3));
    jWash(jSkin, jDisc(u - 1.2, v - 1.6, 3.6, 2.2));
    jLine(jUmber, jStroke(u, v, 5., -.8, 5.8, 2.2), .37);
    jLine(jInk, jStroke(u, v, 6.6, 2.5, 5., 2.1), .33);
    jLine(jInk, jStroke(u, v, 1.4, -3.3, 5.1, -2.85), .57);
    jWash(jPearl, jDisc(u - 3.28, v + 1.2, 1.9, .82));
    jLine(jLead, jStroke(u, v, 1.6, -1.65, 4.94, man ? -1.9 : -.77), .4);
    jWash(jLead, jDisc(u - 4., v + (man ? 1.37 : .65), .8, .95));
    jLine(jRuby, jStroke(u, v, 3.6, 4.74, 6.2, 4.33), .55);
    jLine(jInk, jStroke(u, v, 4.6, 4.98, 6.6, 4.66), .26);
    jLine(jUmber, jStroke(u, v, 4., 6.5, 5.4, 6.62), .33);
  }
  if (locks < 0. && (u < -4.5 || v < -5. + .45 * u)) {
    float curl = jDisc(jRepeat(u + .24 * v, 4.8), jRepeat(v + .13 * u, 4.1), 2.4, 2.);
    jWash(man ? jInk : jUmber, curl);
    jLine(jHoney, curl + .55, .39);
    jLine(jInk, curl + .03, .49);
  }
  jPane(jSkin, jDisc(u + 4.8, v + .23, 1.7, 2.29));
  jLine(jUmber, jDisc(u + 5., v, .95, 1.2), .37);
  if (man) {
    float beard = max(jDisc(u - 1.14, v - 8.12, 5.4, 6.6), 6.67 - v - .53 * (2. - u));
    jPane(jOchre, beard);
    if (beard < 0.) jLine(jInk, jRepeat(u + .23 * v + sin(.7 * v), 2.45), .46);
    jLine(jInk, jStroke(u, v, .36, 4.77, 5.3, 3.6), .81);
    jPane(jRuby, jDisc(u + 1.2, v + 10., 10.6, 3.6));
    jLine(jHoney, jStroke(u, v, -10., -10., 7.2, -8.), .72);
    jLine(jLead, jStroke(u, v, -11., -12., 9., -9.9), .68);
  } else {
    float veil = max(jDisc(u + 2., v + .9, 10.1, 10.31), v + 6.9 - .21 * u);
    jPane(jIvory, veil);
    jLine(jOchre, jStroke(u, v, -7., -9., 4., -7.2), .75);
    jPane(jHoney, jDisc(u + 5.4, v - 3.9, 1.69, 2.43));
    jWash(jPearl, jDisc(u + 5.2, v - 3.42, .67, .79));
  }
}

// The fold follows the cloth, from one deep brown seam through a short warm shadow to a broad lit ridge.
void jFold(float a, float shift, bool silk) {
  float pleat = jRepeat(a + shift, 6.6);
  jLine(silk ? jTaupe : jWine, pleat + .38, 1.14);
  jLine(silk ? jInk : jLead, pleat, .33);
  jLine(silk ? jPearl : jRose, pleat - 1.34, .65);
}
`;

const jubal = /* glsl */ `
void jBoot(float x, float y, bool nearLeg) {
  float shin = nearLeg ? jStroke(x, y, 7.8, 347., 5.6, 375.) : jStroke(x, y, -10., 344., -19., 378.);
  float thigh = nearLeg ? jStroke(x, y, 10., 318., 8., 349.) : jStroke(x, y, -5., 317., -10., 344.);
  float foot = nearLeg ? jStroke(x, y, 5., 376., 15., 378.) : jStroke(x, y, -19., 378., -11., 381.);
  float flesh = min(thigh - 6.55, shin - (5.8 - .062 * (y - 348.)));
  jPane(nearLeg ? jSkin : jUmber, flesh);
  if (flesh < 0.) {
    jLine(jUmber, flesh + 1.06, .82);
    jLine(jSilk, min(shin, thigh) - 2.8, .55);
  }
  float boot = max(shin - 4.46, 353. - y + .55 * sin(.47 * x));
  jPane(jInk, boot);
  if (boot < 0.) jLine(jOchre, shin - 2.92, .59);
  jLine(jHoney, jStroke(x, y, nearLeg ? 3. : -17., 354., nearLeg ? 11. : -9., 354.), .67);
  jPane(jInk, foot - 3.27);
  jLine(jOchre, foot - 1.95, .56);
}
void jJubal(float x, float y) {
  if (y >= 310.) {
    jBoot(x, y, false);
    jBoot(x, y, true);
  }
  if (y > 339.) return;
  float drape = jDisc(x - 16. + .04 * (y - 299.), y - 303., 9., 36.);
  jPane(jSilk, drape);
  if (drape < 0.) jFold(x, .004 * (y - 277.) * (y - 292.), true);
  float waist = 9.8 + .19 * abs(y - 286.);
  float hem = y - 321. + .009 * x * x + 1.45 * sin(.42 * x);
  float cloak = max(max(abs(x - 1.) - waist, hem), 259. - y);
  jPane(jRuby, cloak);
  if (cloak < 0.) {
    jFold((x - 2.) * 14. / waist, .04 * (y - 286.), false);
    jLine(jHoney, hem + 3.3, .84);
    jLine(jLead, hem + 4.7, .39);
    jLine(jInk, y - 288. + .12 * x, 2.2);
    jLine(jHoney, y - 287.5 + .12 * x, .71);
    if (y < 284.) jLine(jHoney, jRepeat(y + .33 * x, 5.), .6);
  }
  // Brocaded purse and a falling sleeve behind the pipe.
  float bag = jDisc(x + 13., y - 298., 7.4, 11.8);
  jPane(jOchre, bag);
  if (bag < 0.) {
    jLine(jIvory, jRepeat(x + .17 * y, 5.7), 1.13);
    jLine(jInk, jRepeat(x - .47 * y, 6.), .78);
  }
  float elbow = jDisc(x + 13.8, y - 273., 9.4, 14.4);
  jPane(jIvory, elbow);
  if (elbow < 0.) jFold(x, -.16 * (y - 260.), true);
  float forearm = jStroke(x, y, -15., 282., 2., 279.) - 6.2;
  jPane(jIvory, forearm);
  if (forearm < 0.) {
    jFold(x, .36 * (y - 281.), true);
    jLine(jOchre, x + 1., .85);
  }
  jPane(jIvory, jStroke(x, y, 20., 275., 14., 265.) - 5.85);
  jPane(jSkin, jStroke(x, y, 11., 264., 16., 269.) - 4.55);
  jLine(jUmber, jStroke(x, y, 12., 264., 17., 267.), .62);
}

// A short taper and a bell below his fingers.
void jPipe(float x, float y) {
  float u = x - 5. - .33 * (y - 253.);
  jPane(jInk, jStroke(u, y, 0., 253., 0., 293.) - 1.37);
  jLine(jHoney, jStroke(u, y, .49, 253., .49, 293.), .47);
  jPane(jHoney, jDisc(u, y - 294., 2.59, 1.77));
  jPane(jSkin, jStroke(x, y, 4., 279., 10., 274.) - 3.62);
  if (y > 261. && y < 277.) {
    bool above = y < 268.;
    float grip = above ? jDisc(u - 1.42, y - 264.2, 3.9, 4.53) : jDisc(u + 1.79, y - 274.1, 3.3, 4.6);
    jPane(jSkin, grip);
    if (grip < 0.) jLine(jInk, jRepeat(y + .31 * u, 2.42), .4);
  }
}
`;

const miriam = /* glsl */ `
void jMiriam(float x, float y) {
  if (y > 367.) {
    jPane(jRuby, jStroke(x, y, -10., 374., -16., 379.) - 2.68);
    jPane(jRuby, jStroke(x, y, 10., 374., 17., 377.) - 2.82);
  }
  float pleats = max(0., y - 283.) * .012;
  float shift = 2.96 * sin(.052 * (y - 277.)) - 3.;
  float w = 14. + 5.6 * pleats + 1.9 * cos(.11 * (y - 310.));
  float edge = y - 376. + .011 * x * x + 2.3 * sin(.37 * x);
  float gown = max(max(abs(x - shift) - w, edge), 265. - y);
  jPane(jIvory, gown);
  if (gown < 0.) {
    float tuck = (x - shift) / (1. + .42 * pleats) + 1.9 * sin(.063 * y + .19 * x);
    jFold(tuck, .3 * sin(.29 * y), true);
    jLine(jOchre, edge + 2.3, 1.26);
    jLine(jHoney, edge + 2.7, .55);
    jLine(jInk, edge + 4.2, .38);
    if (edge > -8.) jLine(jRuby, jDiamond(jRepeat(x, 5.), edge + 6., 1.9, 1.82), .49);
    if (x > -6. && y > 305. && y < 360.) {
      float trail = x - .11 * (y - 308.) + 1.4 * sin(.12 * y);
      jLine(jTaupe, trail, 3.);
      jLine(jIvory, trail + 1.2, 1.2);
      jLine(jInk, trail - 1.87, .46);
    }
  }
  if (y >= 310.) return;
  float sleeve = jStroke(x, y, 9., 267., 17., 283.) - 8.;
  jPane(jIvory, sleeve);
  if (sleeve < 0.) jFold(x, -.48 * y, true);
  jPane(jSkin, jStroke(x, y, 18., 285., 10., 296.) - 3.8);
  float yoke = jDisc(x + 1., y - 266., 16., 10.);
  jPane(jIvory, yoke);
  jPane(jSkin, jDisc(x + 3.4, y - 258., 8., 9.3));
  jLine(jOchre, yoke + 2.45, .91);
  jLine(jRuby, jStroke(x, y, -11., 280., 9., 281.), 1.7);
  jLine(jHoney, jStroke(x, y, -11., 279., 9., 280.), .67);
  float arm = jStroke(x, y, -15., 268., -21., 284.) - 6.66;
  jPane(jIvory, arm);
  if (arm < 0.) jFold(x, .37 * (y - 268.), true);
  jPane(jSkin, jStroke(x, y, -21., 285., -10., 277.) - 3.47);
  // A hand lifted over the timbrel and the other curled round its rim.
  jPane(jSkin, jStroke(x, y, -10., 277., -5., 267.) - 2.81);
  jLine(jInk, jStroke(x, y, -9.2, 272., -6., 265.), .49);
  jLine(jInk, jStroke(x, y, -7.5, 273., -4., 266.), .43);
  float u = x - 3.4 + .3 * (y - 294.), v = y - 294.;
  float hoop = jDisc(u, v, 8.7, 12.6);
  jPane(jOchre, hoop - 1.9);
  jLine(jHoney, hoop - .36, 1.41);
  jPane(jSilk, hoop + 1.12);
  jWash(jIvory, jDisc(u + .28, v + .7, 6.23, 9.8));
  if (abs(hoop) < 2.22) {
    float jingle = jRepeat(13. * atan(u + .01, v), 6.81);
    jLine(jLead, jingle, 1.59);
    jLine(jIvory, jingle, .81);
  }
  jPane(jSkin, jDisc(x - 11., y - 296., 3.8, 3.48));
  jLine(jUmber, jStroke(x, y, 8., 296., 11.3, 296.), .58);
}
`;

export const singers = (man: boolean): string => common + (man ? jubal : miriam) + /* glsl */ `
void jSinger(float x, float y) {
  if (y > 251.) ${man ? 'jJubal' : 'jMiriam'}(x, y);
  if (y < 272.) jHead(x, y, ${String(man)});
  ${man ? 'if (y > 251. && y < 297.) jPipe(x, y);' : ''}
}
`;
