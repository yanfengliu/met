/** Honed limestone, carved coffers and the three laylights. Position,
 * noise and colour live in the same space as the finish on the end walls.
 * Linear light throughout. See docs/research/gallery-153.md. */
import { CanvasTexture, MeshStandardMaterial } from 'three';
import { surfaced } from '../finishes.js';
import { LEVEL_1 } from './dims.js';
import { CENTRE, HALFWIDTH, LIGHT_LENGTH, NORTH, PITCH, RADIUS, ROWS, SOUTH, SPRING, STOPS } from './jaharis-plan.js';

type Kind = 'stone' | 'ionic' | 'vault';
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
  vec3 bounced = vec3(0.);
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
  float falloff = (.87 + .23 * wash) * mix(.91, 1.17, 1. - smoothstep(1., 5.9, axisDistance));
  float baseAO = 1. - .32 * smoothstep(5.4, 6.5, axisDistance);
  // Recessed octagons have a sloping reveal, a narrow raised bead and a
  // second ring of dentils. The webs are lighter nearest the laylights.
  float ribs = clamp(.52 + .48 * cos(atan(cell.y, cell.x + .000001) * 48.), 0., 1.);
  float lining = (1. - .63 * recess * (.75 + .25 * lightEdge)) * (1. - .48 * groove + .42 * bead - .38 * reed * ribs);
  vec3 plasterTint = mix(vec3(.73,.66,.545), vec3(.653,.629,.561), wash);
  float halo = .15 * (1. - smoothstep(.02,.30,abs(opening)));
  vec3 pigment = plasterTint * (.985 + cloud * .06 + fleck * .052) * falloff * baseAO *
    (mix(lining, 1., halo) + halo - rail * .56);
  float joinLight = 1. - .22 * (1. - smoothstep(.12, .86, nearEnd));
  diffuseColor.rgb = pigment * joinLight * .69;
  bounced = pigment * (.218 + .113 * wash) * joinLight;
  // Dark square sockets between the ribs, with the warm aperture set
  // behind a small metal lip. Their light continues onto the wall.
  vec2 socket = vec2(abs(fract(bay + .5) - .5), abs(axisDistance - 2.5));
  float edge = max(socket.x, socket.y);
  float fitting = 1. - smoothstep(.045 - AA, .061 + AA, edge);
  float bulb = 1. - smoothstep(.012 - AA, .031 + AA, length(socket));
  diffuseColor.rgb *= 1. - .95 * fitting;
  bounced = bounced * (1. - fitting) + bulb * vec3(2.74,1.94,1.06);
  if (opening > 0. && arch > .5 && vBuildingNormal.y < -.5) {
    float pane = mix(.82, 1., smoothstep(.01, .43, opening));
    diffuseColor.rgb = vec3(.024);
    bounced = vec3(1.54, 1.76, 1.95) * (pane - .65 * rail) * (.994 + .034 * cloud);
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
  float bed = mix(1., .64, seam) * (1. + .164 * noise + .17 * (vein.x - .5) - .049 * vein.y);
  float piece = step(abs(inner),.001) + step(abs(nearEnd - .044),.001);
  float ashlar = min(1., piece) * step(axis.y,.015);
  float blend = mix(1., bed, ashlar);
  float reach = 1. - smoothstep(0., .93, max(0., nearEnd));
  float under = smoothstep(6.1, 7.08, height);
  float plinth = 1. - smoothstep(.0, .31, height);
  float shadow = (.71 + .17 * wash) * (1. - .38 * plinth) * (1. - .19 * under) * (1. - .15 * reach);
  float doorX = abs(mod(room.x + ${(SOUTH + 67.325 + 5.4).toFixed(4)},10.8) - 5.4);
  float trimmed = 1. - smoothstep(.915,1.218, doorX);
  float border = abs(max(doorX - 1.067, height - 3.958));
  float reveal = .21 * exp(-border * 10.5) + .13 * (1. - smoothstep(-.03,.01,inner));
  float soffit = .42 * step(abs(vBuildingPosition.x+67.325),1.3) * trimmed * (1. - smoothstep(0.,.36,abs(height - 4.33))) * (1. - smoothstep(0., .25, inner));
  float angular = 1. - .55 * max(0., -vBuildingNormal.y);
  float corner = smoothstep(.13,.53, inner);
  float halfRound = 1. - smoothstep(.0,.21,abs(length(vec2(room.z, max(0., height - 8.135))) - 3.678));
  float drop = 1. - .28 * halfRound * step(8.135,height);
  shadow *= mix(1. - reveal - soffit, .83 + .17 * corner, reach) * angular * drop;
  float chiselled = smoothstep(6.98,7.5,height) * (1. - smoothstep(7.7,8.09,height));
  float dentil = step(7.813, height) * step(height, 7.918) * step(.53,fract(plane.x / .113));
  vec3 ivory = mix(vec3(.556,.488,.415), vec3(.609,.548,.472), chiselled);
  vec3 dust = ivory * blend * (1. + cloud * .16 + fleck * .058) * (1. - .35 * dentil);
  if (height > 7.42 && height < 7.782 && nearEnd < .53 && axis.x > .99) {
    vec2 title = vec2(-room.z * sign(vBuildingNormal.x) / 4.4 + .5, (height - 7.601) / .317 + .5);
    float cut = texture(jaharisLettering, title).a;
    dust *= 1. - .85 * cut;
  }
  vec2 offset = vec2(abs(bay - 13.2) * .83, height - 2.05);
  float accent = exp(-dot(offset,offset) * .83);
  diffuseColor.rgb = dust * max(shadow, .17) * .82;
  bounced = dust * (vec3(.145,.158,.176) * wash * shadow + .126 * vec3(1.8,1.32,.82) * accent);
`;

const ionic = /* glsl */ `
  vec3 salt = vec3(.491,.427,.365) * (1. + .152 * cloud + .069 * fleck);
  float ring = joint(vec2(.5,room.y / 1.045), vec2(1.,1.045), vec2(.001,fwidth(room.y)), .0028);
  float foot = smoothstep(.0,.395,room.y);
  float bell = smoothstep(6.15,7.08,room.y);
  float returns = .89 - .32 * max(0.,-vBuildingNormal.y) - .17 * ring;
  diffuseColor.rgb = salt * returns * (.61 + .30 * foot - .32 * bell);
  bounced = salt * (.039 + .098 * max(0.,vBuildingNormal.z * -sign(room.z)));
`;

let nameplate: CanvasTexture | undefined;
export function galleryStone(kind: Kind): MeshStandardMaterial {
  const hit = cache.get(kind);
  if (hit) return hit;
  const material = surfaced(new MeshStandardMaterial({
    name: 'jaharis-' + kind, roughness: .81,
  }), 'plaster');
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
          totalEmissiveRadiance += bounced;
        }`);
  };
  cache.set(kind, material);
  return material;
}
