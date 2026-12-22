/** Hiawatha. A moulded granite base carrying a chamfered marble tablet.
 * Measurements and attribution in docs/research/hiawatha.md. */
import { CanvasTexture } from 'three';

// Height, inset from maximum section, optional corner cut, all in metres.
export const saintGaudens = [
  [0, .003], [.004, 0], [.098, 0], [.102, .003], [.106, .016], [.113, .027],
  [.13, .044], [.151, .057], [.164, .06], [.167, .067], [.485, .067], [.49, .06],
  [.5, .058], [.51, .055], [.519, .046], [.527, .035], [.531, .026], [.535, .011],
  [.538, .007], [.581, .007], [.5842, .01], [.5842, .043, .062], [.589, .038, .065],
  [.594, .037, .065], [.725, .037, .065], [.73025, .041, .063],
] as const;

/** Height field of the V cuts. The eight tall letters lean individually,
 * including the sloping T bar. Smaller lines are an estimate in local type. */
export function plinthScript(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 584;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas unavailable for the marble tablet.');
  c.scale(4, 4);
  c.fillStyle = '#000';
  c.fillRect(0, 0, 480, 146);
  const name = new Path2D([
    'M72 5L78 43M100 5L105 42M76 29L103 19',
    'M126 6L126 43',
    'M144 41L158 4L171 42M149 28L166 26',
    'M181 7L193 40L207 5L216 41L232 6',
    'M248 42L261 5L278 42M254 26L272 28',
    'M287 6L317 12M302 9L295 39',
    'M332 6L338 43M357 4L362 42M336 30L360 19',
    'M377 41L391 6L404 41M382 28L399 27',
  ].join(' '));
  c.save();
  c.translate(0, 3);
  c.scale(1, .93);
  c.lineJoin = 'round';
  for (const [thickness, shade] of [[2.2, '#515151'], [1.6, '#a0a0a0'], [.85, '#fff']] as const) {
    c.lineWidth = thickness;
    c.strokeStyle = shade;
    c.stroke(name);
  }
  c.restore();
  // Longfellow, The Song of Hiawatha, 1855, XIV, Picture-Writing.
  c.font = '15px "Times New Roman", serif';
  c.textAlign = 'center';
  c.fillStyle = '#aaa';
  const lines = ['PONDERING MUSING IN THE FOREST', 'ON THE WELFARE OF HIS PEOPLE',
    'ON THE SMOOTH BARK OF A BIRCH TREE', 'PAINTED MANY SHAPES AND FIGURES'];
  for (const [i, line] of lines.entries()) {
    const w = i === 2 ? 297 : 280;
    const extra = (w - c.measureText(line).width) / (line.length - 1);
    let x = 240 - w / 2;
    for (const ch of line) {
      const width = c.measureText(ch).width;
      c.fillText(ch, x + width / 2, 66 + 22.3 * i);
      x += width + extra;
    }
  }
  const t = new CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

/** The shoulder under the cornice is in shade. Mipmaps filter the dark floor
 * of the inscription and light on its upper lip together at a distance. */
export const plinthStone = /* glsl */ `
  float level = standPoint.y * .73025;
  if (level <= .58421) {
    float chips = texture(finishGrain, uv * 4.81).b - .5;
    float grainStone = texture(finishGrain, uv * 7.33).b - .5;
    float cornice = 1. - .46 * smoothstep(.42, .535, level) * (1. - step(.537, level));
    diffuseColor.rgb = vec3(.422,.344,.229) * cornice *
        clamp(.93 + chips * 1.12 + grainStone * 1.16 + cloud * .081, .11, 1.86);
  } else {
    vec2 st = vec2(standPoint.x * .694 / .48 + .5, (level - .5842) / .14605);
    float incision = texture(verse, st).r;
    float lip = texture(verse, st - vec2(.00063, .0046)).r;
    float cut = step(.462, standPoint.z) * step(.993, vBuildingNormal.z);
    diffuseColor.rgb *= vec3(.955,1.04,1.21) * (1. + cut * (.41 * lip - .92 * incision) - .11 * fleck + .23 * (texture(finishGrain, uv * 5.28).b - .5));
    polish -= .085;
  }
`;
