/**
 * The pressed red brick of the first building, for the two programs that draw it: the shared finishes (./finishes.ts, `pressed`) and the old west front's own
 * (./roche-south/lehman-front-surface.ts). Read in docs/research/exterior-images.md #61 and #62: courses 66 mm high, their level joints pointed in red mortar
 * and seen as thin dark lines, darker in some places than in others, with light dashes where the upper edges of some bricks catch the day; upright joints that
 * hardly show; bricks a shade lighter or darker than their neighbours; and broad clouds of plum and orange over the wall.
 */
/** GLSL of `pressedBrick(at, dx, dy)`: the share of its own colour a wall shows at a place, metres along and up, whose change to the next pixel is dx across and dy down. */
export const pressedBrick = (tile: string): string => /* glsl */ `
  float brickSeed(vec2 c) {
    vec3 q = fract(c.xyx * vec3(.1031, .103, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // A line of half width w at distance d, which keeps its share of a pixel wider than itself.
  float brickLine(float d, float w, float seen) {
    return (1. - smoothstep(max(0., w - seen), w + seen, d)) * min(1., w / seen);
  }
  // From -.5 to .5: a value of its own for each row of bricks or of joints, which drifts along it from one forearm's length to the next.
  float brickDrift(float along, float row) {
    float x = 3.1 * along + 9. * brickSeed(vec2(row, 3.)), i = floor(x), t = x - i;
    return mix(brickSeed(vec2(i, row + 41.)), brickSeed(vec2(i + 1., row + 41.)), t * t * (3. - 2. * t)) - .5;
  }
  // From -.5 to .5: soft patches some three bricks across, so that no single row reads as a stripe from afar.
  float brickPatch(vec2 at) {
    vec2 q = mat2(.94, .34, -.34, .94) * at * vec2(1.7, 2.3), c = floor(q), f = q - c, u = f * f * (3. - 2. * f);
    return mix(mix(brickSeed(c), brickSeed(c + vec2(1., 0.)), u.x), mix(brickSeed(c + vec2(0., 1.)), brickSeed(c + vec2(1., 1.)), u.x), u.y) - .5;
  }
  vec3 pressedBrick(vec2 at, vec2 dx, vec2 dy) {
    const vec2 size = vec2(.213, .066);
    vec2 seen = max((abs(dx) + abs(dy)) * .6, vec2(.0001));
    vec2 c = at / size;
    float row = floor(c.y), up = c.y - row, bed = floor(c.y + .5);
    c.x += .5 * mod(row, 2.) + .09 * brickSeed(vec2(row, 5.));
    float place = floor(c.x), single = brickSeed(vec2(place, row)) - .5;
    // How far single bricks can still be told apart.
    float close = 1. - smoothstep(.12, .5, seen.y / size.y);
    vec4 cloud = textureGrad(${tile}, at * .17, dx * .17, dy * .17);
    vec4 grit = textureGrad(${tile}, at * 1.9, dx * 1.9, dy * 1.9);
    float level = brickLine(abs(c.y - bed) * size.y, .0026, seen.y) * (1. + 1.2 * close * brickDrift(at.x, bed + .5));
    float edge = brickLine(abs(up - .9) * size.y, .0036, seen.y) * mix(.68, clamp(2.6 * brickSeed(vec2(place, row + .5)) - .7, 0., 1.6), close);
    float upright = brickLine(abs(fract(c.x - .5) - .5) * size.x, .0011, seen.x);
    return vec3(1.) + (cloud.r - .5) * vec3(.28, .42, .36) + (grit.b - .5) * .1
      + brickPatch(at) * vec3(.16, .2, .19)
      + close * (brickDrift(at.x, row) * vec3(.03, .04, .04) + single * vec3(.12, .16, .17))
      + .2 * edge - vec3(.44, .4, .36) * level - .13 * upright;
  }
`;
