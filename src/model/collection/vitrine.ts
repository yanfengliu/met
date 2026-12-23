/** Glazed hoods, modelled after the exposed green cut edges and recessed base tracks in
 * interior-images.md #P7. Keep one closed, tagged solid for collisions, selection and section cuts.
 * Its front faces give one transparent layer with a view-dependent reflection. */
import { MeshStandardMaterial } from 'three';

import { ROOM_LIGHT } from './exhibit-light.js';

const varying = /* glsl */ `
  varying vec3 vPane;
  flat varying vec3 vPaneHalf;
  flat varying vec3 vPaneAxis;
`;

const vertex = /* glsl */ `
  vPaneHalf = .5 * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vPane = (position - vec3(0., .5, 0.)) * 2. * vPaneHalf;
  vPaneAxis = abs(normal);
`;

/** Distances to the two closest edges on this face, in metres. Convolve each strip with
 * an estimate of the pixel width, including at oblique angles and across small distant cases. */
const glass = /* glsl */ `
  vec3 jamb = vPaneHalf - abs(vPane) + 4. * vPaneAxis;
  float edge = max(0., min(min(jamb.x, jamb.y), jamb.z));
  float floorGap = vPaneHalf.y + vPane.y;
  float pixel = max(.0001, .55 * fwidth(edge));
  float dyPane = max(.0001, .55 * fwidth(floorGap));
  float seam = clamp((.005 - edge + pixel) / (2. * pixel), 0., min(1., .005 / pixel));
  float bevel = clamp((.0014 - abs(edge - .004) + pixel) / (2. * pixel), 0., min(1., .0014 / pixel));
  float track = clamp((.014 - floorGap + dyPane) / (2. * dyPane), 0., min(1., .014 / dyPane));
  float lip = clamp((.0012 - abs(floorGap - .011) + dyPane) / (2. * dyPane), 0., min(1., .0012 / dyPane));

  float incidence = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
  float fresnel = .029 + .79 * pow(1. - incidence, 5.);
  // The case reflects the museum's room illumination. The physical shader has already
  // weighted its specular term by Fresnel. Keep that highlight when blending the pane.
  vec3 pane = .34 * totalDiffuse + totalSpecular / max(.04, fresnel);
  vec3 rim = vec3(.024, .113, .099) + .83 * bevel * vec3(.57, .86, .79);
  vec3 channel = vec3(.06, .053, .043) + lip * vec3(.47, .415, .32);
  ${ROOM_LIGHT}
  outgoingLight = mix(mix(pane, rim * roomLight, seam), channel * roomLight, track);
  // A camera inspecting the object can cross a corner of the hood. Fade the few
  // centimetres just in front of the near plane before a cut edge fills the lens.
  diffuseColor.a = mix(mix(fresnel, .76, seam), .99, track) * smoothstep(.045, .10, vViewPosition.z);
`;

export const vitrineGlass = new MeshStandardMaterial({
  name: 'collectionVitrineGlass', color: 0xdfe8ea, roughness: .09, transparent: true, depthWrite: false,
});
vitrineGlass.userData['castShadow'] = false;
vitrineGlass.customProgramCacheKey = () => 'met-vitrine';
vitrineGlass.onBeforeCompile = (shader) => {
  shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex);
  shader.fragmentShader = varying + shader.fragmentShader.replace('#include <opaque_fragment>', glass + '\n#include <opaque_fragment>');
};
