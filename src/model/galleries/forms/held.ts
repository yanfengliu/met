/** What figures hold in their hands, each about the grip at its origin, the hand's knuckles to +Z and the thing standing up. Metres on a figure 1.75 m tall. Worker-safe. */
import { I3, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast } from './cast.js';
import { leaf } from './hair.js';

export type Held = 'staff' | 'spear' | 'sword' | 'bow' | 'bowl' | 'lotus' | 'vase' | 'book' | 'scroll' | 'trident' | 'drum' | 'fire' | 'conch' | 'wheel' | 'club' | 'cup' | 'cross' | 'palm' | 'torch' | 'shield' | 'lyre' | 'bird' | 'axe' | 'willow' | 'orb' | 'sceptre'
  | 'fruit' | 'jewel' | 'child' | 'flute' | 'mask' | 'horn' | 'bell' | 'noose' | 'model' | 'pipe' | 'wreath';

const pole = (cast: Cast, lo: number, hi: number, r: number): void => { cast.bar([[0, lo, 0], [0, (lo + hi) / 2, 0], [0, hi, 0]], [r, r, r * 0.9], 7); };

/** `down` is how far under the hand the ground lies. */
export function held(cast: Cast, what: Held, down: number): void {
  switch (what) {
    case 'staff': pole(cast, -down, 0.5, 0.014); cast.ball([0, 0.52, 0], [0.026, 0.034, 0.026], 8, 6); break;
    case 'spear': pole(cast, -down, 0.72, 0.011); cast.bar([[0, 0.7, 0], [0, 0.76, 0], [0, 0.9, 0]], [0.012, 0.03, 0.002], 6, { flat: 0.3 }); break;
    case 'trident': pole(cast, -Math.min(down, 0.5), 0.34, 0.01); for (const s of [-1, 0, 1]) cast.bar([[0, 0.32, 0], [s * 0.05, 0.37, 0], [s * 0.05, 0.5 + (s === 0 ? 0.05 : 0), 0]], [0.01, 0.011, 0.002], 5, { flat: 0.6 }); break;
    case 'sword': cast.bar([[0, -0.06, 0], [0, 0.05, 0]], [0.013, 0.012], 7); cast.box([-0.06, 0.05, -0.012], [0.06, 0.066, 0.012]); cast.bar([[0, 0.066, 0], [0, 0.5, 0], [0, 0.62, 0]], [0.021, 0.018, 0.002], 6, { flat: 0.28 }); cast.ball([0, -0.075, 0], [0.018, 0.018, 0.018], 7, 5); break;
    case 'bow': cast.bar([[0, -0.42, 0.1], [0, -0.3, 0.03], [0, 0, -0.03], [0, 0.3, 0.03], [0, 0.42, 0.1]], [0.005, 0.012, 0.014, 0.012, 0.005], 6); break;
    case 'bowl': cast.turn([[0.03, -0.01], [0.055, 0.008], [0.082, 0.05], [0.086, 0.074, 1], [0.078, 0.074, 1], [0.05, 0.02], [0, 0.012]], 16); break;
    case 'cup': cast.turn([[0.03, -0.03], [0.03, -0.024, 1], [0.009, -0.014], [0.009, 0.03], [0.032, 0.05], [0.04, 0.1, 1], [0.036, 0.1, 1], [0, 0.05]], 12); break;
    case 'vase': cast.turn([[0.028, -0.09], [0.03, -0.08, 1], [0.05, -0.03], [0.053, 0.005], [0.03, 0.04], [0.014, 0.06], [0.014, 0.09], [0.026, 0.1, 1], [0, 0.1]], 12); break;
    case 'willow': pole(cast, -0.05, 0.12, 0.006); for (let i = 0; i < 9; i += 1) leaf(cast, [0, 0.03 + i * 0.03, 0], i * 137, 40 - i * 3, 0.03, 0.1, 0.006); break;
    case 'lotus': cast.bar([[0, -0.12, 0], [0.02, 0.02, 0.01], [0.0, 0.2, 0.0]], [0.006, 0.007, 0.007], 5); for (let i = 0; i < 9; i += 1) leaf(cast, [0, 0.19, 0], i * 40, i % 2 ? 48 : 22, 0.05, 0.1, 0.01); cast.ball([0, 0.22, 0], [0.024, 0.026, 0.024], 7, 5); break;
    case 'palm': cast.bar([[0, -0.1, 0], [0.01, 0.2, 0], [0.06, 0.46, 0]], [0.009, 0.01, 0.003], 5); for (let i = 0; i < 14; i += 1) cast.put([0.005 + i * 0.003, 0.08 + i * 0.026, 0], rotZ(i % 2 ? 48 : -48), 1, () => { cast.bar([[0, 0, 0], [0, 0.07, 0], [0, 0.13, 0]], [0.004, 0.009, 0.001], 4, { flat: 0.3 }); }); break;
    case 'book': cast.put([0, 0.03, 0.02], rotX(-14), 1, () => { cast.box([-0.06, -0.08, -0.018], [0.06, 0.08, 0.018]); cast.box([-0.066, -0.086, -0.024], [0.066, 0.086, -0.018]); cast.box([-0.066, -0.086, 0.018], [0.066, 0.086, 0.024]); }); break;
    case 'scroll': cast.put([0, 0, 0], rotZ(90), 1, () => { cast.bar([[0, -0.1, 0], [0, 0.1, 0]], [0.02, 0.02], 9); }); break;
    case 'drum': cast.turn([[0.035, -0.07], [0.04, -0.066, 1], [0.012, 0], [0.04, 0.066], [0.035, 0.07, 1], [0, 0.07]], 12); break;
    case 'fire': cast.turn([[0.03, -0.02], [0.05, 0.01, 1], [0.04, 0.02]], 10); for (const s of [-1, 0, 1]) cast.bar([[s * 0.018, 0.01, 0], [s * 0.03, 0.05, 0], [s * 0.012, s === 0 ? 0.15 : 0.1, 0]], [0.018, 0.018, 0.002], 6, { flat: 0.7 }); break;
    case 'conch': cast.bar([[0, -0.05, 0], [0, 0, 0], [0, 0.05, 0], [0, 0.09, 0]], [0.008, 0.036, 0.026, 0.004], 9); break;
    case 'wheel': cast.put([0, 0.07, 0], rotX(90), 1, () => { cast.turn([[0.05, -0.006], [0.07, -0.006], [0.072, 0], [0.07, 0.006], [0.05, 0.006], [0.05, -0.006]], 18); }); for (let i = 0; i < 4; i += 1) cast.put([0, 0.07, 0], rotZ(i * 45), 1, () => { cast.bar([[0, -0.052, 0], [0, 0.052, 0]], [0.005, 0.005], 4); }); break;
    case 'club': cast.bar([[0, -0.36, 0], [0, 0.03, 0], [0, 0.1, 0]], [0.045, 0.018, 0.02], 9); break;
    case 'cross': pole(cast, -Math.min(down, 0.4), 0.3, 0.011); cast.bar([[-0.09, 0.2, 0], [0.09, 0.2, 0]], [0.011, 0.011], 6); break;
    case 'torch': cast.bar([[0, -0.2, 0], [0, 0.06, 0], [0, 0.1, 0]], [0.012, 0.024, 0.036], 8); cast.bar([[0, 0.1, 0], [0, 0.15, 0], [0.01, 0.24, 0]], [0.034, 0.034, 0.003], 7); break;
    case 'shield': cast.put([0, 0.02, 0.05], rotX(80), 1, () => { cast.turn([[0, -0.01], [0.26, -0.01], [0.27, 0.004, 1], [0.25, 0.016], [0.16, 0.05], [0.05, 0.068], [0, 0.07]], 24); }); break;
    case 'lyre': for (const s of [-1, 1]) cast.bar([[s * 0.05, -0.02, 0], [s * 0.1, 0.1, 0], [s * 0.07, 0.24, 0], [s * 0.1, 0.32, 0]], [0.014, 0.013, 0.01, 0.008], 6); cast.bar([[-0.1, 0.29, 0], [0.1, 0.29, 0]], [0.008, 0.008], 6); cast.ball([0, -0.04, 0], [0.085, 0.06, 0.035], 12, 6); for (let i = -2; i <= 2; i += 1) cast.bar([[i * 0.012, 0, 0.02], [i * 0.02, 0.29, 0.005]], [0.0018, 0.0018], 3); break;
    case 'bird': cast.ball([0, 0.05, 0.01], [0.034, 0.036, 0.062], 9, 6); cast.ball([0, 0.1, 0.06], [0.021, 0.022, 0.024], 7, 5); cast.bar([[0, 0.05, -0.04], [0, 0.035, -0.13]], [0.024, 0.02], 5, { front: [0, 1, 0], flat: 0.3 }); break;
    case 'axe': pole(cast, -0.12, 0.2, 0.009); cast.put([0, 0.16, 0], rotY(90), 1, () => { cast.bar([[0, 0, 0], [0.05, 0, 0], [0.09, 0.005, 0]], [0.018, 0.034, 0.055], 6, { front: [0, 0, 1], flat: 0.25 }); }); break;
    case 'orb': cast.ball([0, 0.06, 0], [0.055, 0.055, 0.055], 12, 8); cast.bar([[0, 0.11, 0], [0, 0.17, 0]], [0.006, 0.006], 5); cast.bar([[-0.025, 0.145, 0], [0.025, 0.145, 0]], [0.006, 0.006], 5); break;
    case 'fruit': cast.ball([0, 0.035, 0], [0.034, 0.033, 0.034], 10, 7); break;
    case 'jewel': cast.bar([[0, 0, 0], [0, 0.035, 0], [0, 0.09, 0]], [0.012, 0.034, 0.002], 9); break;
    case 'sceptre': pole(cast, -0.2, 0.26, 0.008); cast.ball([0, 0.28, 0], [0.024, 0.034, 0.024], 8, 6); break;
    case 'flute': cast.bar([[-0.3, 0.02, 0], [0.12, 0.02, 0]], [0.009, 0.009], 7); break;
    case 'horn': cast.bar([[0, -0.05, 0], [0.03, 0.1, 0], [0.12, 0.2, 0], [0.24, 0.22, 0]], [0.006, 0.02, 0.034, 0.05], 9); break;
    case 'mask': cast.ball([0, 0.06, 0.02], [0.075, 0.1, 0.03], 10, 7); break;
    case 'bell': cast.turn([[0.03, -0.04], [0.034, -0.03, 1], [0.024, 0.01], [0.012, 0.02], [0.012, 0.07], [0, 0.074]], 10); break;
    case 'noose': cast.bar(Array.from({ length: 13 }, (_, i): V3 => [0.05 * Math.sin((i / 12) * 6.28), 0.07 + 0.06 * Math.cos((i / 12) * 6.28), 0]), Array.from({ length: 13 }, () => 0.006), 5, { open: true }); break;
    case 'model': cast.box([-0.05, 0, -0.035], [0.05, 0.08, 0.035]); cast.put([0, 0.08, 0], I3, 1, () => { cast.bar([[0, 0, 0], [0, 0.07, 0]], [0.05, 0.004], 4); }); break;
    case 'pipe': cast.bar([[0, -0.03, 0.02], [0, 0.02, 0.1], [0, 0.03, 0.2]], [0.008, 0.007, 0.006], 5); cast.ball([0, 0.03, 0.21], [0.016, 0.022, 0.016], 7, 5); break;
    case 'wreath': cast.bar(Array.from({ length: 17 }, (_, i): V3 => [0.08 * Math.sin((i / 16) * 6.28), 0.08 * Math.cos((i / 16) * 6.28), 0]), Array.from({ length: 17 }, (_, i) => 0.012 + 0.005 * (i % 2)), 5, { open: true }); break;
    case 'child': break;
  }
}
