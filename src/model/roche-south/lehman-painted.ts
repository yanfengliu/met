/**
 * The finishes of the Lehman Wing's fit-out that are pictures of something (lehman-codes.ts, lehman-surface.ts): two woven tapestries, painted dishes and pots,
 * printed cards, and canvases whose records hold no image. None copies its original: a tapestry has the kind of scene its title names, in the colours of
 * Brussels work of about 1500, a dish one of a few patterns its record's colour picks. A canvas without an image has only what its title says, broadly: a
 * harbour, a beach in dots, a soldier, a woman, a mountain, a room with a mantel; the two called after their sitter show an empty room.
 */
import { FINISH } from './lehman-codes.js';
import { lettered, letterFunctions } from './lehman-letters.js';

export const paintedFunctions = letterFunctions + /* glsl */ `
  // The yarns of a tapestry, by a number from 0 to 1: madder, gold, indigo, green and cream.
  vec3 fitYarn(float h) {
    return h < .32 ? vec3(.29, .05, .035) : h < .5 ? vec3(.42, .27, .09) : h < .74 ? vec3(.055, .1, .19) : h < .86 ? vec3(.09, .15, .065) : vec3(.52, .43, .28);
  }
  // A robed figure one unit tall, its feet at the origin: its colour, and in w how far it covers the point. near says how much of a fold a pixel can show.
  vec4 fitRobed(vec2 p, float h, float o, float soft, float near) {
    float way = o > .5 ? 1. : -1.;
    float x = p.x - .04 * way * p.y;
    float reach = (.215 - .1 * p.y + .02 * sin(p.y * 8. + 6. * h)) * sqrt(clamp((.85 - p.y) / .12, 0., 1.));
    float body = smoothstep(soft, -soft, abs(x) - reach) * smoothstep(-soft, soft, p.y);
    float fold = .5 + .5 * cos(x * (52. + 24. * o) + 2.2 * sin(p.y * 5. + 9. * h));
    vec3 robe = fitYarn(h), cloak = fitYarn(fract(h * 7.31 + .33));
    vec3 own = mix(robe, cloak, smoothstep(0., soft, x * way - .02 - .06 * sin(p.y * 6. + 5. * o)));
    own *= mix(.92, .42 + 1.05 * fold, near * (1. - .55 * p.y)) * (1.12 - .5 * smoothstep(.35, 1., abs(x) / max(reach, .01)));
    own = mix(own, vec3(.46, .31, .1), near * smoothstep(.016, .006, abs(p.y - .035)));
    // One sleeve across the breast, its hand held up.
    vec2 arm = p - vec2(.04 * way, .59);
    own = mix(own, cloak * 1.3, smoothstep(1.2, .9, length(vec2(arm.x / .14, (arm.y + .35 * arm.x * way) / .042))));
    const vec3 flesh = vec3(.56, .4, .27);
    own = mix(own, flesh, smoothstep(1.3, .8, length((p - vec2(-.1 * way, .65)) / vec2(.024, .03))));
    vec2 q = p - vec2(.045 * way, .915);
    float hair = smoothstep(1. + 14. * soft, 1. - 14. * soft, length(q / vec2(.07, .086)));
    vec3 cap = o < .3 ? fitYarn(fract(o * 13.)) : o < .65 ? vec3(.13, .075, .035) : vec3(.36, .22, .08);
    own = mix(own, cap * (.75 + .5 * near * step(.5, fract(q.x * 60.))), hair);
    vec2 f = (q + vec2(.014 * way, .014)) / vec2(.044, .06);
    vec3 face = flesh * (1.12 - .35 * smoothstep(-.2, 1., f.x * way));
    face *= 1. - near * (.7 * smoothstep(.3, .1, length(vec2((abs(f.x + .14 * way) - .4) * .8, (f.y - .12) * 2.6))) + .45 * smoothstep(.24, .08, length(vec2(f.x + .14 * way, (f.y + .52) * 3.))));
    own = mix(own, face, smoothstep(1.12, .92, length(f)));
    // Weavers draw their figures round in brown.
    float line = min(abs(abs(x) - reach) + step(.84, p.y), abs(length(q / vec2(.07, .086)) - 1.) * .07 + step(p.y, .84));
    own = mix(own, vec3(.06, .035, .02), .75 * near * smoothstep(.009, .003, line));
    return vec4(own, max(body, hair));
  }
  // A row of figures, each drawn over the one on its left. q is metres over the row's floor.
  vec4 fitCrowd(vec2 q, float tall, float apart, float seed, float pitch) {
    vec4 crowd = vec4(0.);
    float cell = floor(q.x / apart), soft = max(.006, .7 * pitch / tall), near = 1. - smoothstep(.006, .03, pitch);
    for (float i = -1.; i < 2.; i++) {
      float k = cell + i, h = fitSeed(vec2(k + 40., seed)), o = fitSeed(vec2(seed + 3., k + 40.));
      vec4 one = fitRobed(vec2(q.x - (k + .5 + .3 * (o - .5)) * apart, q.y - .1 * (h - .5)) / (tall * (.95 + .1 * o)), h, o, soft, near);
      crowd = vec4(mix(crowd.rgb, one.rgb, one.a), max(crowd.a, one.a));
    }
    return crowd;
  }
  // A shore under a light sky, p from the canvas's middle, .5 its half height: a harbour with boats, or a beach before a small town.
  vec3 fitShore(vec2 p, bool beach, vec2 cloud) {
    float rise = .1 + .05 * sin(p.x * 6. + 1.) + .025 * sin(p.x * 15.);
    vec3 c = mix(vec3(.58, .56, .46), vec3(.3, .42, .52), smoothstep(.1, .5, p.y + .25 * (cloud.x - .5)));
    c = mix(c, beach ? vec3(.2, .24, .33) : vec3(.25, .3, .36), smoothstep(.01, -.01, p.y - rise));
    if (beach) {
      // The town: pale houses with red roofs up the slope at the right.
      vec2 cell = vec2(floor(p.x * 17.), 0.), q = vec2(fract(p.x * 17.), p.y);
      float roof = .1 + .11 * fitSeed(cell + 3.) * smoothstep(-.15, .3, p.x);
      float town = step(-.12, p.x) * step(p.y, roof) * step(0., p.y);
      c = mix(c, q.y > roof - .035 ? vec3(.48, .16, .07) : mix(vec3(.62, .5, .34), vec3(.5, .42, .4), q.x), town);
    }
    float swell = sin(p.y * 80. + 4. * sin(p.x * 9.) + 3. * cloud.y);
    vec3 water = beach ? mix(vec3(.05, .17, .34), vec3(.12, .32, .38), .5 + .5 * swell) : mix(vec3(.17, .27, .28), vec3(.42, .46, .38), .5 + .5 * swell);
    c = mix(c, water, step(p.y, 0.));
    for (float i = 0.; i < 4.; i++) {
      vec2 q = p - vec2(-.38 + .25 * i + .06 * sin(i * 2.4), -.05 - .1 * fract(i * .62));
      q /= .75 + .5 * fract(i * .37);
      float hull = step(abs(q.x + .3 * q.y), .07 + .4 * q.y) * step(abs(q.y), .018);
      float mast = step(abs(q.x), .0035) * step(0., q.y) * step(q.y, .19);
      float sail = step(0., q.x - .006) * step(q.x, .075 * (1. - (q.y - .02) / .16)) * step(.02, q.y);
      c = mix(c, vec3(.13, .12, .1), .5 * step(abs(q.x + .01 * swell), .05) * step(q.y, -.018) * step(-.09, q.y));
      c = mix(c, beach ? vec3(.6, .5, .36) : vec3(.5, .22, .08), sail * step(.4, fract(i * .77 + .3)));
      c = mix(c, vec3(.05, .045, .045), max(hull, mast));
    }
    // The quay or the sand before it.
    float near = beach ? -.24 - .22 * p.x + .05 * sin(p.x * 5.) : -.33 + .1 * p.x;
    c = mix(c, beach ? vec3(.62, .48, .3) : vec3(.5, .4, .27), smoothstep(.008, -.008, p.y - near));
    return c * (.86 + .28 * cloud.y);
  }
  // How far a point lies inside an oval, from 1 in it to 0 outside, with a brush's soft edge.
  float fitOval(vec2 p, vec2 r) {
    return smoothstep(1.1, .9, length(p / r));
  }
  // A soldier in blue and red before a barrack wall in the sun. p is in shares of the canvas's height, from its middle.
  vec3 fitSoldier(vec2 p, vec2 cloud) {
    float lit = smoothstep(.05, -.05, p.x + .08 * (cloud.y - .5)), x = abs(p.x);
    const vec3 ink = vec3(.03, .028, .035), brass = vec3(.6, .4, .1), flesh = vec3(.55, .33, .2);
    vec3 c = mix(vec3(.46, .4, .28), vec3(.6, .53, .39), cloud.x);
    c = mix(c, vec3(.17, .25, .32) * (.8 + .5 * cloud.y), smoothstep(.006, -.006, max(abs(x - .3) - .055, abs(p.y - .2) - .15)));
    c = mix(c, mix(vec3(.4, .26, .14), vec3(.56, .4, .22), cloud.y), smoothstep(.006, -.006, p.y + .21 + .04 * p.x));
    c *= 1. - .5 * fitOval(p - vec2(.13, -.41), vec2(.19, .022));
    float leg = smoothstep(.005, -.005, abs(x - .041 - .05 * max(0., -.06 - p.y)) - .031) * step(-.42, p.y) * step(p.y, -.06);
    c = mix(c, p.y < -.35 ? ink : mix(vec3(.27, .025, .02), vec3(.58, .08, .05), lit), leg);
    vec3 cloth = mix(vec3(.018, .026, .07), vec3(.075, .13, .3), lit * (.55 + .5 * cloud.y));
    float arm = smoothstep(.005, -.005, abs(x - .108 - .07 * max(0., .1 - p.y)) - .021) * step(-.11, p.y) * step(p.y, .128);
    c = mix(c, flesh * .9, fitOval(vec2(x - .124, p.y + .12), vec2(.017, .021)));
    c = mix(c, cloth * .8, arm);
    float wide = .07 + .23 * max(0., -.02 - p.y) + .22 * max(0., p.y + .02) - 1.7 * max(0., p.y - .12);
    c = mix(c, cloth, smoothstep(.005, -.005, x - wide) * step(-.15, p.y) * step(p.y, .165));
    c = mix(c, ink, smoothstep(.004, -.004, abs(p.y + .02) - .009) * step(x, .074));
    c = mix(c, brass, max(fitOval(vec2(x - .098, p.y - .131), vec2(.032, .012)), fitOval(vec2(p.x + .006, (fract(p.y / .036) - .5) * .036), vec2(.007)) * step(-.13, p.y) * step(p.y, .13)));
    c = mix(c, flesh * mix(.55, 1.1, lit), fitOval(p - vec2(0., .205), vec2(.034, .048)));
    c = mix(c, vec3(.4, .05, .03), smoothstep(.004, -.004, max(x - .032, abs(p.y - .163) - .009)));
    c = mix(c, vec3(.09, .05, .03), .8 * fitOval(p - vec2(-.005, .192), vec2(.017, .006)) + .45 * fitOval(p - vec2(-.004, .222), vec2(.028, .008)));
    c = mix(c, mix(vec3(.25, .03, .02), vec3(.58, .08, .05), lit), smoothstep(.004, -.004, max(x - .037 + .12 * max(0., p.y - .24), abs(p.y - .262) - .025)));
    return mix(c, ink, fitOval(p - vec2(-.008, .238), vec2(.045, .008))) * (.82 + .36 * cloud.y);
  }
  // A woman in red under a wide dark hat, against green.
  vec3 fitWoman(vec2 p, vec2 cloud) {
    float lit = smoothstep(.08, -.08, p.x + .3 * p.y + .1 * (cloud.y - .5));
    const vec3 flesh = vec3(.62, .4, .27), hair = vec3(.03, .022, .03);
    vec3 c = mix(vec3(.03, .13, .15), vec3(.2, .36, .24), clamp(cloud.x + .7 * p.x + .3 * p.y, 0., 1.));
    c = mix(c, hair, fitOval(p - vec2(.01, .06), vec2(.125, .135)));
    c = mix(c, flesh * mix(.4, .8, lit), smoothstep(.008, -.008, abs(p.x) - .04 - .5 * max(0., -.09 - p.y)) * step(p.y, .02));
    float slope = -.13 - .55 * pow(abs(p.x), 1.35);
    c = mix(c, flesh * mix(.5, 1.02, lit), smoothstep(.008, -.008, p.y - slope));
    c = mix(c, mix(vec3(.2, .015, .02), vec3(.62, .09, .05), .5 * lit + .6 * cloud.y), smoothstep(.008, -.008, p.y - slope + .015 + .3 * max(0., .17 - abs(p.x))));
    c = mix(c, vec3(.6, .55, .4), fitOval(vec2(mod(p.x, .02) - .01, p.y + .105 + 2.2 * p.x * p.x), vec2(.008)) * step(abs(p.x), .06));
    vec3 face = flesh * mix(.45, 1.1, lit) * mix(1., .5, smoothstep(.05, .1, p.y));
    face = mix(face, vec3(.6, .16, .1), .35 * fitOval(p - vec2(-.035, .03), vec2(.024, .018)));
    face = mix(face, hair, .8 * fitOval(vec2(abs(p.x + .008) - .03, p.y - .068), vec2(.018, .009)));
    face = mix(face, vec3(.55, .03, .035), .9 * fitOval(p - vec2(-.01, -.005), vec2(.018, .008)));
    c = mix(c, face, fitOval(p - vec2(0., .045), vec2(.07, .09)));
    vec2 q = vec2(p.x + .16 * (p.y - .12), p.y - .12 - .16 * p.x);
    vec3 felt = mix(vec3(.015, .015, .03), vec3(.07, .075, .16), lit * cloud.y);
    c = mix(c, felt, fitOval(q - vec2(.015, .075), vec2(.125, .08)));
    c = mix(c, felt * 1.3, fitOval(q, vec2(.245, .04)));
    return mix(c, mix(vec3(.62, .2, .04), vec3(.7, .45, .12), cloud.y), fitOval(q - vec2(-.085, .055), vec2(.05, .04))) * (.82 + .36 * cloud.y);
  }
  // How far a point lies inside an upright rectangle about the origin, r its half width and height.
  float fitRect(vec2 p, vec2 r) {
    return smoothstep(.004, -.004, max(abs(p.x) - r.x, abs(p.y) - r.y));
  }
  // Bare peaks in the sun over a high meadow with firs, a dark slope before it.
  vec3 fitPeaks(vec2 p, vec2 cloud) {
    vec3 c = mix(vec3(.5, .56, .52), vec3(.16, .3, .46), smoothstep(.05, .5, p.y + .3 * (cloud.x - .5)));
    c = mix(c, vec3(.62, .61, .55), .7 * smoothstep(.42, .8, cloud.y + .3 * p.y));
    c = mix(c, vec3(.21, .29, .38), smoothstep(.006, -.006, p.y - .15 - .05 * sin(p.x * 7. + 2.) - .025 * sin(p.x * 17.)));
    for (float i = 0.; i < 5.; i++) {
      float x = p.x + .62 - .33 * i - .07 * sin(i * 3.3), tall = .33 - .11 * abs(sin(i * 1.9 + .5));
      float edge = tall - abs(x) * (x > 0. ? 1.25 : .85) + .02 * sin(p.x * 37. + i) + .012 * sin(p.x * 83.);
      float dark = smoothstep(-.012, .012, x + .035 * sin(p.y * 23. + i) + .05 * (cloud.x - .5));
      float bed = .5 + .5 * sin((p.y * 1.6 + (dark > .5 ? -.7 : .55) * p.x) * 62. + 7. * cloud.y);
      c = mix(c, mix(vec3(.52, .39, .21), vec3(.17, .13, .16), dark) * (.72 + .5 * bed), smoothstep(.005, -.005, p.y - edge));
    }
    float meadow = -.05 + .04 * sin(p.x * 3. + .6), cell = floor(p.x * 21.), h = fitSeed(vec2(cell + 30., 3.));
    float fir = meadow - .02 + (.06 + .07 * h) * (1. - 2.2 * abs(fract(p.x * 21.) - .5));
    c = mix(c, vec3(.03, .055, .035), smoothstep(.004, -.004, p.y - fir) * step(.4, h));
    c = mix(c, mix(vec3(.11, .16, .045), vec3(.4, .37, .12), clamp(cloud.x + .5 * p.x - .4 * p.y, 0., 1.)), smoothstep(.006, -.006, p.y - meadow));
    c = mix(c, mix(vec3(.035, .05, .025), vec3(.17, .15, .06), cloud.y), smoothstep(.008, -.008, p.y + .29 - .24 * p.x - .025 * sin(p.x * 11.)));
    return c * (.84 + .32 * cloud.y);
  }
  // An empty room with the day from its left: a chair by a laid table under a window, or a marble mantel with a glass over it.
  vec3 fitRoom(vec2 p, bool mantel, vec2 cloud) {
    float day = .25 + .75 * smoothstep(.5, -.4, p.x + .5 * (cloud.x - .5));
    vec3 c = mix(vec3(.12, .1, .065), mantel ? vec3(.38, .4, .33) : vec3(.42, .39, .24), day);
    vec3 boards = mix(vec3(.12, .05, .03), vec3(.4, .2, .095), day) * (.8 + .32 * step(.5, fract(p.x / (.75 - p.y) * 9.)));
    c = mix(c, boards, smoothstep(.004, -.004, p.y + .27));
    c = mix(c, vec3(.09, .06, .045), smoothstep(.004, -.004, abs(p.y + .25) - .02));
    if (mantel) {
      vec2 q = p - vec2(.03, 0.);
      vec3 marble = mix(vec3(.24, .22, .21), vec3(.66, .63, .55), day) * (.8 + .4 * cloud.y);
      c = mix(c, marble, fitRect(q + vec2(0., .18), vec2(.27, .15)));
      c = mix(c, vec3(.025, .02, .02), fitRect(q + vec2(0., .23), vec2(.17, .1)));
      c = mix(c, vec3(.5, .13, .03), .8 * fitOval(q + vec2(.01, .3), vec2(.06, .02)));
      c = mix(c, marble * .5, fitRect(q + vec2(0., .055), vec2(.28, .016)));
      c = mix(c, marble * 1.15, fitRect(q + vec2(0., .035), vec2(.32, .014)));
      c = mix(c, vec3(.42, .27, .08) * (.6 + .7 * day), fitRect(q - vec2(0., .21), vec2(.235, .215)));
      c = mix(c, mix(vec3(.2, .23, .2), vec3(.6, .6, .5), smoothstep(-.25, .3, .8 * q.x + q.y - .15 + .4 * (cloud.x - .5))), fitRect(q - vec2(0., .21), vec2(.205, .185)));
      c = mix(c, vec3(.06, .13, .24), fitOval(q - vec2(-.2, .025), vec2(.026, .05)));
      c = mix(c, mix(vec3(.55, .1, .06), vec3(.62, .5, .3), cloud.y), fitOval(q - vec2(-.2, .1) + .03 * (cloud - .5), vec2(.055, .045)));
    } else {
      vec2 q = p - vec2(-.21, .15);
      c = mix(c, vec3(.5, .47, .38), fitRect(q, vec2(.135, .215)));
      vec2 pane = abs(fract(q / vec2(.115, .13) + .5) - .5) * vec2(.115, .13);
      c = mix(c, mix(vec3(.4, .5, .3), vec3(.66, .72, .68), smoothstep(-.12, .06, q.y + .2 * (cloud.x - .5))), fitRect(q, vec2(.113, .193)) * step(.006, min(pane.x, pane.y)));
      c = mix(c, vec3(.4, .08, .05) * (.7 + .5 * abs(sin(p.x * 90.))), fitRect(q - vec2(.15 - .1 * max(0., q.y), -.02), vec2(.035, .26)));
      // The window's light on the floor, the table under its cloth with a jug and a bowl, and the chair beside it.
      c = mix(c, vec3(.62, .4, .2), .8 * fitRect(vec2(p.x + .06 + 1.1 * (p.y + .39), p.y + .385), vec2(.1, .06)));
      vec2 t = p - vec2(.2, -.1);
      vec3 linen = mix(vec3(.3, .27, .24), vec3(.68, .63, .5), day);
      c = mix(c, vec3(.07, .04, .025), fitRect(vec2(abs(t.x) - .13, t.y + .21), vec2(.012, .13)));
      c = mix(c, linen * (.62 + .3 * abs(sin(t.x * 47.))), fitRect(t + vec2(0., .06), vec2(.17, .065 + .012 * sin(t.x * 30.))));
      c = mix(c, linen * 1.1, fitRect(t, vec2(.18, .014)));
      c = mix(c, vec3(.1, .2, .3), max(fitOval(t - vec2(.06, .06), vec2(.034, .05)), fitRect(t - vec2(.06, .115), vec2(.014, .022))));
      c = mix(c, vec3(.6, .3, .06), fitOval(t - vec2(-.05, .035), vec2(.055, .025)));
      vec2 s = p - vec2(-.07, -.2);
      c = mix(c, vec3(.13, .06, .03), max(fitRect(vec2(abs(s.x) - .06, s.y + .09), vec2(.008, .1)), fitRect(s - vec2(-.06, .11), vec2(.008, .13))));
      c = mix(c, vec3(.13, .06, .03), max(fitRect(s - vec2(-.03, .2), vec2(.035, .016)), fitRect(s - vec2(-.03, .12), vec2(.035, .01))));
      c = mix(c, vec3(.5, .33, .12), fitRect(s, vec2(.075, .011)));
    }
    return c * (.84 + .32 * cloud.y);
  }
`;

