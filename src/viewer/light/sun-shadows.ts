/**
 * The sun's shadows: one sun, six maps. Four hold what stands still, each finer one inside the next: the whole museum, eleven centimetres to a texel; the front,
 * two; the visitor's surroundings, under two, wherever in the museum the visitor is; the entrance, from the landing through the doors to where their light ends,
 * one. They are drawn once, and again only when the model or its cut changes, and the visitor's alone when the visitor has walked out of its middle.
 * Two hold what moves (visitors, door leaves, cars), over the street and the steps and, four times finer, round what the visitor looks at, and are drawn again whenever
 * something did, so a swinging door costs two small maps and not the building.
 * three.js gives each shadow map to a light of its own, so five dark lights carry the others, and the shader below reads them all for the one sun.
 */
import { Box3, Camera, DirectionalLight, Group, ShaderChunk, ShaderLib, Vector3 } from 'three';
import type { Light, Scene, WebGLRenderer } from 'three';

import { WAITING_LAYER } from '../arrivals.js';
import { fitRegion } from '../sun.js';

interface Region {
  readonly name: string;
  readonly box: Box3;
  readonly texels: number;
  readonly moves?: true;
  /** Its box stands round the visitor's eye; of what moves, round a place ahead of it. */
  readonly follows?: true;
}
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box3 => new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
/** In the order the shader reads them, after the sun's own map of the whole museum. */
const REGIONS: readonly Region[] = [
  { name: 'sun-front', box: box(-37, 0, -4, 37, 31, 31), texels: 4096 },
  { name: 'sun-visitor', box: box(-24, -4, -24, 24, 12, 24), texels: 3072, follows: true },
  { name: 'sun-entrance', box: box(-9.5, 3.5, -8, 9.5, 12, 10), texels: 2048 },
  { name: 'sun-moving', box: box(-62, -1, -5, 62, 8, 50), texels: 2048, moves: true },
  { name: 'sun-moving-near', box: box(-20, -4, -20, 20, 8, 20), texels: 3072, moves: true, follows: true },
];
/** How many maps the sun has. To three.js each belongs to a light of its own. */
export const SUN_MAPS = REGIONS.length + 1;
/** How far the visitor may stray from the middle of their map, in metres as the sun sees them, before it is drawn round them again. */
const STRAY = 5;
/** The same for what moves, whose map stands round a place this many metres ahead of the eye, and no farther out than anybody goes: from across the avenue, over the pavement before the steps. */
const STRAY_MOVING = 2.5, AHEAD = 14;
const GOING = box(-62, -1, -40, 62, 8, 32);
/**
 * How far off its surface a point looks for the sun, in texels. The maps hold the faces the sun meets first (./glazing.ts), so a lit face would shade itself
 * wherever the smoothing reaches past it; with the far faces in them instead, light came round every corner of a thin wall.
 */
const OFF_SURFACE = 2.3;

const THREE_LOOP = /#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/;

const sun = /* glsl */ `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == ${String(SUN_MAPS)}
    if ( receiveShadow && dot( directLight.direction, geometryNormal ) > 0.0 ) directLight.color *= sunShare();
  #elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow ) directLight.color *= getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
`;

const WITH_MAPS = `defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS == ${String(SUN_MAPS)}`;

// Three can send a single array of floats to the same mat4[] uniform. Its material clones share typed arrays.
const sunMatrices = new Float32Array(16 * SUN_MAPS);

