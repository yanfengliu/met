/** Honed limestone, carved coffers and the three laylights. Position,
 * noise and colour live in the same space as the finish on the end walls.
 * Linear light throughout. See docs/research/gallery-153.md. */
import { CanvasTexture, MeshStandardMaterial } from 'three';
import { surfaced } from '../finishes.js';
import { reflects } from '../reflects.js';
import { LEVEL_1 } from './dims.js';
import { asksInside, heldInside, vaultAsks } from './jaharis-light.js';
import { CENTRE, HALFWIDTH, LIGHT_LENGTH, NORTH, PITCH, RADIUS, ROWS, SOUTH, SPRING, STOPS } from './jaharis-plan.js';

/** How far the laylights' shafts go up over the crown. By eye from #122, where a shaft's end wall looks a little taller than the opening is wide. */
const SHAFT = 2.6;

type Kind = 'stone' | 'ionic' | 'vault';
/** What each reflects on the average (../reflects.ts). */
const MEAN = { stone: [.53, .47, .4], ionic: [.45, .39, .33], vault: [.56, .51, .43] } as const;
const cache = new Map<Kind, MeshStandardMaterial>();

/** An inscription cut into both friezes. Generate only a mask, leaving
 * the stone colour, joints and variation visible down inside the cuts. */
function lettering(): CanvasTexture {
  const sheet = document.createElement('canvas');
  sheet.width = 2048;
  sheet.height = 144;
  const pen = sheet.getContext('2d');
  if (!pen) throw new Error('Missing lettering surface');
  const lines = 'MARY AND MICHAEL JAHARIS GALLERY';
  pen.font = '94px "Times New Roman", serif';
  const widths = Array.from(lines, c => pen.measureText(c).width);
  const gap = (1944 - widths.reduce((a, x) => a + x, 0)) / (lines.length - 1);
  let x = 52;
  pen.fillStyle = '#fff';
  for (const c of lines) {
    pen.fillText(c, x, 104);
    x += pen.measureText(c).width + gap;
  }
  const t = new CanvasTexture(sheet);
  t.anisotropy = 8;
  return t;
}

const common = /* glsl */ `
  vec3 room = vBuildingPosition - vec3(${SOUTH.toFixed(5)}, ${LEVEL_1.toFixed(5)}, ${CENTRE.toFixed(5)});
  float bay = room.x / ${PITCH.toFixed(6)};
  float nearEnd = min(room.x, ${(NORTH - SOUTH).toFixed(6)} - room.x);
  float skyRange = abs(bay - ${(STOPS[0] + LIGHT_LENGTH / 2).toFixed(1)});
  skyRange = min(skyRange, min(abs(bay - ${(STOPS[1] + LIGHT_LENGTH / 2).toFixed(1)}),
    abs(bay - ${(STOPS[2] + LIGHT_LENGTH / 2).toFixed(1)})));
  float wash = 1. - smoothstep(3., 8., skyRange);
  vec3 glow = vec3(0.);
`;