const tapestry = /* glsl */ `
    // Yarn by yarn: what is drawn moves in steps of one warp, 4 mm.
    vec2 in2 = vLampA.zw - abs(vLampA.xy);
    float e = min(in2.x, in2.y);
    vec4 warp = fitGrainAt(vec2(.9, 14.), vec2(0.));
    vec4 f = fitGrainAt(vec2(3.7, 4.1), vec2(.2, .13));
    vec2 q = floor((vLampA.xy + .014 * (vec2(f.r, f.b) - .5)) / .004 + .5) * .004;
    // One is a supper at a long white table, the other a court: the pieces' tints tell them apart.
    bool supper = own.r > .17;
    float kind = supper ? 2. : 9.;
    vec4 g = fitGrainAt(vec2(.31, .37), vec2(kind * .17, kind * .29));
    vec4 b = fitGrainAt(vec2(1.05, 1.25), vec2(kind * .41, .3));
    const vec3 indigo = vec3(.045, .075, .11), green = vec3(.085, .125, .05), madder = vec3(.27, .05, .035), gold = vec3(.44, .3, .11), cream = vec3(.56, .47, .32);
    float near = 1. - smoothstep(.006, .03, pitch);
    // y is metres over the field's foot. Behind the heads a hall of gold columns, open between them to hills under a pale sky.
    float y = q.y + vLampA.w - .32;
    float bay = (fract(q.x / .94 + .5) - .5) * .94;
    vec3 sky = mix(cream * 1.05, vec3(.2, .3, .34), smoothstep(1.9, 2.75, y + .25 * (b.r - .5)));
    vec3 hills = mix(green * 1.5, vec3(.13, .22, .22), smoothstep(1.5, 2.1, y + .3 * (g.b - .5)));
    vec3 field = mix(hills, sky, smoothstep(-.02, .02, y - 1.92 - .42 * (g.r - .5) - .1 * (b.r - .5)));
    field = mix(field, green * (.5 + .9 * f.r), smoothstep(.56, .66, b.g + .5 * g.r) * smoothstep(2.25, 1.9, y));
    float arch = length(vec2(bay, max(0., y - 2.12)) / vec2(.36, .36));
    vec3 stone = mix(gold * .75, madder * .7, step(.5, fract(q.x * 5.3 + floor(y * 9.) * .5)) * step(y, 2.6)) * (.8 + .5 * f.r);
    field = mix(field, stone, smoothstep(.97, 1.03, arch));
    field = mix(field, gold * 1.15, smoothstep(.09, .05, abs(arch - 1.03)));
    float shaft = abs(abs(bay) - .47);
    field = mix(field, gold * (1.35 - 14. * abs(shaft - .02)) * (.75 + .25 * step(.4, fract(y * 7. + bay * 9.))), step(shaft, .058) * step(y, 2.12));
    // A cloth of honour in the middle.
    float cloth = abs(q.x) - .4;
    vec2 leafed = vec2(abs(fract(q.x / .16) - .5), fract(y / .2 + .5 * floor(q.x / .16)) - .5);
    vec3 honour = mix(madder * 1.15, gold, smoothstep(.2, .16, length(leafed * vec2(1.2, 1.))) * near);
    honour = mix(honour, gold * 1.2, smoothstep(.05, .035, abs(cloth + .025)) + step(2.38, y) * (.6 + .4 * step(.5, fract(q.x * 26.))));
    field = mix(field, honour, step(cloth, 0.) * step(y, 2.5));
    // The ground: dark leaves and small flowers.
    vec2 plot = q * 9.;
    float flower = length(fract(plot) - .5 - .5 * (vec2(fitSeed(floor(plot)), fitSeed(floor(plot) + 5.)) - .5));
    vec3 ground = mix(indigo * .8, green * 1.1, smoothstep(.4, .65, b.g + .5 * f.r));
    ground = mix(ground, mix(cream, madder * 1.5, step(.55, fitSeed(floor(plot) + 9.))), smoothstep(.2, .13, flower) * step(.04, flower) * near);
    field = mix(field, ground, smoothstep(.02, -.02, y - 1.05));
    vec4 behind = fitCrowd(vec2(q.x, y - (supper ? .72 : .66)), 1.22, supper ? .37 : .41, kind, pitch);
    field = mix(field, behind.rgb * .92, behind.a);
    if (supper) {
      float glory = length(vec2(q.x, y - 1.78));
      field = mix(field, gold * 1.4, smoothstep(.17, .16, glory) * smoothstep(.115, .125, glory));
      // The cloth falls in folds over the table's edge; loaves and cups stand on it.
      vec3 linen = cream * (y > .98 ? 1.2 : .72 + .5 * abs(sin(q.x * 13. + 2. * sin(q.x * 3.))));
      vec2 dish = vec2((fract(q.x / .31) - .5) * .31, y - 1.055);
      linen = mix(linen, fitSeed(vec2(floor(q.x / .31), 4.)) > .5 ? gold * 1.1 : madder, smoothstep(1.1, .9, length(dish / vec2(.075, .022))));
      field = mix(field, linen, step(.52, y) * step(y, 1.12) * step(abs(q.x), vLampA.z - .42));
    }
    vec4 before = fitCrowd(vec2(q.x + .2, y - .06), supper ? 1.02 : 1.24, supper ? .84 : .56, kind + 5., pitch);
    field = mix(field, before.rgb, before.a);
    // The border: fruit, flowers and leaves on a dark ground between gold lines, and the blue selvage.
    vec2 r = in2.x < in2.y ? vec2(q.y, e) : vec2(q.x, e);
    float k = floor(r.x / .2), h = fitSeed(vec2(k, 9.));
    vec2 c = vec2(r.x - (k + .5) * .2, r.y - .155 - .03 * (h - .5));
    float l = length(c), a = atan(c.y, c.x);
    vec3 edge = mix(indigo * .75, green * 1.5, smoothstep(.02, .0, abs(c.y - .045 * sin(r.x * 31.4)) - .012 - .018 * step(.35, abs(fract(r.x / .05) - .5))));
    vec3 bloom = h < .4 ? madder * 1.5 : h < .7 ? cream * 1.05 : gold * 1.2;
    edge = mix(edge, bloom * (.75 + .5 * near * step(.0, sin(5. * a + 40. * l))), smoothstep(.004, -.004, l - .058 - .01 * cos(5. * a)));
    edge = mix(edge, h < .7 ? gold : madder, smoothstep(.02, .016, l));
    vec3 yarn = e < .3 ? edge : field;
    yarn = mix(yarn, gold * 1.2, step(abs(e - .305), .011) + step(abs(e - .035), .007));
    yarn = mix(yarn, indigo * .6, step(e, .022));
    tone = yarn / own * (.62 + .5 * warp.r + .24 * f.r);
    fitRough = .95;
`;

