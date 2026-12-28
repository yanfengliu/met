/**
 * The organ window in Gallery 704. Read the paint in the same elevation as bolton.ts. A light has
 * its own inscription, separate from the mouldings round the glazing. All strokes are in the glass,
 * so the image reads in reverse from behind. See DP214425 and the record's description of the crown.
 */
import { MeshStandardMaterial } from 'three';

import { reflects } from '../reflects.js';
import { lancets } from './bolton-lancets.js';
import { singers } from './bolton-singers.js';

const vitreous = /* glsl */ `
// Colours of the lights as seen against the diffuser. Convert to linear light after mixing the enamels.
const vec3 jLead = vec3(.084, .054, .089), jInk = vec3(.25, .101, .086);
const vec3 jRuby = vec3(.71, .042, .116), jRose = vec3(.993, .274, .17);
const vec3 jWine = vec3(.321, .027, .145), jViolet = vec3(.19, .045, .142);
const vec3 jBlue = vec3(.051, .135, .436), jSky = vec3(.147, .443, .773);
const vec3 jHoney = vec3(.99, .665, .152), jOchre = vec3(.661, .314, .07);
const vec3 jIvory = vec3(1., .964, .806), jPearl = vec3(1., .998, .965);
const vec3 jTaupe = vec3(.71, .565, .436), jSilk = vec3(.914, .816, .696);
const vec3 jSkin = vec3(1., .799, .602), jUmber = vec3(.77, .405, .248);
const vec3 jJade = vec3(.165, .613, .474);
vec3 jPaint;
float jPitch;

float jDisc(float x, float y, float a, float b) {
  return (length(vec2(x / a, y / b)) - 1.) * min(a, b);
}
float jRect(float x, float y, float a, float b) {
  return max(abs(x) - a, abs(y) - b);
}
float jDiamond(float x, float y, float a, float b) {
  return (abs(x) / a + abs(y) / b - 1.) * min(a, b);
}
float jStroke(float x, float y, float x0, float y0, float x1, float y1) {
  vec2 p = vec2(x - x0, y - y0), a = vec2(x1 - x0, y1 - y0);
  return length(p - a * clamp(dot(p, a) / dot(a, a), 0., 1.));
}
float jRepeat(float x, float pitch) {
  return mod(x + .5 * pitch, pitch) - .5 * pitch;
}
void jWash(vec3 c, float d) {
  jPaint = mix(jPaint, c, clamp(.5 - d / jPitch, 0., 1.));
}
void jLine(vec3 c, float d, float r) {
  float w = clamp((r - abs(d)) / jPitch + .5, 0., 1.);
  jPaint = mix(jPaint, c, min(w, 2. * r / jPitch));
}
void jPane(vec3 c, float d) {
  jWash(c, d);
  jLine(jLead, d, .57);
}
`;

