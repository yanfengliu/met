/**
 * Which corner of a triangle gives the value that a shader's `flat` input has across it. WebGL takes the last corner and Direct3D the first, so ANGLE puts a
 * geometry shader into every program with a `flat` input: about 4 ms each on the browser's one graphics thread, the first time it is drawn with, and time in
 * every frame after. No `flat` value here differs between the corners of a triangle (each is an instance's, or a level face's), so the first will do.
 */
interface ProvokingVertex {
  readonly FIRST_VERTEX_CONVENTION_WEBGL: number;
  provokingVertexWEBGL(mode: number): void;
}

/** Takes `flat` values from the first corner, where the browser can. */
export function flatFromFirstCorner(gl: { getExtension(name: string): unknown }): void {
  const convention = gl.getExtension('WEBGL_provoking_vertex') as ProvokingVertex | null;
  convention?.provokingVertexWEBGL(convention.FIRST_VERTEX_CONVENTION_WEBGL);
}
