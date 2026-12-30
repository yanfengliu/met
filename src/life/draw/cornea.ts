/** The wet eye and its lids. Local positions and pixel footprints are in millimetres.
 * The lids follow the blink and gaze. Rotate the iris into the same gaze frame as ./eyes.ts,
 * then look through a shallow dome. The brightest part of the room is known only after lighting.
 */
import { glsl } from './glsl.js';

export const LASHES = glsl`
        // Root width, taper and spacing are all in millimetres. A line
        // around the entire opening made the eye look outlined in ink.
        float mm = max(.103, 830. * pixel);
        float end = smoothstep(-.93, .53, u);
        float root = there * min(1., .88 / mm) * (1. - smoothstep(2., 5., mm));
        float lashLine = root * (1. - smoothstep(.045, .224 + min(2.2, .65 * mm), abs(past - .086)));
        float lash = (.31 + .37 * end) * lashLine;
        float hood = (1. - smoothstep(.67, 1.09, abs(u))) * (.58 + .42 * end);
        float tucked = hood * (1. - .38 * shape.w) * min(1., 2.8 / mm) * exp(-fold * fold * 3.1) * (1. - .77 * down);
        gOpen *= 1. - .27 * lash - .29 * tucked;
        if (mm < 1.8 && abs(place.y) < 16.) {
          // Adjacent lashes grow in small bunches. Trace these back to
          // the moving edge, fanning outward more at the outer corner.
          float seed = float(person) + 1.35 * sign(vRest.x);
          float tips = 1. - smoothstep(.32, 1.18, mm);
          float line = place.x - past * (.31 + .64 * u + .137 * past);
          float group = grainAt(vec3(line * .52, .15 * past, seed));
          float lane = .916 * line + .42 * group + seed;
          vec2 salt = fract(sin(floor(lane) * vec2(7.91, 13.24) + seed) * 3251.39);
          float t = clamp(past / (1.05 + 1.66 * end + 1.45 * salt.x), 0., 1.);
          float drift = (salt.y - .5) * (.52 - .37 * t);
          float gap = abs(fract(lane) - .5 - drift);
          float width = (.125 + .066 * group) * (1. - .61 * t);
          float fibre = (1. - smoothstep(max(0., width - .46 * mm), width + .46 * mm, gap)) * min(1., .306 / mm);
          float tip = smoothstep(.01, .175, t) * (1. - smoothstep(.46, 1., t));
          lash = max(lash, tips * tip * (.19 + .75 * end) * fibre * there);
          // A thin rounded shelf at the lower lid. Break it into warm
          // skin, dark roots and visible tips, thinning toward the duct.
          float margin = rim - place.y;
          float resolvedRim = 1. - smoothstep(.8, 1.8, mm);
          float nearRim = root * resolvedRim * smoothstep(.2, 1.6, lid - rim);
          float shelf = nearRim * (1. - smoothstep(.12, .57 + .35 * mm, abs(margin - .38)));
          float curl = place.x - (.24 + .47 * u + .047 * margin) * margin;
          float locks = grainAt(vec3(.73 * curl, .13 * margin, seed + 7.));
          float row = .89 * curl + .81 * locks;
          float strand = fract(sin(floor(row) * 7.63 + seed + .037) * 471.83);
          float along = (margin - .58) / (1.21 + .95 * locks + 1.12 * strand);
          float below = smoothstep(-.085, .17, along) * (1. - smoothstep(.43, 1., along));
          float slip = abs(fract(row) - .3 - .33 * strand);
          float tipBelow = (1. - smoothstep(.04, .186 + .42 * mm, slip)) * min(1., .292 / mm);
          lash = max(lash, nearRim * (.081 + .91 * end) * below * (.143 * locks + tipBelow * tips));
          tint.g = mix(tint.g, .89, .57 * shelf);
          // Round the skin between lash and fold. The outer fold disappears
          // into the socket while the lower rim turns up to meet the globe.
          float roll = .84 * (past - 1.51 - .185 * u);
          gFacing.y += nearRim * .31 * roll * exp(-roll * roll) + .13 * shelf;
          gFacing.y -= resolvedRim * (.15 * lashLine + .45 * tucked * fold);
          gOpen *= 1. - nearRim * (.074 + .21 * end) * exp(-3.6 * (margin - 1.14) * (margin - 1.14));
        }
        tint.r = max(tint.r, lash * (.87 + .13 * shut));
`;

