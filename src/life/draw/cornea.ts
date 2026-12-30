/** The wet eye and its lids. Local positions and pixel footprints are in millimetres.
 * The eyelids travel with the gaze and the blink. The image on the cornea also moves with the viewer.
 * The brightest side of the room is only known after the light probes have been sampled.
 */
import { glsl } from './glsl.js';

export const LASHES = glsl`
        // Individual tips fan out from a continuous root. Fade them before a pixel spans a whole group.
        float mm = max(.11, 960. * pixel);
        float stroke = place.x - past * (.61 + .58 * u);
        float tuft = grainAt(vec3(stroke * .65, .22 * past, float(person)));
        float tip = smoothstep(.36, .77, tuft) * (1. - smoothstep(.39, .98, mm));
        // A subpixel root covers only part of a pixel. Bound its reach and let
        // the filtered tint sheet take over before it spreads onto the cheek.
        float root = min(1., .94 / mm) * (1. - smoothstep(2.4, 5., mm));
        float upperEdge = root * (1. - smoothstep(.07, .42 + min(2.4, mm), abs(past - .19)));
        float end = smoothstep(-.92, .42, u);
        float flick = tip * smoothstep(.0, .48, past) * (1. - smoothstep(.4, 1.7 + end, past));
        float dark = max(upperEdge * .86, flick * .67);
        float lash = there * root * (.61 + .27 * end) * exp(-past * past * 1.6);
        tint.r = max(tint.r, max(lash, there * dark) * (.54 + .46 * shut));
        gOpen *= 1. - there * (.167 * min(1., 2.8 / mm) * exp(-fold * fold * 1.6) * (1. - .74 * down) + .231 * upperEdge);
`;

export const IRIS = glsl`
      float inward = mood.x;
      vec2 at = vec2((place.x + inward) * sign(vRest.x), place.y) - vLive.xy;
      // Pupil, collarette and outer rim lie on a disc just under the wet dome.
      // Average the finest streaks as the diameter falls below twelve pixels.
      float r = length(at), fine = max(.19, 580. * pixel);
      float within = smoothstep(.5 - lidFilter, .5 + lidFilter, tint.b);
      float open = within * (1. - smoothstep(lid - fine, lid + fine, place.y)) * smoothstep(0., 1.2, lid - rim);
      float corner = smoothstep(7., 15., abs(place.x)), duct = 1. - smoothstep(-12., -8., place.x);
      float depth = place.y - rim, below = lid - place.y;
      float light = smoothstep(-.3, 3.6, below);
      float detail = 1. - smoothstep(.34, 1.4, fine);
      // Radial fibres meet a scalloped amber ring around the pupil, behind a darker limbus.
      vec3 spokes = vec3(at / max(.55, r), .157 * r + float(person));
      float rings = grainAt(spokes * vec3(9., 9., .47)) - .5;
      float threads = grainAt(spokes * vec3(21., 21., .85)) - .5;
      float inner = 1. - smoothstep(2.4 - fine, 3.55 + fine, r + .72 * rings * detail);
      float pupil = 1. - smoothstep(1.86 - fine, 2.13 + fine, r);
      float sclera = smoothstep(5.53 - fine, 6.08 + fine, r);
      float rimLight = 1. - smoothstep(4.68 - fine, 5.52 + fine, r);
      float cup = rimLight * (1. - pupil) * (.33 + .67 * smoothstep(-3.8, 1.7, -at.y));
      vec3 iris = eyes.rgb * (1.18 + (1.13 * rings + .91 * threads) * detail);
      iris = mix(iris, iris * vec3(1.08, .76, .45) + vec3(.024, .009, .002), .68 * inner);
      iris *= .29 + rimLight * .81 + cup;
      vec3 ball = mix(iris, vec3(.0028, .0022, .0021), pupil);
      // Soft colour at the corners, and the small mound just inside the corner by the nose.
      vec3 white = mix(vec3(.53, .512, .473), vec3(.33, .24, .224), corner);
      white = mix(white, vec3(.29, .102, .092), .95 * duct);
      ball = mix(ball, white, sclera);
      c = mix(c, ball * (.48 + .52 * light), open);
      // A closed lid is skin. Its edge meets the lower rim and covers the last point of light.
      vec3 globe = normalize(vec3(.049 * place.x * sign(vRest.x), .064 * place.y, 1.));
      gFacing = mix(gFacing, globe, open);
      gOpen = mix(gOpen, vShade * (.76 + .207 * light - .13 * corner), open);
      gRough = mix(gRough, .14, open);
      gFlesh *= 1. - open;
      gWet = open;
      gBelowLid = below;
      gEyeScatter = open * (.49 * sclera + .57 * cup);
      // The lower lid reflects a sliver of the overhead skylight. It narrows towards the outer corner.
      float width = .18 + .15 * duct;
      float line = 1. - smoothstep(.045, width + fine, abs(depth - .32));
      gGlint = open * detail * line * width / (width + fine) * (1. - smoothstep(6., 13., place.x));
      gDome = vec3(at, fine);
`;

export const DOME = glsl`
    if (gWet > .001) {
      vec3 sky = normalize(fieldLean[1] + vec3(0., 1e-4, 0.));
      vec3 view = (vec4(geometryViewDir, 0.) * viewMatrix).xyz;
      vec3 halfWay = (view + sky) * vTurn;
      // The reflected image moves with the observer and the strongest side of the room.
      // Its centre lies above the pupil and on the lit side of the cornea.
      vec2 patchAt = halfWay.xy / max(length(halfWay), .01) * vec2(5.2, 3.75);
      vec2 delta = abs(gDome.xy - patchAt);
      float halfPixel = gDome.z;
      float dome = 1. - smoothstep(.56 - halfPixel, 1.14 + halfPixel, length(delta * vec2(.81, 1.21)));
      float share = 1. / (1. + .77 * halfPixel * halfPixel);
      float wet = gWet * share * dome * smoothstep(-.14, .48, halfWay.z);
      reflectedLight.indirectSpecular += (.109 * gGlint + .45 * wet) * fieldToward(sky);
    }
`;
