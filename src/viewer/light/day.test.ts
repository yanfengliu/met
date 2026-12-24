import { ShaderChunk } from 'three';
import { describe, expect, it } from 'vitest';

import { sunDirection, SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG } from '../sun.js';
import { ClearSky, SUN_LIGHT } from './daylight.js';
import { curve, film, release, squeeze, uncurve } from './film.js';
import { installField } from './field-shader.js';
import { FIELD_GRIDS, FIELD_OPEN } from './field-shape.js';
import { installFrame } from './frame-shader.js';
import { installSunShadows } from './sun-shadows.js';

const sun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
const day = new ClearSky([sun.x, sun.y, sun.z]);
const bright = (c: readonly number[]): number => 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);

describe('the day', () => {
  it('lays about 90,000 lux on open ground, a fifth to a third of it from the sky', () => {
    const all = bright(day.onGround());
    const beam = bright(SUN_LIGHT) * sun.y;
    expect(all).toBeGreaterThan(7.5);
    expect(all).toBeLessThan(10.5);
    expect((all - beam) / all).toBeGreaterThan(0.18);
    expect((all - beam) / all).toBeLessThan(0.34);
  });
  it('lights open ground with the colour of a real clear sky, about 10,500 K, whatever blue a photograph shows', () => {
    const [r, g, b] = day.onGround().map((v, k) => v - (SUN_LIGHT[k] ?? 0) * sun.y) as [number, number, number];
    expect(r / g).toBeGreaterThan(0.76);
    expect(r / g).toBeLessThan(0.82);
    expect(b / g).toBeGreaterThan(1.36);
    expect(b / g).toBeLessThan(1.5);
    // As bright from every side as it is drawn, and never bluer than daylight can be.
    for (const [x, y, z] of [[0, 1, 0], [0.6, 0.8, 0], [0, 0.28, -0.96]] as const) {
      expect(bright(day.mean(x, y, z)) / bright(day.drawn(x, y, z))).toBeCloseTo(1, 2);
      expect(day.mean(x, y, z)[0] / day.mean(x, y, z)[1]).toBeGreaterThan(0.65);
    }
  });
  it('is blue overhead, paler and brighter at the horizon, and has a value in every direction', () => {
    const top = day.blue(0, 1, 0);
    const low = day.blue(-0.999, 0.03, 0);
    expect(top[2] / top[0]).toBeGreaterThan(3);
    expect(low[2] / low[0]).toBeLessThan(top[2] / top[0]);
    expect(bright(low)).toBeGreaterThan(bright(top));
    for (let i = 0; i < 500; i += 1) {
      const y = i / 499;
      const s = Math.sqrt(1 - y * y);
      expect([...day.blue(s * Math.cos(i), y * 1.0000001, s * Math.sin(i))].every((v) => v > 0)).toBe(true);
    }
  });
});

describe('the film curve', () => {
  it('rises all the way, never past white, and undoes itself', () => {
    let last = -1;
    for (let x = 0; x < 9; x += 0.01) {
      const y = curve(x);
      expect(y).toBeGreaterThanOrEqual(last);
      expect(y).toBeLessThanOrEqual(1);
      last = y;
    }
    for (const y of [0.02, 0.18, 0.5, 0.9]) expect(curve(uncurve(y))).toBeCloseTo(y, 4);
  });
  it('keeps grey grey, and a colour\'s order of parts', () => {
    const grey = film([0.4, 0.4, 0.4]);
    expect(Math.max(...grey) - Math.min(...grey)).toBeLessThan(1e-9);
    const red = film([0.6, 0.2, 0.1]);
    expect(red[0]).toBeGreaterThan(red[1]);
    expect(red[1]).toBeGreaterThan(red[2]);
  });
});

describe('averaging the samples of a pixel', () => {
  it('leaves light the screen can show as it is, keeps the order of what is brighter, and gives it back', () => {
    for (const v of [0, 0.02, 0.5, 1]) expect(squeeze(v)).toBe(v);
    let last = 1;
    for (let v = 1.1; v < 60; v *= 1.2) {
      const s = squeeze(v);
      expect(s).toBeGreaterThan(last);
      expect(s).toBeLessThan(4);
      expect(release(s) / v).toBeCloseTo(1, 5);
      last = s;
    }
  });
  it('shows a dark bar\'s edge before a bright sky in steps the eye can tell apart', () => {
    const steps = [0, 1, 2, 3, 4].map((sky) => curve(release((sky * squeeze(30) + (4 - sky) * squeeze(0.03)) / 4)));
    for (let i = 1; i < 4; i += 1) expect((steps[i] ?? 0) - (steps[i - 1] ?? 0), `step ${String(i)}`).toBeGreaterThan(0.08);
    const plain = [0, 1, 2, 3, 4].map((sky) => curve((sky * 30 + (4 - sky) * 0.03) / 4));
    expect((plain[2] ?? 0) - (plain[1] ?? 0), 'averaged as raw light the second step is lost').toBeLessThan(0.03);
  });
});

describe('three.js\'s shader library', () => {
  it('takes the field, the frame and the sun\'s maps once, however often they are installed', () => {
    const read = (): string => JSON.stringify(ShaderChunk);
    const plain = read();
    const install = (): void => {
      installFrame();
      installSunShadows();
      installField(FIELD_GRIDS, FIELD_OPEN);
    };
    install();
    const once = read();
    install();
    expect(once).not.toBe(plain);
    expect(read()).toBe(once);
    expect(ShaderChunk.lights_fragment_begin).toContain('sunShare()');
    expect(ShaderChunk.lights_pars_begin, 'a material may ask for the sun in its own light function').toContain('float sunShare();');
    expect(ShaderChunk.lights_fragment_begin.match(/RE_Direct\( directLight/g)?.length, 'one sun, not one a map').toBeLessThanOrEqual(4);
    expect(ShaderChunk.fog_fragment).toBe('');
  });
});