export const IRIS = glsl`
      float fine = max(.107, 518. * pixel);
      float below = lid - place.y, depth = place.y - rim;
      float within = smoothstep(.5 - lidFilter, .5 + lidFilter, tint.b);
      // Keep the moving surfaces level with one another. At arm's
      // length the edge is more precise than a bilinear atlas sample.
      float threshold = 1. - smoothstep(.36, .91, fine);
      float aperture = smoothstep(-fine, fine, min(below, depth));
      float open = mix(within * smoothstep(-fine, fine, below), aperture, threshold)
        * smoothstep(0., 1.2, lid - rim);
      float corner = smoothstep(4.31, 13.94, abs(place.x));
      float light = smoothstep(-.49, 4.32, below);
      float detail = 1. - smoothstep(.34, 1.4, fine);
      // The centre lives on the same 12 mm sphere as the simulated sight line.
      // Undo the foreshortening of a tilted disc before measuring iris radii.
      float side = sign(vRest.x);
      vec2 p = vec2(place.x * side, place.y);
      vec2 turn = vLive.xy - vec2(side * mood.x, 0.);
      vec3 axis = vec3(turn, sqrt(max(1., 144. - dot(turn, turn)))) / 12.;
      vec2 offset = p - turn;
      vec2 plane = offset + axis.xy * (dot(offset, axis.xy) / (axis.z * (1. + axis.z)));
      // Undo pose and nonuniform head scale, then turn the view into the eye's
      // frame. Refract through a shallow cap, deepest over the pupil. The outer
      // boundary stays fixed even as the viewer walks past the face.
      vec3 ray = normalize(faceNormal(transpose(vTurn), (vec4(vViewPosition, 0.) * viewMatrix).xyz));
      vec2 across = ray.xy - axis.xy * (ray.z + dot(ray.xy, axis.xy) / (1. + axis.z));
      vec2 through = .749 * across;
      float sag = 2.24 * max(0., 1. - dot(plane, plane) / 33.64);
      vec2 at = plane - through * (sag * inversesqrt(max(.4, 1. - dot(through, through))));
      float r = length(at);
      // Vary fibre spacing as well as brightness. A dark outer ring encloses the
      // pigment, with a scalloped amber collarette and a shadow beneath the lid.
      vec3 spokes = vec3(at / max(.55, r), .157 * r + float(person) + .27 * side);
      float rings = grainAt(spokes * vec3(9., 9., .47)) - .5;
      float threads = grainAt(spokes * vec3(21., 21., .85) + rings) - .5;
      float inner = 1. - smoothstep(2.4 - fine, 3.55 + fine, r + .94 * rings * detail);
      // The pupil varies a little with the visitor. All gaze centres
      // come from the pose, including on a face seen through spectacles.
      float size = 2.12 + .3 * fract(.613 * float(person));
      float pupil = 1. - smoothstep(size - fine, size + fine, r);
      float sclera = smoothstep(5.49 - fine, 6.57 + fine, r + .061 * rings * detail);
      float rimLight = 1. - smoothstep(4.76 - fine, 5.68 + fine, r + .37 * threads * detail);
      float cup = rimLight * (1. - pupil) * (.18 + .82 * smoothstep(-2.8, 2.8, -at.y));
      vec3 iris = eyes.rgb * (1.16 + (.91 * rings + .72 * threads) * detail);
      iris = mix(iris, iris * vec3(1.08, .77, .5) + vec3(.029, .011, .003), .66 * inner);
      iris *= .32 + rimLight * .84 + 1.04 * cup;
      vec3 ball = mix(iris, vec3(.0016, .0012, .0011), pupil);
      // The fold beside the tear duct curves around the inner corner.
      float nose = place.x + .09 * (place.y + .8) * (place.y + .8);
      float duct = 1. - smoothstep(-11.3 - fine, -9.45 + fine, nose);
      // A warm, transparent wedge of tissue at the tear duct. Let
      // fine vessels approach the iris from both corners.
      float tissue = smoothstep(7.7, 13.94, abs(place.x));
      float wave = .39 * (grainAt(vec3(.58 * place, 4.73 * side)) - .5);
      float vessels = grainAt(vec3(.26 * p.x, 1.48 * (p.y + wave) - .27 * abs(p.x), float(person)));
      float vein = .223 * tissue * detail * smoothstep(.53, .83, vessels);
      // Fine blood vessels are most visible where the lid presses on
      // the white. The socket admits less sky there.
      float border = 1. - smoothstep(.04, 2.74 + fine, min(depth, below));
      vec3 white = mix(vec3(.451, .414, .378), vec3(.291, .155, .123), .78 * corner);
      white *= 1. - vec3(.055, .207, .24) * border;
      white *= 1. - vein * vec3(.18, 1., .82);
      white = mix(white, vec3(.322, .099, .085), .9 * duct);
      ball = mix(ball, white, sclera);
      float contact = 1. - smoothstep(.04, 1.21 + fine, depth);
      float shadow = 1. - smoothstep(-.04, 1.1 + fine, below);
      c = mix(c, ball * (.506 + .494 * light) * (1. - .29 * contact - .32 * shadow), open);
      // Turn the convex cornea back into the head frame. Blend it into the
      // flatter white away from the iris. Keep all of it behind the moving lid.
      vec2 slope = plane / 7.9;
      float high = sqrt(max(.04, 1. - dot(slope, slope)));
      float lean = dot(slope, axis.xy);
      vec3 dome = vec3(slope + axis.xy * (high - lean / (1. + axis.z)), axis.z * high - lean);
      vec3 globe = normalize(vec3(p * vec2(.085, .081), 1.));
      // The white rolls into the corners without a second hard rim.
      globe = normalize(mix(globe, gFacing, .48 * corner));
      globe = mix(dome, globe, smoothstep(4.5, 6.65, length(plane)));
      gFacing = mix(gFacing, globe, open);
      gOpen = mix(gOpen, vShade * (.75 + .23 * light - .202 * corner), open);
      gRough = mix(gRough, .155, open);
      gHairy *= 1. - open;
      gFlesh *= 1. - open;
      gWet = open;
      gBelowLid = below;
      gEyeScatter = open * (.52 * sclera + .62 * cup);
      // A narrow meniscus rests above the lower lid. The little mound in the
      // inner corner reflects a second, much shorter sliver.
      float line = 1. - smoothstep(.04, .19 + fine, abs(depth - .31 - .11 * duct));
      float bead = duct * (1. - smoothstep(.11, .62 + fine, abs(place.y + .5)));
      float ribbon = line * (1. - smoothstep(6., 13., place.x)) * (.24 + .76 * smoothstep(.21, .75, vessels));
      gGlint = open * detail * max(ribbon, bead) * .27 / (.27 + fine);
      gDome = vec3(plane + 6.1 * axis.xy, fine);
`;