const share = /* glsl */ `
#if ${WITH_MAPS}
  // Smooth edges without noise: a tent three texels wide in four fetches of the hardware's own two-by-two filter (after Castano), and five wide in nine.
  float sunTent3( sampler2DShadow map, vec2 size, vec3 at ) {
    vec2 uv = at.xy * size;
    vec2 base = floor( uv + 0.5 );
    vec2 s = uv + 0.5 - base;
    base -= 0.5;
    vec2 w0 = 3.0 - 2.0 * s;
    vec2 w1 = 1.0 + 2.0 * s;
    vec2 p0 = ( base + ( 2.0 - s ) / w0 - 1.0 ) / size;
    vec2 p1 = ( base + s / w1 + 1.0 ) / size;
    return ( w0.x * w0.y * texture( map, vec3( p0, at.z ) ) + w1.x * w0.y * texture( map, vec3( p1.x, p0.y, at.z ) )
      + w0.x * w1.y * texture( map, vec3( p0.x, p1.y, at.z ) ) + w1.x * w1.y * texture( map, vec3( p1, at.z ) ) ) / 16.0;
  }
  float sunTent5( sampler2DShadow map, vec2 size, vec3 at ) {
    vec2 uv = at.xy * size;
    vec2 base = floor( uv + 0.5 );
    vec2 s = uv + 0.5 - base;
    base -= 0.5;
    vec2 w0 = 4.0 - 3.0 * s;
    vec2 w2 = 1.0 + 3.0 * s;
    vec2 p0 = ( base + ( 3.0 - 2.0 * s ) / w0 - 2.0 ) / size;
    vec2 p1 = ( base + ( 3.0 + s ) / 7.0 ) / size;
    vec2 p2 = ( base + s / w2 + 2.0 ) / size;
    float a = w0.x * texture( map, vec3( p0, at.z ) ) + 7.0 * texture( map, vec3( p1.x, p0.y, at.z ) ) + w2.x * texture( map, vec3( p2.x, p0.y, at.z ) );
    float b = w0.x * texture( map, vec3( p0.x, p1.y, at.z ) ) + 7.0 * texture( map, vec3( p1, at.z ) ) + w2.x * texture( map, vec3( p2.x, p1.y, at.z ) );
    float c = w0.x * texture( map, vec3( p0.x, p2.y, at.z ) ) + 7.0 * texture( map, vec3( p1.x, p2.y, at.z ) ) + w2.x * texture( map, vec3( p2, at.z ) );
    return ( w0.y * a + 7.0 * b + w2.y * c ) / 144.0;
  }

  // How far inside map i this fragment lies: 0 outside, 1 past a narrow rim, over which a finer map takes over from a coarser one.
  float sunWithin( vec3 at ) {
    vec2 rim = min( at.xy, 1.0 - at.xy );
    return at.z > 0.0 && at.z < 1.0 ? clamp( min( rim.x, rim.y ) * 40.0, 0.0, 1.0 ) : 0.0;
  }

  // The part of the sun that reaches this fragment. Each map is asked only where the finer ones leave something over.
  float sunShare() {
    #define SUN_AT( i ) vec3( vDirectionalShadowCoord[ i ].xy, vDirectionalShadowCoord[ i ].z + directionalLightShadows[ i ].shadowBias )
    #define SUN_SIZE( i ) directionalLightShadows[ i ].shadowMapSize
    vec3 whole = SUN_AT( 0 ), front = SUN_AT( 1 ), visitor = SUN_AT( 2 ), door = SUN_AT( 3 );
    float inDoor = sunWithin( door );
    float inVisitor = inDoor < 1.0 ? sunWithin( visitor ) : 0.0;
    float inFront = max( inDoor, inVisitor ) < 1.0 ? sunWithin( front ) : 0.0;
    float lit = 1.0;
    if ( max( max( inDoor, inVisitor ), inFront ) < 1.0 && all( greaterThan( whole, vec3( 0.0 ) ) ) && all( lessThan( whole, vec3( 1.0 ) ) ) )
      lit = sunTent5( directionalShadowMap[ 0 ], SUN_SIZE( 0 ), whole );
    if ( inFront > 0.0 ) lit = mix( lit, sunTent3( directionalShadowMap[ 1 ], SUN_SIZE( 1 ), front ), inFront );
    if ( inVisitor > 0.0 ) lit = mix( lit, sunTent5( directionalShadowMap[ 2 ], SUN_SIZE( 2 ), visitor ), inVisitor );
    if ( inDoor > 0.0 ) lit = mix( lit, sunTent5( directionalShadowMap[ 3 ], SUN_SIZE( 3 ), door ), inDoor );
    if ( lit > 0.0 ) {
      vec3 near = SUN_AT( 5 ), street = SUN_AT( 4 );
      float inNear = sunWithin( near );
      float free = 1.0;
      if ( inNear < 1.0 && sunWithin( street ) > 0.0 ) free = sunTent3( directionalShadowMap[ 4 ], SUN_SIZE( 4 ), street );
      if ( inNear > 0.0 ) free = mix( free, sunTent5( directionalShadowMap[ 5 ], SUN_SIZE( 5 ), near ), inNear );
      lit = min( lit, free );
    }
    return lit;
  }
#endif
`;

