import { Euler, Quaternion } from 'three';
/** One still of the film. at: height of the four layers. x, y: where the object stands, as parts of half the screen. s: size. T holds the same for tall screens. */
type Shot = { at: number[]; turn: number; spin: number; x: number; y: number; s: number; T: [y: number, s: number]; q: Quaternion };
const turn = (rx: number, ry: number, rz: number, order: 'XYZ' | 'YXZ' | 'ZXY' = 'YXZ') => new Quaternion().setFromEuler(new Euler(rx, ry, rz, order));
const SHUT = [0.31, 0.17, 0.05, -0.55], OPEN = [1.52, 0.26, -0.9, -2.1], front = turn(1.33, -0.56, 0);
export const SHOTS: Shot[] = [
  /* 0 the opening */ { at: SHUT, turn: 0, spin: 0, x: 0.42, y: 0.05, s: 1, T: [0.36, 0.94], q: front },
  /* 1 opened into layers */ { at: OPEN, turn: 2, spin: 1.2, x: 0.2, y: 0.045, s: 0.7, T: [0.3, 0.8], q: turn(0.56, 0, -0.16, 'ZXY') },
  /* 2, 3 annotation */ { at: [6.5, 0, -6, -8], turn: 2, spin: 1.9, x: 0.4, y: 0.04, s: 1.12, T: [0.32, 1.06], q: turn(0.86, -0.32, -0.1) }, { at: [6.5, 0, -6, -8], turn: 2, spin: 3.2, x: 0.4, y: 0.04, s: 1.2, T: [0.32, 1.12], q: turn(0.98, -0.2, -0.06) },
  /* 4, 5 software */ { at: [8, 6, 0, -6], turn: 2, spin: 3.4, x: 0.4, y: 0.02, s: 1.1, T: [0.32, 1.02], q: turn(0.72, 0.34, 0.1) }, { at: [8, 6, 0, -6], turn: 2, spin: 5.6, x: 0.4, y: 0.02, s: 1.2, T: [0.32, 1.1], q: turn(0.96, 0.14, 0.05) },
  /* 6, 7 trading */ { at: [9, 8, 7, -0.25], turn: 2, spin: 5.8, x: 0.4, y: 0.02, s: 1.08, T: [0.32, 1], q: turn(0.66, -0.36, -0.1) }, { at: [9, 8, 7, -0.25], turn: 2, spin: 8, x: 0.4, y: 0.02, s: 1.18, T: [0.32, 1.08], q: turn(0.94, -0.12, -0.04) },
  /* 8, 9 closed again */ { at: SHUT, turn: 0, spin: 0, x: 0.42, y: 0.05, s: 1, T: [0.36, 0.94], q: turn(1.12, -0.86, 0) }, { at: SHUT, turn: 0, spin: 0, x: 0.42, y: 0.05, s: 1.04, T: [0.36, 0.96], q: turn(1.38, -0.4, 0) },
];
const soft = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a: number, b: number, t: number) => a + (b - a) * t, part = (t: number, a: number, b: number) => soft(Math.min(1, Math.max(0, (t - a) / (b - a))));
/** Everything the scene needs at one point of the film. It depends on m alone, so scrolling back plays it backwards. */
export function shotAt(m: number, tall: boolean) {
  const i = Math.min(SHOTS.length - 2, Math.max(0, Math.floor(m))), t = Math.min(1, Math.max(0, m - i)), a = SHOTS[i], b = SHOTS[i + 1], e = i < 2 ? soft(t) : t, lift = i === 0 ? part(t, 0.28, 1) : e;
  const pointer = i === 0 ? part(t, 0.05, 0.22) + part(t, 0.4, 0.62) : mix(a.turn, b.turn, e);
  return { at: a.at.map((v, k) => mix(v, b.at[k], lift)), turn: pointer, spin: mix(a.spin, b.spin, e), x: tall ? 0 : mix(a.x, b.x, e), y: tall ? mix(a.T[0], b.T[0], e) : mix(a.y, b.y, e), s: tall ? mix(a.T[1], b.T[1], e) : mix(a.s, b.s, e), q: a.q.clone().slerp(b.q, e), close: m > 1.4 && m < 7.5 };
}
/** Where to stand still for people who ask for less motion. */
export const RESTS = [0, 1, 2.6, 4.6, 6.6, 9];