const vault = /* glsl */ `
  vec2 section = vec2(room.y - ${SPRING.toFixed(5)}, room.z);
  float row = atan(section.y, max(0., section.x)) * ${(ROWS / Math.PI).toFixed(7)};
  float axisDistance = abs(row);
  vec2 cell = abs(fract(vec2(bay, row + .5)) - .5);
  float oct = max(max(cell.x, cell.y), (cell.x + cell.y) * .70710678);
  float opening = min(${(LIGHT_LENGTH / 2).toFixed(1)} - skyRange, 1.5 - axisDistance);
  float AA = clamp(.54 * fwidth(oct), .0008, .12);
  float rail = 1. - smoothstep(.015 - AA, .025 + AA, abs(opening));
  float depth = length(section) - ${RADIUS.toFixed(4)};
  float arch = 1. - smoothstep(.08, .19, abs(depth));
  float recess = smoothstep(.021, .084, depth);
  float groove = 1. - smoothstep(.005 - AA, .018 + AA, abs(oct - .418));
  float bead = 1. - smoothstep(.003 - AA, .016 + AA, abs(oct - .335));
  float reed = 1. - smoothstep(.003 - AA, .012 + AA, abs(oct - .305));
  float lightEdge = smoothstep(.09, .56, oct);
  float baseAO = 1. - .16 * smoothstep(5.4, 6.5, axisDistance);
  // Recessed octagons have a sloping reveal, a narrow raised bead and a
  // second ring of dentils.
  float turn = atan(cell.y, cell.x + .000001);
  float ribs = clamp(.52 + .48 * cos(turn * 48.), 0., 1.);
  // The rosette on the bed of each coffer: eight petals round a boss, in its own shadow (interior-images.md #121, #122).
  float reach = length(cell) / .3;
  float petal = .5 + .5 * cos(turn * 8.);
  float outline = .66 + .15 * petal;
  float soft = .02 + 3. * AA;
  float flower = 1. - smoothstep(outline - soft, outline + soft, reach);
  float cleft = (1. - smoothstep(.02, .3 + soft, petal)) * smoothstep(.2, .32, reach) * flower;
  float boss = 1. - smoothstep(.15 - soft, .15 + soft, reach);
  float under = smoothstep(outline - soft, outline + soft, reach) * (1. - smoothstep(outline + .04, outline + .26, reach));
  float carved = recess * (.34 * flower + .2 * boss - .5 * cleft - .32 * under);
  float lining = (1. - .5 * recess * (.75 + .25 * lightEdge)) * (1. - .48 * groove + .42 * bead - .38 * reed * ribs) * (1. + carved);
  vec3 plasterTint = mix(vec3(.74,.67,.56), vec3(.72,.68,.6), wash);
  float halo = .15 * (1. - smoothstep(.02,.30,abs(opening)));
  vec3 pigment = plasterTint * (.985 + cloud * .06 + fleck * .052) * baseAO *
    (mix(lining, 1., halo) + halo - rail * .56);
  diffuseColor.rgb = pigment * (1. - .12 * (1. - smoothstep(.12, .86, nearEnd)));
  // Dark square sockets between the ribs, with the warm aperture set
  // behind a small metal lip. Their light continues onto the wall.
  vec2 socket = vec2(abs(fract(bay + .5) - .5), abs(axisDistance - 2.5));
  float edge = max(socket.x, socket.y);
  float fitting = 1. - smoothstep(.045 - AA, .061 + AA, edge);
  float bulb = 1. - smoothstep(.012 - AA, .031 + AA, length(socket));
  diffuseColor.rgb *= 1. - .95 * fitting;
  glow = bulb * vec3(.82, .58, .32);
  if (opening > 0. && arch > .5 && vBuildingNormal.y < -.5) {
    // A shaft of white plaster up to a low glass roof on dark bars (#121, #122), followed from the eye through the opening: the model's own roof lies just over
    // the vault, so there is no room to build one.
    vec3 ray = normalize(vBuildingPosition - cameraPosition);
    vec3 half_ = vec3(${((LIGHT_LENGTH * PITCH) / 2).toFixed(4)}, ${SHAFT.toFixed(2)} / 2., 1.44);
    float first = bay < ${((STOPS[0] + LIGHT_LENGTH + STOPS[1]) / 2).toFixed(1)} ? ${((STOPS[0] + LIGHT_LENGTH / 2) * PITCH).toFixed(4)} : bay < ${((STOPS[1] + LIGHT_LENGTH + STOPS[2]) / 2).toFixed(1)} ? ${((STOPS[1] + LIGHT_LENGTH / 2) * PITCH).toFixed(4)} : ${((STOPS[2] + LIGHT_LENGTH / 2) * PITCH).toFixed(4)};
    vec3 place = vec3(room.x - first, room.y - ${(SPRING + RADIUS).toFixed(3)} - ${SHAFT.toFixed(2)} / 2., room.z);
    vec3 far = (sign(ray) * half_ - place) / (sign(ray) * max(abs(ray), vec3(1e-4)));
    float way = min(far.x, min(far.y, far.z));
    vec3 end = place + ray * way;
    float up = clamp(end.y / ${SHAFT.toFixed(2)} + .5, 0., 1.);
    float wall_ = far.x < far.z ? .3 + .16 * up : .44 + .26 * up;
    vec2 bars = vec2(end.x / .77, end.z / .72);
    vec2 thin = min(fwidth(bars), vec2(.5));
    vec2 bar = 1. - smoothstep(vec2(.028), vec2(.028) + thin, abs(fract(bars + .5) - .5));
    float light = far.y <= way ? 1.15 * (1. - .72 * max(bar.x, bar.y)) : wall_;
    diffuseColor.rgb = vec3(.024);
    glow = vec3(.4, .43, .45) * light * mix(.75, 1., smoothstep(.0, .05, opening));
  }
`;

