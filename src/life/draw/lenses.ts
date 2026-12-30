/** Reflection on glasses. The dark lens has its own geometry. For a clear pair, follow the ray from the face to the curved lens so the eyes and skin need no separate transparency pass. */
import { CLEAR_TILT } from '../wear/rims.js';
import { glsl } from './glsl.js';
import { SLOT, SLOTS } from './slots.js';

/** A bridge rests against the nose. The rims stand farther out over the
 * sockets, so their shadows soften faster. Project a ray in the head
 * frame onto the same shallow bow as the wire in wear/hats.ts. */
export const WIRE = glsl`
vec4 gWire;
float behindWire(vec3 light, float spread) {
  if (gWire.w == 0.) return 0.;
  vec3 p = gWire.xyz, ray = normalize(faceNormal(transpose(vTurn), light));
  float distance_ = ${CLEAR_TILT} * p.y - .0035 * p.x * p.x - p.z;
  float cross_ = ray.z + .007 * p.x * ray.x - ${CLEAR_TILT} * ray.y;
  float t = distance_ / max(.13, cross_);
  if (cross_ < .05 || t < -1. || t > 47.) return 0.;
  // Correct once for the horizontal arc of the rim.
  t = distance_ / max(.13, cross_ + .0035 * t * ray.x * ray.x);
  vec2 q = p.xy + t * ray.xy;
  float x = abs(q.x), shift = x - 34.5;
  vec2 radius = gWire.w > 2.5 ? vec2(25., 17.5) : vec2(22., 21.);
  vec2 loc = vec2(shift, q.y + 2. - 1.6 * shift / radius.x) / radius;
  vec2 power = pow(abs(loc), vec2(gWire.w));
  float wire = abs(pow(power.x + power.y, 1. / gWire.w) - 1.) * radius.y;
  float bridge = length(vec2(max(0., x - 36. + radius.x), q.y - 4.5 + .012 * x * x));
  float soft = .58 + gFootprint * 510. + spread * max(0., t);
  float near = min(bridge, wire);
  float band = 1. - smoothstep(max(0., 1.43 - soft), 1.43 + soft, near);
  return band * min(1., 2.1 / soft) * smoothstep(.05, .36, cross_) * (1. - smoothstep(33., 47., t));
}
`;

export const CLEAR = glsl`
    if (drawn && vRest.z > .04 && abs(place.y) < 59. && pixel < .009) {
      vec4 lens = texelFetch(uLooks, ivec2(${SLOTS * 2 + 2}, person), 0);
      if (lens.x > 0.) {
        // From the centre between the pupils, relative to the front of the bridge. Same bow as wear/hats.ts.
        // The rim stays fixed on the head while a brow or a cheek rises
        // behind it. Start both rays from the displaced triangle.
        float mm = gOrigin.z;
        vec3 q = (vFace - vec3(0., gOrigin.x, lens.z)) * mm;
        gWire = vec4(q, lens.w);
        vec3 v = normalize(faceNormal(transpose(vTurn), (vec4(vViewPosition, 0.) * viewMatrix).xyz));
        float side = sign(q.x);
        q.x *= side;
        v.x *= side;
        vec2 at = vec2((q.x - 34.5) / lens.x, q.y + 2.), rate = vec2(v.x / lens.x, v.y);
        at.y = (at.y - 1.6 * at.x) / lens.y;
        rate.y = (rate.y - 1.6 * rate.x) / lens.y;
        // Lens stands 1 mm out of the frame in the middle. Solve for its front surface.
        float a = .0035 * v.x * v.x + dot(rate, rate);
        float b = v.z + .007 * q.x * v.x - ${CLEAR_TILT} * v.y + 2. * dot(at, rate);
        float c_ = q.z + .0035 * q.x * q.x - ${CLEAR_TILT} * q.y + dot(at, at) - 1.;
        float t = -2. * c_ / max(.005, b + sqrt(max(0., b * b - 4. * a * c_)));
        if (t > 0. && t < 58. && b > .13) {
          at += t * rate;
          vec2 edge = pow(abs(at), vec2(lens.w));
          float band = clamp(pixel * mm * .056, .025, .33);
          float cover = 1. - smoothstep(.91 - band, .99 + band, edge.x + edge.y);
          float rise = 2. * at.y / lens.y;
          vec3 n = vec3(side * (.007 * (q.x + t * v.x) + (2. * at.x - 1.6 * rise) / lens.x), rise - ${CLEAR_TILT}, 1.);
          gLens = vec4(normalize(faceNormal(vTurn, n)), cover * smoothstep(.13, .48, b) * (1. - smoothstep(.005, .009, pixel)));
        }
      }
    }
`;