const music = /* glsl */ `
// The two harps in the vesicas below the open score, with long ivory strings.
void jHarp(float x, float y, bool left) {
  float a = x - 26., b = y - 51.;
  float harp = max(max(-15. - a, a - 12. + .11 * b), max(-10. - b - .19 * a, b - 4. - .88 * a));
  jPane(left ? jBlue : jViolet, harp);
  if (harp < 0.) jLine(jIvory, jRepeat(a + .25 * b, 3.), .31);
  jLine(left ? jIvory : jHoney, harp, 1.48);
  jLine(jOchre, harp + .26, .35);
  jLine(jIvory, jDisc(a - 3., b + 12., 4., 2.9), .75);
  jLine(jOchre, jStroke(a, b, -7., -1., 8., 12.), .94);
  jPane(jHoney, jDisc(a + 13., b + 7., 2.9, 2.3));
  jWash(jPearl, jDisc(a + 13., b + 7., 1., 1.));
}

// Lyre with scrolls on the cheeks. The view at the crown is small even from its own aisle.
void jLyre(float x, float y) {
  float a = abs(x);
  float scroll = jDisc(a - 8., y + 6., 4., 3.4);
  float bow = jDisc(x, y, 11., 10.);
  jLine(jHoney, max(bow, -y - 6.), 1.98);
  jLine(jIvory, bow + .44, .4);
  jPane(jOchre, scroll);
  jLine(jIvory, scroll + 1.1, .67);
  if (a < 6. && abs(y) < 8.) jLine(jIvory, jRepeat(x, 2.5), .27);
  jPane(jHoney, jRect(x, y + 8., 7.6, 1.3));
  jPane(jHoney, jDisc(x, y - 9., 8.5, 3.));
  jWash(jIvory, jDisc(x, y - 8.6, 5.6, .75));
}

void jViol(float x, float y) {
  float waist = jDisc(abs(x) - 10., y, 4.8, 5.3);
  jPane(jHoney, jRect(x, y - 12., 1.9, 12.));
  jPane(jIvory, max(-waist, min(jDisc(x, y + 5., 9., 9.3), jDisc(x, y - 6., 7., 7.))));
  jLine(jInk, jDisc(x, y + 5., 7., 7.6), .49);
  jLine(jOchre, jRect(x, y - 3., 1.15, 12.), .47);
  jLine(jInk, jDisc(abs(x) - 3.9, y, .98, 2.9), .42);
  jPane(jHoney, jDisc(x, y - 24., 3.1, 2.));
}

// Frame the instruments with painted foliage, patterned deep purples and touches of silver stain.
void jMusic(float x, float y, float id) {
  float a = abs(x);
  float tendril = jRepeat(y + 4.5 * sin(.23 * a), 9.);
  jPaint = mix(jViolet, jWine, .45 + .28 * sin(.18 * a + .12 * y));
  jLine(jLead, tendril, .48);
  jLine(jInk, jRepeat(a + 1.4 * tendril, 7.), .4);
  if (id == 13.) {
    jPane(jIvory, jRect(x, y - 21. + .18 * a, 12.5, 5.7));
    jLine(jInk, jRepeat(y + .18 * a, 2.6), .43);
    jLine(jLead, x, 1.);
  } else if (id == 12.) {
    jLyre(.92 * x, .92 * (y - 94.));
    jLine(jHoney, jStroke(x, y, -3., 101., 22., 117.), 1.3);
    jLine(jIvory, jStroke(x, y, 4., 111., 19., 94.), 1.);
    jLine(jIvory, jStroke(x, y, 1., 91., 1., 71.), 1.2);
  } else if (id >= 10.) {
    jHarp(a, y, x < 0.);
  } else if (id == 9.) {
    jPane(jIvory, jDisc(a - 98., y - 179., 5., 4.));
    jWash(jIvory, jStroke(a, y, 98., 179., 94., 135.) - 1.53);
    jLine(jHoney, jStroke(a, y, 98., 179., 94., 135.), .54);
  } else if (id == 8.) {
    jPane(jHoney, jDisc(a - 98., y - 172., 8.1, 11.6));
    jWash(jIvory, jStroke(a, y, 99., 175., 95., 142.) - 1.6);
    jLine(jOchre, jStroke(a, y, 99., 175., 95., 142.), .63);
    jLine(jIvory, jDisc(a - 98., y - 172., 6.7, 9.5), .44);
    jPane(jInk, jDisc(a - 98., y - 170., 2.1, 2.6));
  } else if (id == 7.) {
    float dx = a - 68., dy = y - 99.;
    jViol(.9 * dx - .43 * dy, .43 * dx + .9 * dy);
  } else if (id == 6.) {
    float dx = a - 69., dy = y - 102.;
    float horn = .94 * dx - .34 * dy;
    jLine(jHoney, jStroke(horn, dy, 0., -19., 0., 23.), 1.83);
    jLine(jIvory, jStroke(horn, dy, .42, -19., .42, 23.), .65);
    jLine(jHoney, jDisc(horn - 3., dy, 5.2, 11.), 1.1);
    jPane(jIvory, jDisc(horn, dy + 19., 6., 3.));
  } else {
    float dy = y - 174., dx = a - 39.;
    // The curled tips of the two lettered scrolls.
    float u = (x < 0. ? dx : -dx) - 16. + .54 * (dy + 14.) + 1.28 * sin(.38 * dy);
    jLine(jIvory, jStroke(u, dy, 0., -26., 0., -3.), 3.2);
    jLine(jOchre, jStroke(u, dy, 0., -26., 0., -3.), 1.7);
    if (abs(u) < 1.65 && abs(dy + 15.) < 9.) jLine(jLead, jRepeat(dy - .4 * u, 3.2), .58);
    jLine(jIvory, jDisc(u, dy + 27., 3.8, 3.), .86);
    jLine(jHoney, jDisc(dx, dy + 35., 3.1, 2.6), .87);
    jLine(jIvory, jDisc(abs(dx) - 5., dy + 36., 2.7, 1.9), .62);
    jLine(jIvory, jDisc(u, dy + 4., 3.1, 2.6), .59);
    if (id == 5.) {
      jLyre(dx, dy);
      jLine(jIvory, jStroke(dx, dy, 7., -29., 27., -7.), 1.17);
      jLine(jHoney, jDisc(dx - 7., dy + 29., 3.9, 2.47), .87);
      jLine(jHoney, jDisc(dx - 18., dy + 16., 5.7, 3.41), .8);
    } else {
      jLine(jHoney, jStroke(dx, dy, -28., -11., -9., -24.), 2.);
      jLine(jIvory, jStroke(dx, dy, -26., -11., -10., -22.), .64);
      jLine(jHoney, jDisc(dx + 7., dy + 24., 4.3, 3.8), 1.1);
      jPane(jHoney, jRect(dx, dy - 2., 12., 10.));
      if (abs(dy - 2.) < 9. && abs(dx) < 12.) {
        jWash(jOchre, abs(dy - 2.) - 7.);
        jLine(jLead, abs(jRepeat(dx, 10.)) + .48 * (dy - 2.) - 3., .54);
      }
      jPane(jIvory, jDisc(dx - 12., dy - 2., 5.4, 10.));
      jLine(jHoney, jStroke(dx, dy, -10., 18., 1., -1.), 1.);
    }
    jPane(jJade, jDiamond(dx, dy - 21., 8., 4.));
    jWash(jIvory, jDiamond(dx, dy - 21., 5., 1.));
  }
}
`;

