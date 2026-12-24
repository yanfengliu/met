/**
 * The numbered galleries' pedestal: a toe set back at the floor, a body, a shadow joint and a projecting cap, on the footprint of the catalogue's base; a case's
 * body stands back in front, behind its raked label. Those the sun reaches (./in-sun.ts) are built so. Every other is one plain box, whose shader follows the look
 * on from the box to the part it meets: at the four places in a pixel where the page looks for edges, and what goes past every part it leaves out of the pixel.
 * The sun's maps would know the box alone, whose foot throws a strip of shade that the set back toe does not.
 */
import { Matrix4, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { reflects } from '../reflects.js';
import { deck, DECK_REFLECTS } from './deck.js';

type Corner = readonly [number, number, number];
type Part = readonly [low: Corner, high: Corner];

const TOE: Part = [[-0.44, 0, -0.44], [0.44, 0.085, 0.44]];
const BODY: Part = [[-0.495, 0.085, -0.495], [0.495, 0.927, 0.495]];
const JOINT: Part = [[-0.47, 0.927, -0.47], [0.47, 0.946, 0.47]];
const CAP: Part = [[-0.5, 0.946, -0.5], [0.5, 1, 0.5]];
const WHOLE: Part = [[-0.5, 0, -0.5], [0.5, 1, 0.5]];
const CASE_TOE: Part = [TOE[0], [0.44, 0.085, 0.37]];
const CASE_BODY: Part = [BODY[0], [0.495, 0.927, 0.405]];
/** The label before it is raked back into the pedestal just under the cap: by RAKE of its height, from SET out. Even its bottom edge, which stands out furthest, lies inside the footprint of the glass (docs/research/galleries.md). */
const LABEL: Part = [[-0.417, 0.754, 0.476], [0.417, 0.913, 0.49]];
const RAKE = 0.5;
const SET = 0.377;

export function pedestal(glazed: boolean): BufferGeometry {
  const b = new MeshBuilder();
  const add = ([low, high]: Part): void => {
    b.box(low, high);
  };
  add(glazed ? CASE_TOE : TOE);
  add(glazed ? CASE_BODY : BODY);
  if (glazed) {
    const start = b.vertexCount;
    add(LABEL);
    b.transform(start, new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, -RAKE, 1, SET, 0, 0, 0, 1));
  }
  add(JOINT);
  add(CAP);
  return b.build();
}

const f = (n: number): string => n.toFixed(3);
const at = (c: Corner): string => `vec3(${c.map(f).join(', ')})`;
const span = ([low, high]: Part): string => `${at(low)}, ${at(high)}`;
/** An open pedestal's part or a case's, which differ in the front alone. */
const either = (open: Part, cased: Part): string => `${at(open[0])}, glazed > .5 ? ${at(cased[1])} : ${at(open[1])}`;

/** The eye in the pedestal's own frame, whose units are its width, height and depth; its height, and the way its width runs in plan. */
const varying = 'flat varying vec3 vDeckEye; flat varying float vDeckHigh; flat varying vec2 vDeckWay;\n';

const place = /* glsl */ `#include <begin_vertex>
  vec3 deckFrom = cameraPosition - (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz;
  vDeckHigh = length(instanceMatrix[1].xyz);
  vDeckWay = instanceMatrix[0].xz / length(instanceMatrix[0].xz);
  vDeckEye = vec3(dot(deckFrom, instanceMatrix[0].xyz), dot(deckFrom, instanceMatrix[1].xyz), dot(deckFrom, instanceMatrix[2].xyz)) /
    vec3(dot(instanceMatrix[0], instanceMatrix[0]), dot(instanceMatrix[1], instanceMatrix[1]), dot(instanceMatrix[2], instanceMatrix[2]));
`;

const parts = /* glsl */ `
#define DECK_PAST 1e6
/**
 * Whether the look d from the eye meets the part from low to high before the t so far, 1 being at the box: then t, the side n it meets, and where the look
 * through the pixel's middle meets the plane of that side, for the page colours a face there even where another covers the middle.
 */
void deckPart(vec3 eye, vec3 look, vec3 d, vec3 low, vec3 high, inout float t, inout float middle, inout vec3 n) {
  vec3 side = mix(high, low, step(0., d)) - eye, near = side / d, far = (mix(low, high, step(0., d)) - eye) / d;
  float s = max(near.x, max(near.y, near.z));
  if (s >= t || s >= min(far.x, min(far.y, far.z))) return;
  t = s;
  n = step(vec3(s), near);
  middle = dot(n, side / look);
  n *= -sign(d);
}
/** Where a pixel's four samples lie. */
const vec2 DECK_SAMPLES[4] = vec2[4](vec2(-.125, -.375), vec2(.375, -.125), vec2(-.375, .125), vec2(.125, .375));
`;