export const DOME = glsl`
    if (gWet > .001) {
      vec3 sky = normalize(fieldLean[1] + vec3(0., 1e-4, 0.));
      vec3 view = (vec4(geometryViewDir, 0.) * viewMatrix).xyz;
      // Outside, a broad stretch of open sky reflects even if the brightest
      // patch lies behind the brow. Inside, follow the room light more closely.
      vec3 light = mix(.28 * sky + vec3(0., .72, 0.), sky, nearby.w);
      vec3 halfWay = (view + light) * vTurn;
      // The eye sees a broad, dim reflection of the room around a sharper
      // skylight. The lid clips both as it descends. Retain only the broad patch
      // once the bright centre is smaller than a pixel.
      vec2 patchAt = halfWay.xy / max(length(halfWay), .01) * vec2(7.25, mix(3.35, 3.93, nearby.w));
      vec2 delta = gDome.xy - patchAt;
      delta.y -= .14 * delta.x * patchAt.x - .085 * delta.x * delta.x;
      float halfPixel = gDome.z;
      vec2 shape = abs(delta) * vec2(mix(.93, 1.04, nearby.w), .96);
      float span = mix(max(shape.x, shape.y), length(shape), .47);
      float pane = 1. - smoothstep(.32 - halfPixel, 1.04 + halfPixel, span);
      // The small highlight follows the brighter edge of the sky,
      // even across the edge of the pupil.
      vec2 arch = delta + vec2(1.08 + .14 * delta.y, .46);
      float arc = 1. - smoothstep(.13 - halfPixel, .46 + halfPixel, length(arch * vec2(.86, 1.31)));
      pane = max(pane, .57 * arc);
      float glow = 1. - smoothstep(.76, 2.59 + halfPixel, length(delta * vec2(.75, 1.18)));
      float share = 1. / (1. + .77 * halfPixel * halfPixel);
      float wet = gWet * share * smoothstep(-.14, .48, halfWay.z);
      float shine = .305 * gGlint + wet * (mix(1.29, 1.56, nearby.w) * pane * share + .084 * glow);
      // Use the same incoming direction for all three channels. The
      // nearby walls give a little more colour to the wider reflection.
      vec3 source = fieldToward(sky);
      reflectedLight.indirectSpecular += shine * mix(source, vec3(dot(source, vec3(.213, .715, .072))), .33 * pane);
    }
`;
