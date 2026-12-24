/**
 * Approximate the warm overhead lighting in display cases with the standard material's own
 * diffuse and specular response. The direction is fixed in the building. Limiting this light to
 * objects keeps it off the walls and out of the scene's light loop. Pictures have their own fill.
 * Its strength is a spotlight's beside a gallery's lamps on the page, where a unit of light is 10,000 lux and the traced field (src/viewer/light/)
 * lights the room; the parts viewer has no field and shows the lamp at full strength in its studio light.
 */
export function exhibitLamp(direction: string, colour: string): string {
  return /* glsl */ `
  IncidentLight exhibit;
  exhibit.visible = true;
  exhibit.direction = ${direction};
  exhibit.color = ${colour};
  #ifdef USE_LIGHT_PROBES_GRID
    exhibit.color *= .24;
  #endif
  RE_Direct(exhibit, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
`;
}

/** GLSL for the brightness of the place, about a pale wall's: the traced field's mean here, or the parts viewer's studio, 1. For what a shader paints instead of mirroring. */
export const ROOM_LIGHT = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
  float roomLight = 1.2 * dot(fieldMean, vec3(.2126, .7152, .0722));
#else
  float roomLight = 1.;
#endif
`;

/** The mean light of a dim ordinary gallery: a tenth of those outside the Egyptian ones had less in the traced light this was read from. */
const ORDINARY = 0.02;

/**
 * GLSL that turns `spot`, the colour of a lamp drawn in one material, down in a room dimmer than most, and gives it more of that room's colour. Left as strong
 * in the Egyptian galleries, which have a tenth of the others' light, a work's own spot was nearly all its light, and the gilt of a frame there glowed.
 */
export const asTheRoom = (spot: string): string => /* glsl */ `
  #ifdef USE_LIGHT_PROBES_GRID
    float roomLevel = dot(fieldMean, vec3(.2126, .7152, .0722));
    float ordinary = min(1., roomLevel / ${ORDINARY.toFixed(3)});
    ${spot} *= ordinary * mix(sqrt(fieldMean / max(roomLevel, 1e-6)), vec3(1.), ordinary);
  #endif
`;

export const exhibitLight = exhibitLamp('mat3(viewMatrix) * normalize(vec3(.48, .8, .36))', 'vec3(1.32, 1.22, 1.09)');
