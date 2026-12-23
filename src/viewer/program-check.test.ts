/** The programs' check (./program-check.ts): it never asks after a program the driver still works on, asks after each once, and reports one that failed. */
import type { WebGLRenderer } from 'three';
import { expect, it } from 'vitest';

import { ProgramCheck } from './program-check.js';

function made(name: string, links: boolean) {
  return { name, program: { links }, vertexShader: `${name} vertex`, fragmentShader: `${name} fragment`, done: false, isReady() { return this.done; } };
}

it('waits for the driver, asks once, and reports a program that failed with its logs', () => {
  const programs = [made('stone', true), made('glass', false)];
  const asked: unknown[] = [], said: string[] = [];
  const gl = {
    LINK_STATUS: 1, isContextLost: () => false,
    getProgramParameter: (program: { links: boolean }) => { asked.push(program); return program.links; },
    getProgramInfoLog: () => 'link: no', getShaderInfoLog: (shader: string) => (shader === 'glass fragment' ? 'ERROR: 0:7\n' : ''),
  };
  const renderer = { debug: { checkShaderErrors: true }, info: { programs }, getContext: () => gl } as unknown as WebGLRenderer;
  const check = new ProgramCheck(renderer, (message) => { said.push(message); });
  expect(renderer.debug.checkShaderErrors).toBe(false);
  check.frame();
  expect(asked).toEqual([]);
  for (const program of programs) program.done = true;
  check.frame();
  check.frame();
  expect(asked).toEqual(programs.map(({ program }) => program));
  expect(said).toEqual(['The shader program "glass" failed to link, so what it draws is missing. link: no ERROR: 0:7']);
});