const maiolica = /* glsl */ `
    const vec3 tin = vec3(.66, .63, .54), blue = vec3(.045, .095, .27), ochre = vec3(.6, .33, .05), green = vec3(.13, .24, .1), rust = vec3(.46, .15, .035);
    float pick = fitSeed(own.rg * 91. + 3.), other = fitSeed(own.gb * 57. + 9.);
    vec4 g = fitGrainAt(1.9, vec2(pick, other));
    vec4 fine = fitGrainAt(5.3, vec2(other, pick));
    float near = 1. - smoothstep(.02, .09, pitch);
    vec3 glaze;
    if (seed < .5) {
      float r = length(w) * 2., a = atan(w.y, w.x);
      // The rim: a ring of scrolls or rays between two lines. The well: a landscape with figures, a shield, or rays from a rosette.
      float n = pick < .5 ? 12. : 9.;
      float swag = sin(n * a + 5. * sin(r * 17.)) * sin(r * 21.);
      vec3 rim = mix(other < .5 ? blue * 1.3 : tin, other < .5 ? tin : pick < .5 ? blue : rust, smoothstep(-.1, .25, swag * near + .1 * (g.r - .5)));
      rim = mix(rim, ochre, smoothstep(.55, .75, swag) * near);
      // Blue hills and a green slope under a sky that yellows toward them, a tree or a tower, and two or three figures before it.
      float soft = max(.006, pitch);
      vec3 scene = mix(vec3(.66, .55, .3), blue * 2.7, smoothstep(.02, .3, w.y + .05 * (g.r - .5)));
      scene = mix(scene, blue * 1.5 + .06, smoothstep(soft, -soft, w.y - .1 - .05 * sin(w.x * 13. + 6. * pick)));
      vec2 post = vec2(w.x - (other > .5 ? .21 : -.2), w.y - .05);
      scene = mix(scene, mix(ochre * .9, tin, .5), smoothstep(soft, -soft, max(abs(post.x) - .034, abs(post.y) - .15)) * step(.5, pick));
      scene = mix(scene, green * .75, smoothstep(1. + 9. * soft, 1. - 9. * soft, length((post - vec2(0., .1)) / vec2(.095, .085))) * step(pick, .5));
      float slope = w.y + .03 - .045 * sin(w.x * 8. + 9. * other);
      scene = mix(scene, mix(green * 1.5, ochre * .85, smoothstep(.0, -.2, slope + .12 * (g.r - .5))) * (.85 + .3 * fine.r), smoothstep(soft, -soft, slope));
      for (float k = 0.; k < 3.; k++) {
        float h = fitSeed(vec2(k + 3., 90. * pick)), o = fitSeed(vec2(90. * other, k + 5.));
        if (k > 1.5 && other < .4) continue;
        vec4 one = fitRobed((w - vec2((k - 1.) * .19 + .06 * (h - .5), -.27 + .05 * o)) / .4, h, o, max(.015, pitch * 2.5), .7 * near);
        scene = mix(scene, one.rgb * 1.3, one.a);
      }
      float rays = sin(8. * a) * sin(r * 26.);
      vec3 plain = mix(tin, blue, smoothstep(0., .3, rays));
      plain = mix(plain, ochre, smoothstep(.2, .15, r) + smoothstep(.05, .0, abs(r - .42)));
      glaze = r > .66 ? rim : pick > .3 ? scene : plain;
      glaze = mix(glaze, ochre, smoothstep(.02, .008, abs(r - .66)) + smoothstep(.95, .98, r));
      if (own.r > .56) {
        // A plate of clear glass, cut with rings and short rays, its rim gilt.
        float cut = smoothstep(.3, .08, abs(sin((r > .62 ? 20. : 9.) * a))) * step(.28, r) * step(abs(r - .62), .3) * .32;
        glaze = vec3(.6, .59, .54) * (1. - near * max(cut, .4 * smoothstep(.024, .01, min(abs(r - .62), abs(r - .26)))));
        glaze = mix(glaze, vec3(.79, .48, .16), smoothstep(.93, .95, r));
      }
    } else {
      float bands = abs(fract(w.y * 5.) - .5);
      float curl = sin(w.x * 7. + 3. * sin(w.y * 31.)) * sin(w.y * 31.4);
      glaze = mix(tin, mix(blue, other < .5 ? green : rust, step(.5, fract(floor(w.y * 5.) * .5))), smoothstep(.1, .3, curl) * near);
      glaze = mix(glaze, ochre, smoothstep(.46, .48, bands));
    }
    tone = glaze / own * (1. + .22 * (fine.b - .5));
    fitRough = .2;
`;