/** Puts the maps' reading into three's shader library; call once, before the first material compiles. */
export function installSunShadows(): void {
  const chunks = ShaderChunk as Record<string, string>;
  const pars = chunks['shadowmap_pars_fragment'] ?? '';
  if (pars.includes('sunShare')) return;
  const lights = chunks['lights_fragment_begin'] ?? '';
  if (!THREE_LOOP.test(lights)) throw new Error("installSunShadows: three.js's lights_fragment_begin has no loop over directional lights to replace.");
  // Three fills directionalShadowMatrix itself. Give only the six-map path a different uniform name, including the reads in visitor and detail materials.
  for (const shader of [ShaderLib.standard, ShaderLib.physical]) {
    shader.uniforms['metSunMatrices'] = { value: sunMatrices };
    shader.vertexShader = `\n#if ${WITH_MAPS}\n  #define directionalShadowMatrix metSunMatrices\n#endif\n${shader.vertexShader}`;
  }
  chunks['lights_fragment_begin'] = lights.replace(THREE_LOOP, () => sun);
  chunks['shadowmap_pars_fragment'] = `${pars}\n${share}`;
  // A material's own light function comes before the maps' code in three's shaders; a leaf's asks for the sun behind it (src/planting/leaf-material.ts).
  chunks['lights_pars_begin'] = `${chunks['lights_pars_begin'] ?? ''}\n#if ${WITH_MAPS}\n  float sunShare();\n#endif`;
}

/** A map that follows the visitor: how it moves over the sun's picture of the world. */
class RovingMap {
  private x = Infinity;
  private y = Infinity;
  private readonly position: Vector3;
  private readonly target: Vector3;
  private readonly right: Vector3;

  /** `light` stands for a visitor at the origin; `stepX` and `stepY` are two of its texels; `stray` is how far the visitor may go from its middle. */
  constructor(readonly light: DirectionalLight, private readonly up: Vector3, toSun: Vector3, private readonly stepX: number, private readonly stepY: number, private readonly museum: Box3 | null, private readonly stray: number) {
    this.position = light.position.clone();
    this.target = light.target.position.clone();
    this.right = new Vector3().crossVectors(up, toSun);
  }

  /** Stands round `eye` if it has strayed too far; says whether it moved. By whole pairs of texels, so that what it shows stays where it was, the glazing's screen included. */
  follow(eye: Vector3): boolean {
    const x = eye.dot(this.right);
    const y = eye.dot(this.up);
    if (Math.hypot(x - this.x, y - this.y) < this.stray) return false;
    // Far from the museum there is nothing near to shade: it stays where it last was, and what it shows there still holds.
    if (Number.isFinite(this.x) && this.museum !== null && this.museum.distanceToPoint(eye) > STRAY) return false;
    this.x = Math.round(x / this.stepX) * this.stepX;
    this.y = Math.round(y / this.stepY) * this.stepY;
    for (const [place, from] of [[this.light.position, this.position], [this.light.target.position, this.target]] as const) {
      place.copy(from).addScaledVector(this.right, this.x).addScaledVector(this.up, this.y);
    }
    return true;
  }
}

export class SunShadows {
  /** Everything that moves and throws a shadow, and nothing else. */
  readonly movers = new Group();
  private readonly visitor: RovingMap;
  private readonly near: RovingMap;
  private readonly place = new Vector3();
  private stillDirty = true;
  private visitorDirty = true;
  private moversDirty = true;
  private nearDirty = false;