const stone = /* glsl */ `
  float height = room.y;
  float side = abs(room.z);
  float inner = ${HALFWIDTH.toFixed(5)} - side;
  vec2 plane = vec2(axis.x > axis.z ? room.z : room.x, height);
  vec2 size = vec2(1.202, .494);
  vec2 block = plane / size;
  block.x += .5 * mod(floor(block.y), 2.);
  vec2 dS = fwidth(plane);
  float seam = joint(block, size, dS, .0026);
  float noise = stoneSeed(floor(block)) - .5;
  vec4 vein = texture(finishGrain, plane * vec2(.49,.83) + .36 * noise);
  // Honed stone with pale veins aslant to the bed; the joints are hair lines (#121, #123).
  vec4 marl = texture(finishGrain, mat2(.8, .6, -.6, .8) * plane * vec2(.62, 1.5) + .71 * noise);
  float pale = smoothstep(.52, .8, marl.x) * (.6 + .8 * vein.x);
  float bed = mix(1., .8, seam) * (1. + .12 * noise + .2 * (vein.x - .5) - .05 * vein.y + .17 * pale);
  float piece = step(abs(inner),.001) + step(abs(nearEnd - .044),.001);
  float ashlar = min(1., piece) * step(axis.y,.015);
  float blend = mix(1., bed, ashlar);
  float reach = 1. - smoothstep(0., .93, max(0., nearEnd));
  float under = smoothstep(6.1, 7.08, height);
  float plinth = 1. - smoothstep(.0, .31, height);
  // The traced light shades the room. These are the corners finer than its probes stand.
  float shadow = (1. - .17 * plinth) * (1. - .1 * under) * (1. - .08 * reach);
  float doorX = abs(mod(room.x + ${(SOUTH + 67.325 + 5.4).toFixed(4)},10.8) - 5.4);
  float trimmed = 1. - smoothstep(.915,1.218, doorX);
  float border = abs(max(doorX - 1.067, height - 3.958));
  float reveal = .21 * exp(-border * 10.5) + .13 * (1. - smoothstep(-.03,.01,inner));
  float soffit = .42 * step(abs(vBuildingPosition.x+67.325),1.3) * trimmed * (1. - smoothstep(0.,.36,abs(height - 4.33))) * (1. - smoothstep(0., .25, inner));
  float angular = 1. - .2 * max(0., -vBuildingNormal.y);
  float corner = smoothstep(.13,.53, inner);
  float halfRound = 1. - smoothstep(.0,.21,abs(length(vec2(room.z, max(0., height - 8.135))) - 3.678));
  float drop = 1. - .15 * halfRound * step(8.135,height);
  shadow *= mix(1. - .6 * (reveal + soffit), .9 + .1 * corner, reach) * angular * drop;
  float chiselled = smoothstep(6.98,7.5,height) * (1. - smoothstep(7.7,8.09,height));
  float dentil = step(7.813, height) * step(height, 7.918) * step(.53,fract(plane.x / .113));
  vec3 ivory = mix(vec3(.58,.5,.4), vec3(.62,.55,.455), chiselled);
  vec3 dust = ivory * blend * (1. + cloud * .16 + fleck * .058) * (1. - .35 * dentil);
  if (height > 7.42 && height < 7.782 && nearEnd < .53 && axis.x > .99) {
    vec2 title = vec2(-room.z * sign(vBuildingNormal.x) / 4.4 + .5, (height - 7.601) / .317 + .5);
    float cut = texture(jaharisLettering, title).a;
    dust *= 1. - .85 * cut;
  }
  diffuseColor.rgb = dust * max(shadow, .17);
`;

const ionic = /* glsl */ `
  vec3 salt = vec3(.491,.427,.365) * (1. + .152 * cloud + .069 * fleck);
  float ring = joint(vec2(.5,room.y / 1.045), vec2(1.,1.045), vec2(.001,fwidth(room.y)), .0028);
  float foot = smoothstep(.0,.395,room.y);
  float bell = smoothstep(6.15,7.08,room.y);
  float returns = 1. - .2 * max(0.,-vBuildingNormal.y) - .17 * ring;
  diffuseColor.rgb = salt * returns * (.9 + .1 * foot - .12 * bell);
`;

let nameplate: CanvasTexture | undefined;
export function galleryStone(kind: Kind): MeshStandardMaterial {
  const hit = cache.get(kind);
  if (hit) return hit;
  const material = reflects(surfaced(new MeshStandardMaterial({
    name: 'jaharis-' + kind, roughness: .81,
  }), 'plaster'), MEAN[kind]);
  const apply = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-jaharis';
  material.onBeforeCompile = (shader, renderer) => {
    apply(shader, renderer);
    shader.uniforms['jaharisPart'] = { value: kind === 'stone' ? 0 : kind === 'ionic' ? 1 : 2 };
    shader.uniforms['jaharisLettering'] = { value: nameplate ??= lettering() };
    shader.fragmentShader = 'uniform int jaharisPart; uniform sampler2D jaharisLettering;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        {
          ${common}
          if (jaharisPart == 0) { ${stone} }
          else if (jaharisPart == 1) { ${ionic} }
          else { ${vault} }
          totalEmissiveRadiance += glow;
        }`);
    shader.fragmentShader = asksInside(shader.fragmentShader, vaultAsks);
    heldInside(shader);
  };
  cache.set(kind, material);
  return material;
}