export const LENS = glsl`
#if defined(USE_LIGHT_PROBES_GRID) && !defined(HAIR)
  bool darkGlass = vKind.x == ${SLOT.glass} && vKind.z == 3;
  if (darkGlass || gLens.w > .001) {
    vec3 v = (vec4(geometryViewDir, 0.) * viewMatrix).xyz;
    vec3 n = darkGlass ? out_ : gLens.xyz, r = reflect(-v, n);
    bool hall = place.z < -1.2;
    bool east = r.z > 0.;
    // Use the light from the reflected side of the room. Outdoors the
    // ground can be in direct sun even when the wearer's face is in shade.
    // Project the largest shapes the glass resolves, softening them by
    // distance and by the angle covered by one screen pixel.
    float wall = hall ? (east ? -9.4 : -25.9) : (east ? 51.9 : 0.);
    float d = min(105., abs(wall - place.z) / max(.045, abs(r.z)));
    vec2 hit = place.xy + r.xy * d;
    float tall = hall ? 14. : 18.;
    float bay = abs(mod(hit.x + 8.64, 17.28) - 8.64);
    float high = length(vec2(bay, max(0., hit.y - tall)));
    float cone = .012 + gLensBand * 1.8;
    float wide = .11 + cone * d;
    float arch = (1. - smoothstep(5. - wide, 5. + wide, high)) * (1. - smoothstep(21., 25., abs(hit.x)));
    float sill = smoothstep(4. - wide, 4. + wide, hit.y);
    vec3 light = fieldToward(r);
    if (hall) {
      float shine = east ? 2.9 * arch * sill * smoothstep(.36, .65, r.z) : 0.;
      light *= mix(.42, 1.12, smoothstep(-.07, .07, r.y)) + shine;
    } else {
      vec3 sun = vec3(0.);
      #if NUM_DIR_LIGHTS > 0
        sun = directionalLights[0].color * RECIPROCAL_PI;
      #endif
      vec3 ambient = mix(fieldMean, probesMin, smoothstep(2., 14., d));
      vec3 front;
      if (east) {
        // Across the street. Above its cornice the reflection opens to sky.
        vec2 span = vec2(3.15, 3.4);
        vec2 pane = abs(mod(hit + .5 * span, span) - .5 * span);
        float frame = max(pane.x - .74, pane.y - .98);
        float windows = mix(smoothstep(-wide, wide, frame), .74, smoothstep(.7, 2., wide));
        front = ambient * mix(vec3(.105, .15, .19), vec3(.46, .41, .35), windows);
        float gap = 1. - smoothstep(7. - wide, 7. + wide, abs(hit.x));
        front = mix(front, light * vec3(.78, 1., 1.32), max(.38 * gap, smoothstep(41. - wide, 41. + wide, hit.y)));
      } else {
        // Hunt's pale stone, deep portico and three dark entrance arches.
        float shaft = 1. - smoothstep(.83 - wide, 1.02 + wide, abs(bay - 6.8));
        float door = smoothstep(3. - wide, 3. + wide, abs(mod(hit.x + 2.88, 5.76) - 2.88) * 1.25);
        front = (ambient + .65 * sun) * vec3(.48, .418, .326);
        front *= mix(.41, 1., shaft);
        front = mix(front, light * (.085 + .26 * door), arch * sill);
        front = mix(front, light, smoothstep(25.7 - wide, 25.7 + wide, hit.y));
      }
      // Intersect the three faces of the stair and its landing. At the
      // scale of an image in a lens, replace the 22 risers by slopes.
      float ground = clamp((place.y - .12) / max(.015, -r.y), 0., d);
      vec2 land = vec2(12.47, 9.);
      vec4 above = vec4(place.y - 3.63) + .325 * vec4(0., place.z - land.y, place.x - land.x, -place.x - land.x);
      vec4 descent = vec4(-r.y) - .325 * vec4(0., r.z, r.x, -r.x);
      vec4 times = above / max(descent, .001);
      float t = clamp(max(max(times.x, times.y), max(times.z, times.w)), 0., ground);
      vec2 at = place.xz + t * r.xz;
      vec2 past = abs(at) - land;
      float run = max(past.x, past.y);
      float soft = .04 + cone * t;
      float stairs = (1. - smoothstep(11. - soft, 11. + soft, run)) * smoothstep(.02, .15, t);
      vec2 flatAt = place.xz + ground * r.xz;
      float road = 1. - smoothstep(6.99 - soft, 6.99 + soft, abs(flatAt.y - 35.91));
      // The tread noses become one tone when they are closer than a pixel.
      float flight = 1. - smoothstep(0., soft, -run);
      float lip = .026 * (1. - smoothstep(.06, .22, soft));
      float noses = cos(12.566 * run) * lip * flight;
      vec3 paving = (ambient + sun * .72) * mix(vec3(.27, .26, .242), vec3(.075, .072, .078), road);
      vec3 granite = (ambient + sun * mix(.68, .48, flight)) * (vec3(.337, .316, .295) + noses);
      // Handrails at X ±4.2 along the middle flight, 93 cm above the pitch line.
      float railAt = min(d, max(0., (above.y - .93) / max(.001, descent.y)));
      vec2 rail = place.xz + railAt * r.xz;
      float blur = .02 + cone * railAt;
      float along = abs(abs(rail.x) - 4.2);
      float bar = (1. - smoothstep(.065, .065 + blur, along)) * .07 / (.07 + blur);
      bar *= 1. - smoothstep(5.5 - blur, 5.5 + blur, abs(rail.y - 14.5));
      bar *= smoothstep(.02, .11, railAt) * smoothstep(0., .3, t - railAt);
      paving = mix(paving, granite, stairs) * (1. - .88 * bar);
      // A little roll-off through the tinted lens at glancing ground angles.
      paving *= .77 + .31 * smoothstep(.05, .58, -r.y);
      float foot = east ? .12 : 3.63;
      light = mix(paving, front, smoothstep(foot - wide, foot + wide, hit.y));
    }
    float fresnel = pow(1. - clamp(dot(v, n), 0., 1.), 5.);
    if (darkGlass) {
      reflectedLight.indirectSpecular = mix(.04, .25, fresnel) * light;
    } else {
      float mirror = gLens.w * mix(.031, .18, fresnel);
      reflectedLight.directDiffuse *= 1. - mirror;
      reflectedLight.indirectDiffuse *= 1. - mirror;
      reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, light * vec3(.86, 1., 1.05), mirror);
    }
  }
#endif
`;