  /** `sun` keeps the whole museum's map; its dark companions join `scene` after it. */
  constructor(renderer: WebGLRenderer, scene: Scene, sun: DirectionalLight, toSun: Vector3, casters: Box3) {
    this.movers.name = 'movers';
    scene.add(this.movers);
    const limit = renderer.capabilities.maxTextureSize;
    const still = [sun];
    const moving: DirectionalLight[] = [];
    let visitor: RovingMap | null = null, near: RovingMap | null = null;
    for (const { name, box: region, texels, moves, follows } of REGIONS) {
      const light = new DirectionalLight(0x000000, 0);
      light.name = name;
      light.castShadow = true;
      const fit = fitRegion(region, casters, toSun);
      light.position.copy(fit.position);
      light.target.position.copy(fit.target);
      const { shadow } = light;
      const { camera } = shadow;
      camera.up.copy(fit.up);
      camera.left = -fit.width / 2;
      camera.right = fit.width / 2;
      camera.bottom = -fit.height / 2;
      camera.top = fit.height / 2;
      camera.near = 0.1;
      camera.far = fit.depth;
      camera.updateProjectionMatrix();
      const size = Math.min(texels, limit);
      shadow.mapSize.set(size, size);
      shadow.normalBias = (OFF_SURFACE * Math.max(fit.width, fit.height)) / size;
      shadow.bias = -0.004 / fit.depth;
      scene.add(light, light.target);
      const roving = follows ? new RovingMap(light, fit.up, toSun, (2 * fit.width) / size, (2 * fit.height) / size, moves ? null : casters, moves ? STRAY_MOVING : STRAY) : null;
      if (roving !== null && !moves) visitor = roving;
      else (moves ? moving : still).push(light);
      if (roving !== null && moves) near = roving;
    }
    if (visitor === null || near === null) throw new Error('SunShadows: a map that follows the visitor is missing.');
    this.visitor = visitor;
    this.near = near;
    sun.shadow.normalBias = (OFF_SURFACE * Math.max(sun.shadow.camera.right - sun.shadow.camera.left, sun.shadow.camera.top - sun.shadow.camera.bottom)) / sun.shadow.mapSize.x;

    // three.js draws shadow maps at the start of a render, all lights with all objects. Which light sees what is decided here.
    const { shadowMap } = renderer;
    const draw = shadowMap.render.bind(shadowMap);
    const around = [visitor.light], close = [near.light];
    // The layers whose shadows fall, which three.js asks the picture's camera for: what waits for its own program throws one already (../arrivals.ts).
    const seen = new Camera();
    seen.layers.enable(WAITING_LAYER);
    const refresh = (rendered: Scene): void => {
      if (rendered !== scene) scene.updateMatrixWorld();
      const { visible } = this.movers;
      if (this.stillDirty || this.visitorDirty) {
        this.movers.visible = false;
        shadowMap.needsUpdate = true;
        draw(this.stillDirty ? [...still, ...around] : around, scene, seen);
        this.movers.visible = visible;
      }
      const moved = this.stillDirty || this.moversDirty;
      if (moved || this.nearDirty) {
        shadowMap.needsUpdate = true;
        draw(moved ? moving : close, this.movers as unknown as Scene, seen);
      }
      shadowMap.needsUpdate = false;
      this.stillDirty = false;
      this.visitorDirty = false;
      this.moversDirty = false;
      this.nearDirty = false;
    };
    shadowMap.render = (lights: Light[], rendered: Scene): void => {
      // A picture without the sun in it (the clouds, a reflection map) leaves the maps for the next that has it.
      if (lights.length === 0) return;
      if (this.stillDirty || this.visitorDirty || this.moversDirty || this.nearDirty) refresh(rendered);
      // Pack once per picture after any redraw, in the order of the directional lights, including when a mirror draws first.
      let offset = 0;
      for (const light of lights) {
        if (!(light instanceof DirectionalLight)) continue;
        light.shadow.matrix.toArray(sunMatrices, offset);
        offset += 16;
      }
    };
  }

  /** Whether drawing the next reflection can ask the sun to draw the whole building, including rooms outside the reflection. */
  get needsBuilding(): boolean {
    return this.stillDirty || this.visitorDirty;
  }

  /** The model or its cut changed: every map is drawn again with the next frame. */
  changed(): void {
    this.stillDirty = true;
  }

  /** Something among the movers moved. */
  moved(): void {
    this.moversDirty = true;
  }

  /** The visitor's eye is at `eye` and looks along `toward`: call before each frame. */
  follow(eye: Vector3, toward?: Vector3): void {
    if (this.visitor.follow(eye)) this.visitorDirty = true;
    const { place } = this;
    place.copy(eye);
    if (toward !== undefined) place.addScaledVector(toward, AHEAD);
    if (this.near.follow(place.clamp(GOING.min, GOING.max))) this.nearDirty = true;
  }
}