const card = /* glsl */ `
    if (seed > 2.5) {
      // The sign over the court: the wing's name in grey capitals, the second line smaller. Where a stroke is thinner than a pixel it takes its share of it.
      bool small = w.y < -.07;
      float tall = small ? .115 : .19, d = 9.;
      vec2 at = vec2(w.x, w.y - (small ? -.25 : .02)) / tall;
      if (small) {
        ${lettered('COLLECTION', 0.42)}
      } else {
        ${lettered('ROBERT LEHMAN', 0.32)}
      }
      float soft = max(.008, .6 * foot.x / tall), ink = smoothstep(.055 + soft, .055 - soft, d) * min(1., .13 / soft);
      tone = vec3(1.) - ink * vec3(.66, .62, .6);
    } else {
      // A heading and lines of text in short grey words, flat grey where a pixel holds a whole line.
      vec2 reach = seed < .5 ? vec2(.155, .1) : seed < 1.5 ? vec2(.31, .43) : vec2(.4, .5);
      float line = seed < .5 ? .0165 : .029;
      vec2 q = vec2(w.x + reach.x * .82, reach.y * .8 - w.y) / line;
      float row = floor(q.y);
      bool heading = row < 2.;
      float word = fitSeed(vec2(floor(q.x * .62 + 3.1 * sin(row * 5.)), row + 17. * seed));
      float extent = mod(row, 7.) > 5.5 ? .8 : 1.64;
      float held = step(0., q.x) * step(0., q.y) * step(q.x * line, reach.x * (heading ? 1.05 : extent)) * step(q.y * line, reach.y * 1.6);
      float ink = heading ? smoothstep(.3, .36, abs(fract(q.y * .5) - .5)) : 1. - smoothstep(.2, .27, abs(fract(q.y) - .5));
      ink = heading ? 1. - ink : ink * step(.16, word);
      tone = vec3(1. - held * mix(.2, .62 * ink, 1. - smoothstep(.25, .8, foot.y / line)));
    }
    fitRough = .8;
`;