/** What a pixel of one of the box's sides shows, in place of that side: its colour and how much of it is there; the ways its parts look; and how far along the look they lie, at the nearest and in the mean. */
const follow = /* glsl */ `
  vec3 deckNormal = vec3(0.);
  float deckNear = 1., deckMean = 1.;
  if (vDeckTop < .99) {
    vec3 size = vec3(vDeckSize.x, vDeckHigh, vDeckSize.y), look = vDeck - vDeckEye, right = dFdx(vDeck), up = dFdy(vDeck);
    vec3 drawn = abs(cross(right, up));
    drawn = step(max(drawn.x, max(drawn.y, drawn.z)), drawn);
    vec2 fibre = 3. * size.xz;
    // The label's own frame, where it stands upright.
    vec3 rake = vec3(0., 0., ${f(RAKE)}), rakedEye = vDeckEye + rake * vDeckEye.y - vec3(0., 0., ${f(SET)}), rakedLook = look + rake * look.y;
    vec3 card = glazed > .5 ? deckPrint(vDeckEye + look * (${f(LABEL[1][2])} - rakedEye.z) / rakedLook.z, vColor.b) : vec3(0.);
    vec3 colour = vec3(0.), last = vec3(0.), way = vec3(0.), was = vec3(0.);
    float whole = 0., met = 0., before = DECK_PAST;
    deckNear = DECK_PAST;
    deckMean = 0.;
    for (int i = 0; i < 4; ++i) {
      vec3 d = look + DECK_SAMPLES[i].x * right + DECK_SAMPLES[i].y * up, n = vec3(0.);
      float t = DECK_PAST, middle = DECK_PAST;
      deckPart(vDeckEye, look, d, ${span(WHOLE)}, t, middle, n);
      // Another side of the box is drawn there.
      if (dot(abs(n), drawn) < .5) continue;
      whole += 1.;
      t = DECK_PAST;
      deckPart(vDeckEye, look, d, ${span(CAP)}, t, middle, n);
      deckPart(vDeckEye, look, d, ${span(JOINT)}, t, middle, n);
      deckPart(vDeckEye, look, d, ${either(BODY, CASE_BODY)}, t, middle, n);
      deckPart(vDeckEye, look, d, ${either(TOE, CASE_TOE)}, t, middle, n);
      bool label = false;
      if (glazed > .5) {
        float behind = t;
        deckPart(rakedEye, rakedLook, d + rake * d.y, ${span(LABEL)}, t, middle, n);
        label = t < behind && n.z > .5;
        if (label) n = vec3(0., rake.z, 1.);
      }
      if (t >= DECK_PAST) continue;
      if (middle != before || n != was) {
        vec3 p = vDeckEye + look * middle;
        float speck = textureGrad(deckFibre, p.xz * fibre + p.y, right.xz * fibre + right.y, up.xz * fibre + up.y).b - .5;
        last = label ? card : diffuse * deckPaint(p, glazed, speck);
        vec3 w = n / size;
        way = normalize(vec3(vDeckWay.x * w.x - vDeckWay.y * w.z, w.y, vDeckWay.y * w.x + vDeckWay.x * w.z));
        before = middle;
        was = n;
      }
      met += 1.;
      colour += last;
      deckNormal += way;
      deckNear = min(deckNear, t);
      deckMean += t;
    }
    if (met < .5) discard;
    deckMean /= met;
    diffuseColor = vec4(colour / met, diffuseColor.a * met / whole);
  }
  // The contact shading reads the depth of what is seen (src/viewer/contact-shading.ts).
  gl_FragDepth = min(1., gl_FragCoord.z + .5 * projectionMatrix[3][2] / vViewPosition.z * (1. / deckNear - 1.));
  #include <alphamap_fragment>`;

/** A side takes its light where the look ends, not on the box. */
const facing = /* glsl */ `#include <normal_fragment_begin>
  if (vDeckTop < .99) normal = normalize(mat3(viewMatrix) * deckNormal);`;
const lit = /* glsl */ `#define vViewPosition (vViewPosition * deckMean)
#include <lights_fragment_begin>
#undef vViewPosition`;

export const boxed = reflects(new MeshStandardMaterial({ name: 'gallery-pedestal-box', color: deck.color, roughness: deck.roughness, alphaToCoverage: true }), DECK_REFLECTS);
boxed.customProgramCacheKey = () => 'met-boxed-deck';
boxed.onBeforeCompile = (shader, renderer) => {
  // The deck's own shader first: it paints the top, which is the box's, and gives the names used here.
  deck.onBeforeCompile(shader, renderer);
  shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', place);
  shader.fragmentShader = varying + shader.fragmentShader
    .replace('void main() {', `uniform mat4 projectionMatrix;\n${parts}\nvoid main() {`)
    .replace('#include <alphamap_fragment>', follow)
    .replace('#include <normal_fragment_begin>', facing)
    .replace('#include <lights_fragment_begin>', lit);
};
