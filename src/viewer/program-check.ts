/**
 * Says so when the driver could not link a shader program. three.js would read each program's log as it is first drawn with, which holds the page until the driver
 * has finished that program; this asks after each one once, when the driver says it is done.
 */
import type { WebGLRenderer } from 'three';

/** What three.js keeps of a program; its types leave out `isReady`. */
interface Program {
  readonly name: string;
  readonly program: WebGLProgram | undefined;
  readonly vertexShader: WebGLShader;
  readonly fragmentShader: WebGLShader;
  isReady(): boolean;
}

export class ProgramCheck {
  private readonly known = new WeakSet<Program>();

  constructor(private readonly renderer: WebGLRenderer, private readonly report: (message: string) => void = (message) => { console.error(message); }) {
    renderer.debug.checkShaderErrors = false;
  }

  /** Asks after the programs the driver has finished since the last call. */
  frame(): void {
    const gl = this.renderer.getContext();
    for (const made of (this.renderer.info.programs ?? []) as unknown as readonly Program[]) {
      const { program } = made;
      if (program === undefined || this.known.has(made) || !made.isReady()) continue;
      this.known.add(made);
      if (gl.getProgramParameter(program, gl.LINK_STATUS) === true || gl.isContextLost()) continue;
      const logs = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(made.vertexShader), gl.getShaderInfoLog(made.fragmentShader)];
      this.report(`The shader program "${made.name}" failed to link, so what it draws is missing. ${logs.map((log) => log?.trim() ?? '').filter((log) => log !== '').join(' ')}`);
    }
  }
}
