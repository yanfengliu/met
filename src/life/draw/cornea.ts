/** The wet eye and its lids. Local positions and pixel footprints are in millimetres.
 * The lids follow the blink and gaze. Rotate the iris into the same gaze frame as ./eyes.ts,
 * then look through a shallow dome. The brightest part of the room is known only after lighting.
 */
import { glsl } from './glsl.js';

export const LASHES = glsl`
        // The sheet holds the average colour of the lashes. Resolve the roots and
        // small tapered groups as soon as the camera can separate them.
        float mm = max(.11, 960. * pixel);
        float root = there * min(1., .94 / mm) * (1. - smoothstep(2.4, 5., mm));
        float end = smoothstep(-.92, .42, u);
        float upperEdge = root * (1. - smoothstep(.065, .38 + min(2.4, .7 * mm), abs(past - .11)));
        float lash = (.49 + .44 * end) * upperEdge;
        float tucked = there * min(1., 2.8 / mm) * exp(-fold * fold * 2.3) * (1. - .74 * down);
        gOpen *= 1. - .43 * lash - .24 * tucked;
        if (mm < 1.8 && abs(place.y) < 16.) {
          // The tips fan out toward the temple. Each side has its own spacing.
          float fan = past * (.53 + .68 * u + .09 * past);
          float seed = float(person) + .37 * sign(vRest.x);
          float tuft = grainAt(vec3((place.x - fan) * .83, .17 * past, seed));
          float tip = smoothstep(.49, .86, tuft) * (1. - smoothstep(.35, 1.08, mm));
          float flick = tip * smoothstep(0., .48, past) * (1. - smoothstep(.4, 1.4 + end, past));
          lash = max(lash, there * (.39 + .49 * end) * flick);
          // The upper lid turns under at the edge. The exposed shelf of the lower
          // lid catches the light just above the much sparser lower lashes.
          float margin = rim - place.y;
          float resolvedRim = 1. - smoothstep(.8, 1.8, mm);
          float nearRim = root * resolvedRim * smoothstep(.2, 1.6, lid - rim);
          float shelf = nearRim * (1. - smoothstep(.18, .67 + .33 * mm, abs(margin - .47)));
          float fringe = grainAt(vec3(.67 * (place.x - (.42 + .37 * u) * margin), .2 * margin, seed + 7.));
          float tipBelow = smoothstep(.56, .91, fringe) * smoothstep(.63, 1.13, margin) * (1. - smoothstep(1.08, 2.16, margin));
          lash = max(lash, nearRim * .44 * end * tipBelow);
          tint.g = mix(tint.g, .87, .49 * shelf);
          // Round the skin between lash and fold. The outer fold disappears
          // into the socket while the lower rim turns up to meet the globe.
          float roll = .91 * (past - 1.36 - .22 * u);
          gFacing.y += nearRim * .39 * roll * exp(-roll * roll) + .28 * shelf;
          gFacing.y -= resolvedRim * (.22 * upperEdge + .46 * tucked * fold);
          gOpen *= 1. - nearRim * (.08 + .21 * end) * exp(-3.6 * (margin - 1.21) * (margin - 1.21));
        }
        tint.r = max(tint.r, lash * (.82 + .18 * shut));
`;

export const IRIS = glsl`
      float fine = max(.12, 535. * pixel);
      float below = lid - place.y, depth = place.y - rim;
      float within = smoothstep(.5 - lidFilter, .5 + lidFilter, tint.b);
      float open = within * smoothstep(-fine, fine, below) * smoothstep(0., 1.2, lid - rim);
      float corner = smoothstep(6.5, 14., abs(place.x));
      float light = smoothstep(.05, 3.35, below);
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
      float pupil = 1. - smoothstep(2.02 - fine, 2.17 + fine, r);
      float sclera = smoothstep(5.46 - fine, 6.06 + fine, r);
      float rimLight = 1. - smoothstep(4.55 - fine, 5.38 + fine, r + .27 * threads * detail);
      float cup = rimLight * (1. - pupil) * (.18 + .82 * smoothstep(-2.8, 2.8, -at.y));
      vec3 iris = eyes.rgb * (1.16 + (.91 * rings + .72 * threads) * detail);
      iris = mix(iris, iris * vec3(1.08, .77, .5) + vec3(.029, .011, .003), .66 * inner);
      iris *= .29 + rimLight * .75 + 1.32 * cup;
      vec3 ball = mix(iris, vec3(.0016, .0012, .0011), pupil);
      // The fold beside the tear duct curves around the inner corner.
      float nose = place.x + .09 * (place.y + .8) * (place.y + .8);
      float duct = 1. - smoothstep(-11.3 - fine, -9.45 + fine, nose);
      vec3 white = mix(vec3(.54, .522, .487), vec3(.345, .269, .244), corner);
      white = mix(white, vec3(.36, .127, .111), .92 * duct);
      ball = mix(ball, white, sclera);
      float contact = 1. - smoothstep(.06, .62 + fine, depth);
      float shadow = 1. - smoothstep(.1, .69 + fine, below);
      c = mix(c, ball * (.37 + .63 * light) * (1. - .29 * contact - .31 * shadow), open);
      // Turn the convex cornea back into the head frame. Blend it into the
      // flatter white away from the iris. Keep all of it behind the moving lid.
      vec2 slope = plane / 7.9;
      float high = sqrt(max(.04, 1. - dot(slope, slope)));
      float lean = dot(slope, axis.xy);
      vec3 dome = vec3(slope + axis.xy * (high - lean / (1. + axis.z)), axis.z * high - lean);
      vec3 globe = normalize(vec3(p * vec2(.077, .081), 1.));
      globe = mix(dome, globe, smoothstep(4.5, 6.65, length(plane)));
      gFacing = mix(gFacing, globe, open);
      gOpen = mix(gOpen, vShade * (.73 + .24 * light - .15 * corner), open);
      gRough = mix(gRough, .155, open);
      gFlesh *= 1. - open;
      gWet = open;
      gBelowLid = below;
      gEyeScatter = open * (.52 * sclera + .62 * cup);
      // A narrow meniscus rests above the lower lid. The little mound in the
      // inner corner reflects a second, much shorter sliver.
      float line = 1. - smoothstep(.04, .19 + fine, abs(depth - .31 - .11 * duct));
      float bead = duct * (1. - smoothstep(.11, .62 + fine, abs(place.y + .5)));
      float ribbon = line * (1. - smoothstep(4., 12., place.x)) * (.69 + .31 * sin(1.1 * p.x + 2. * side));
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
      vec2 patchAt = halfWay.xy / max(length(halfWay), .01) * vec2(7.25, mix(2.9, 3.68, nearby.w));
      vec2 delta = gDome.xy - patchAt;
      delta.y -= .14 * delta.x * patchAt.x - .085 * delta.x * delta.x;
      float halfPixel = gDome.z;
      float span = max(abs(delta.x) * mix(.5, .68, nearby.w), abs(delta.y) * 1.33);
      float pane = 1. - smoothstep(.54 - halfPixel, 1.01 + halfPixel, span);
      float glow = 1. - smoothstep(.68, 2.64 + halfPixel, length(delta * vec2(.72, 1.62)));
      float share = 1. / (1. + .77 * halfPixel * halfPixel);
      float wet = gWet * share * smoothstep(-.14, .48, halfWay.z);
      float shine = .17 * gGlint + wet * (mix(.27, .49, nearby.w) * pane * share + .018 * glow);
      reflectedLight.indirectSpecular += shine * fieldToward(sky);
    }
`;
