/**
 * How the old west front looks (../core/vaux-front.ts): the shader of its own material (lehman-finish.ts, `frontFitOut`), which knows pressed brick, broken and
 * dressed granite, paving, paint and lit lamps. The rest of the wing's finishes are lehman-surface.ts's.
 */
import { pressedBrick } from '../pressed-brick.js';
import { FINISH } from './lehman-codes.js';
import { letterFunctions, lettered } from './lehman-letters.js';
import { closing, coursed, helpers, opening, paint } from './lehman-surface.js';

export const frontFunctions = /* glsl */ `${helpers}${pressedBrick('fitGrain')}${letterFunctions}
  // Lumps about a unit across: x and y how steeply the surface climbs at q, along and up, z its height from -.5 to .5.
  vec3 fitLump(vec2 q) {
    vec2 c = floor(q), f = q - c, u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
    float a = fitSeed(c), b = fitSeed(c + vec2(1., 0.)), d = fitSeed(c + vec2(0., 1.)), e = fitSeed(c + vec2(1., 1.));
    return vec3(du * (vec2(b - a, d - a) + (a - b - d + e) * u.yx), a + (b - a) * u.x + (d - a) * u.y + (a - b - d + e) * u.x * u.y - .5);
  }
`;

export const frontSurface = /* glsl */ `${opening}
  if (code == ${String(FINISH.brick)}) {
    tone = pressedBrick(w, wdx, wdy);
    fitRough = .82;
    fitShine = .2;
    if (seed > .5) {
      // Stripes 0.253 m high, brick first (exterior-images.md #60, #61 and #62: four of brick, three of cream stone).
      const float high = .253;
      float row = floor(w.y / high), e = abs(fract(w.y / high - .5) - .5) * high;
      vec4 g = fitGrainAt(.54, vec2(.2));
      float stone = mod(row, 2.);
      tone = mix(tone, vec3(.68, .57, .44) / own * (1. + .14 * (g.r - .5) + .12 * (g.b - .5)), stone) * (1. - .3 * fitLine(e, .0016, foot.y));
    }
  } else if (code == ${String(FINISH.rock)}) {
    vec4 fine = fitGrainAt(4.7, vec2(seed * .3));
    // Lumps a hand's length and a hand's breadth across, chips two fingers wide on them, each lot turned from the last so that no grid shows, and grains.
    const mat2 turn = mat2(.8, .6, -.6, .8);
    vec2 q = turn * (w + seed * vec2(3.7, 1.9));
    vec3 lump = fitLump(q / .115 + 23.), face = fitLump(turn * q / .055), chip = fitLump(turn * turn * q / .027 + 40.), grain = fitLump(q / .013 + 9.);
    // The dressed margin along the arch's edge.
    float cut = smoothstep(.02, .032, w.y) + smoothstep(-.012, -.024, w.y);
    float lumps = 1. - smoothstep(.05, .12, pitch), faces = 1. - smoothstep(.022, .055, pitch), chips = 1. - smoothstep(.009, .027, pitch), grains = 1. - smoothstep(.004, .012, pitch);
    lean = -(.13 * lumps * (lump.xy * turn) + .22 * faces * (face.xy * turn * turn) + .2 * chips * (chip.xy * turn * turn * turn)) * cut;
    // Pale feldspar and dark mica in it, and the day on what stands out: from across the lobby one even slate grey with a fine speckle (#61, #62).
    float broken = clamp(1. + .2 * lumps * lump.z + .34 * faces * face.z + .42 * chips * chip.z + .4 * grains * grain.z + .3 * (fine.b - .5), .4, 1.7);
    tone = mix(vec3(1.5), vec3(broken), cut);
    fitRough = 1.;
    fitShine = .12;
  } else if (code == ${String(FINISH.dressed)}) {
    float line = fitLine(abs(w.y), .0016, foot.y), block = 0.;
    if (seed > 0.) {
      line = max(line, fitLine(abs(fract(w.x / seed - .5) - .5) * seed, .0022, foot.x));
      block = fitSeed(vec2(floor(w.x / seed), floor(w.y * .3) + 5.)) - .5;
    }
    vec4 g = fitGrainAt(.54, vec2(.1)), broad = fitGrainAt(.13, vec2(.37));
    tone = vec3(1.) + (.14 * (g.r - .5) + .2 * (g.b - .5) + .17 * (broad.r - .5) + .08 * block) * vec3(1., 1.02, 1.06) - .4 * line;
    fitRough = .8;
    fitShine = .5;
  } else if (code == ${String(FINISH.card)}) {
    // An exit sign, lit from its edge: red capitals 0.17 m tall on white, placed from its middle.
    vec2 at = vec2(w.x / .13, w.y / .17 + .5);
    float d = 9., soft = max(.02, .6 * foot.x / .13);
        ${lettered('EXIT', 0.26)}
    float ink = smoothstep(.09 + soft, .09 - soft, d) * min(1., .16 / soft);
    tone = mix(vec3(1.), vec3(.95, .025, .035), ink);
    fitGlow = .05;
    fitRough = .4;
  } else if (code == ${String(FINISH.glow)}) {
    fitGlow = seed;
  } else if (code == ${String(FINISH.paving)}) {${coursed}  } else {${paint}  }
${closing}`;