const varying = 'varying vec4 vBolton;\n';
const finish = (centre: boolean): string => /* glsl */ `
  vec2 q = vBolton.xy;
  float panel = round(vBolton.w);
  jPitch = max(.11, length(fwidth(q)) * .74);
  float clear = 1. - smoothstep(.46, 2., jPitch);
  float drift = (1. - smoothstep(1.2, 3.4, jPitch)) * sin(1.26 * q.x + .27 * q.y) * sin(q.y * .86 - .53 * q.x);
  float wave = sin(q.x * .44 + .81 * sin(.33 * q.y)) * cos(.49 * q.y);
  float ripple = clear * sin(3.61 * q.x + 4.22 * wave) * cos(q.y * 3.16 - 2.57 * drift);
  float glassRough = .48;
  ${centre ? 'if (panel > .5)' : ''} {
    // Rolled streaks change the thickness of the colour. The grain and the paint stay fixed to the glass.
    vec2 at = q + .12 * vec2(wave + drift, wave - drift) + .052 * ripple;
    ${centre ? 'if (panel < 3.5)' : ''} jLancet(at.x - 78. * (panel - 2.), at.y);
    ${centre ? 'else jMusic(at.x, at.y, panel);' : ''}
    float cloud = .92 + .12 * wave + .11 * drift + .12 * ripple + .08 * sin(.375 * q.x + .09 * q.y);
    vec3 light = sRGBTransferEOTF(vec4(jPaint, 1.)).rgb * cloud;
    // One opal backing. The case is lit from within, with less light reaching its reverse.
    totalEmissiveRadiance += light * (vBolton.z > 0. ? .49 : .29);
    diffuseColor.rgb *= light * .29;
    glassRough = .34 + .041 * ripple;
  }
` + (centre ? /* glsl */ `
  else {
    float bead = jRepeat(abs(q.x) - 39., 78.);
    float depth = abs(vBolton.z);
    float tint = .82 + .09 * wave + ripple * .07;
    if (panel < -1.5) {
      // Edge catches and a recessed shadow line on the reveals.
      tint *= .65 + 1.9 * smoothstep(.32, .47, depth) + .56 * cos(42. * depth);
      glassRough = .34;
    } else if (panel > -.5) {
      float stile = min(abs(bead), abs(q.y - 426.));
      float lower = smoothstep(212., 235., q.y);
      tint *= 1. + lower * (.56 * cos(1.43 * stile) + .25 * cos(2.8 * stile) * clear);
      // Paired beads run up the outside arch and return round the sill.
      float crownY = max(191. - q.y, 0.);
      float arch = abs(q.x) + .00249 * crownY * crownY + .000000019 * pow(crownY, 4.);
      float rib = jRect(arch, q.y - 215., 116.6, 211.9);
      tint *= 1. + .51 * cos(2.8 * rib) * (1. - smoothstep(1., 4., abs(rib))) * clear;
    }
    diffuseColor.rgb *= vec3(.093, .043, .027) * tint;
  }
` : '');

/** The pigments and rolled glass are common. Link the frame, instruments and middle light together,
 * and each flanking light with just its own singer, so none waits for one program containing all three. */
function light(name: string, panel: 1 | 2 | 3): MeshStandardMaterial {
  const material = reflects(new MeshStandardMaterial({ name }), [.105, .065, .042]);
  material.customProgramCacheKey = () => 'met-bolton-window-' + String(panel);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vBolton = vec4(position.x * 240., (1. - position.y) * 432., position.z, uv.x);`);
    shader.fragmentShader = varying + vitreous + (panel === 2 ? music : singers(panel === 1)) + lancets(panel) + shader.fragmentShader
      .replace('#include <color_fragment>', finish(panel === 2))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = glassRough;');
  };
  return material;
}

export const boltonGlass = light('gallery-bolton', 2);
export const jubalGlass = light('gallery-bolton-jubal', 1);
export const miriamGlass = light('gallery-bolton-miriam', 3);