const canvas = /* glsl */ `
    float pick = fitSeed(own.rg * 71. + 2.), other = fitSeed(own.gb * 43. + 5.);
    // The form is a middle grey, so own is half the instance's tint.
    if (own.r > .47) {
      // A shore or a figure, as the tint's green says, each of two kinds, as its blue does. Broad strokes, or dots of colours that lie side by side.
      vec4 smear = fitGrainAt(vec2(2.3, 5.1), vec2(other)), cloud = fitGrainAt(.8, vec2(pick, .4)), hair = fitGrainAt(vec2(9., 31.), vec2(.3));
      bool shore = own.g > .25, first = own.b > .25;
      vec2 at = w + .007 * (vec2(smear.r, smear.b) - .5) + (shore ? .012 : .014) * (vec2(cloud.b, cloud.r) - .5);
      // The figures' canvases are a fifth less wide than high.
      vec3 paint = shore ? fitShore(at, !first, cloud.rb) : first ? fitSoldier(vec2(at.x * .8, at.y), cloud.rb) : fitWoman(vec2(at.x * .84, at.y), cloud.rb);
      if (shore && !first) {
        // Three layers of dots, each of one colour near the picture's own there.
        float close = 1. - smoothstep(.25, .8, pitch * 88.);
        for (float k = 0.; k < 3.; k++) {
          float a = .4 + 1.1 * k, ca = cos(a), sa = sin(a);
          vec2 m = w * vec2(1.25, 1.) * 88., u = vec2(ca * m.x - sa * m.y, sa * m.x + ca * m.y) + 17.3 * k, id = floor(u);
          float n = fitSeed(id + 3. + k), o = fitSeed(id + 19. + k);
          vec2 mid = id + .5 + .3 * (vec2(n, o) - .5), v = mid - 17.3 * k;
          vec3 one = fitShore(vec2(ca * v.x + sa * v.y, ca * v.y - sa * v.x) / 88. / vec2(1.25, 1.), true, cloud.rb);
          one *= n < .25 ? vec3(.6, .9, 1.55) : n < .5 ? vec3(1.5, .95, .6) : n < .7 ? vec3(1.25, 1.25, .75) : vec3(1.08);
          paint = mix(paint, one, close * smoothstep(.45, .36, length(u - mid)));
        }
      }
      tone = paint * (.86 + .28 * hair.r) / own;
      relief = .0006 * hair.r;
    } else {
      // A mountain, a mantel, or a room and its mirror image, by the tint's green and blue.
      vec4 smear = fitGrainAt(vec2(2.1, 4.3), vec2(other)), hair = fitGrainAt(vec2(7., 23.), vec2(.3));
      vec2 cloud = vec2(fitGrainAt(.8, vec2(pick, .4)).r, fitGrainAt(1.3, vec2(.7, other)).r);
      vec2 at = w + .007 * (smear.r - .5) + .01 * (cloud - .5);
      vec3 paint = own.g > .4 ? fitPeaks(vec2(at.x * 1.47, at.y), cloud) : fitRoom(vec2(at.x * (own.b > .2 ? .86 : -.81), at.y), own.g > .22, cloud);
      tone = paint * (.84 + .32 * hair.r) / own;
      relief = .0008 * hair.r;
    }
    fitRough = .6;
`;

const branch = (code: number, body: string): string => `  } else if (code == ${String(code)}) {${body}`;

/** The shader's branches for these finishes, in lehman-surface.ts's chain. */
export const painted = [branch(FINISH.tapestry, tapestry), branch(FINISH.maiolica, maiolica), branch(FINISH.card, card), branch(FINISH.canvas, canvas)].join('');
