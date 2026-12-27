import type { Look } from './looks';
export const FONT = '"Archivo SemiCondensed","Archivo",sans-serif';
export const WORK = [['Data', 'annotation'], ['Software', 'projects'], ['Grain', 'trading']];
export const HALF = Math.PI / 3 - 0.035, IN = 0.45, OUT = 0.88;
export const ANGLE = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / 3; // canvas angle: the three places, clockwise from the top
type C = CanvasRenderingContext2D;
/** A ring segment with rounded corners. */
export function segment(c: { moveTo(x: number, y: number): void; lineTo(x: number, y: number): void }, mid: number, half: number, r0: number, r1: number, q: number) {
  const pts: [number, number][] = [], corner = (r: number, a: number, rs: number, as: number) => { for (let k = 0; k <= 6; k++) { const t = (k / 6) * Math.PI / 2; pts.push([r + rs * q * (1 - Math.sin(t)) , a + as * (q / r) * (1 - Math.cos(t))]); } };
  const arc = (r: number, a: number, b: number) => { for (let k = 0; k <= 40; k++) pts.push([r, a + ((b - a) * k) / 40]); }, o = half - q / r1, n = half - q / r0;
  arc(r1, mid - o, mid + o); { const t: [number, number][] = []; for (let k = 1; k <= 6; k++) { const u = (k / 6) * Math.PI / 2; t.push([r1 - q + q * Math.cos(u), mid + o + (q / r1) * Math.sin(u)]); } pts.push(...t); }
  for (let k = 0; k < 6; k++) { const u = (k / 6) * Math.PI / 2; pts.push([r0 + q - q * Math.sin(u), mid + n + (q / r0) * Math.cos(u)]); } arc(r0, mid + n, mid - n);
  for (let k = 1; k <= 6; k++) { const u = (k / 6) * Math.PI / 2; pts.push([r0 + q - q * Math.cos(u), mid - n - (q / r0) * Math.sin(u)]); } for (let k = 0; k < 6; k++) { const u = (k / 6) * Math.PI / 2; pts.push([r1 - q + q * Math.sin(u), mid - o - (q / r1) * Math.cos(u)]); }
  void corner; pts.forEach(([r, a], i) => (i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r)));
}
function icon(c: C, i: number, x: number, y: number, s: number, col: string) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 0.13; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (i === 0) { c.moveTo(-0.9, -0.5); c.lineTo(0.35, -0.5); c.lineTo(0.95, 0); c.lineTo(0.35, 0.5); c.lineTo(-0.9, 0.5); c.closePath(); c.stroke(); c.beginPath(); c.arc(0.38, 0, 0.12, 0, 7); c.fill(); }
  else if (i === 1) { c.moveTo(-0.5, -0.5); c.lineTo(-1, 0); c.lineTo(-0.5, 0.5); c.moveTo(0.5, -0.5); c.lineTo(1, 0); c.lineTo(0.5, 0.5); c.moveTo(0.17, -0.62); c.lineTo(-0.17, 0.62); c.stroke(); }
  else { c.moveTo(-0.6, -0.72); c.lineTo(0.6, -0.72); c.lineTo(0.6, 0.72); c.lineTo(0.3, 0.55); c.lineTo(0, 0.72); c.lineTo(-0.3, 0.55); c.lineTo(-0.6, 0.72); c.closePath(); c.moveTo(-0.28, -0.32); c.lineTo(0.28, -0.32); c.moveTo(-0.28, 0.05); c.lineTo(0.28, 0.05); c.stroke(); }
  c.restore();
}
/** The printed dial: his three kinds of work around one check. */
export function paintDial(cv: HTMLCanvasElement, S: number, k: Look) {
  cv.width = cv.height = S; const c = cv.getContext('2d')!, R = S / 2; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = k.dialEdge; c.fillRect(0, 0, S, S); c.translate(R, R);
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, big = i % 10 === 0; c.strokeStyle = big ? k.print : k.faint; c.lineWidth = R * (big ? 0.007 : 0.004); c.beginPath(); c.moveTo(Math.cos(a) * R * 0.965, Math.sin(a) * R * 0.965); c.lineTo(Math.cos(a) * R * (big ? 0.92 : 0.935), Math.sin(a) * R * (big ? 0.92 : 0.935)); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  WORK.forEach(([a, b], i) => {
    const m = ANGLE(i); c.beginPath(); segment(c, m, HALF, R * IN, R * OUT, R * 0.05); c.closePath(); c.fillStyle = k.dial; c.fill();
    const x = Math.cos(m) * R * 0.655, y = Math.sin(m) * R * 0.655 + (i ? -R * 0.03 : -R * 0.005); icon(c, i, x, y - R * 0.135, R * 0.062, k.odd2);
    c.fillStyle = k.print; c.font = `600 ${R * 0.118}px ${FONT}`; c.fillText(a, x, y + R * 0.035); c.fillText(b, x, y + R * 0.145);
  });
  c.beginPath(); c.arc(0, 0, R * 0.36, 0, 7); c.fillStyle = k.hub; c.fill();
  c.strokeStyle = k.odd; c.lineWidth = R * 0.05; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-R * 0.115, -R * 0.05); c.lineTo(-R * 0.03, R * 0.035); c.lineTo(R * 0.13, -R * 0.135); c.stroke();
  c.fillStyle = k.hubInk; c.font = `600 ${R * 0.078}px ${FONT}`; c.fillText('Checked', 0, R * 0.17);
}
/** The rupee mark on the post in the trading layer. */
export function paintCoin(cv: HTMLCanvasElement, S: number, k: Look) { cv.width = cv.height = S; const c = cv.getContext('2d')!; c.fillStyle = k.accent.color; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2); c.scale(S / 2, S / 2); c.strokeStyle = k.coinInk; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 0.035; c.beginPath(); c.arc(0, 0, 0.8, 0, 7); c.stroke(); c.lineWidth = 0.1; c.beginPath(); c.moveTo(-0.32, -0.48); c.lineTo(0.34, -0.48); c.moveTo(-0.32, -0.22); c.lineTo(0.34, -0.22); c.moveTo(-0.32, -0.48); c.lineTo(-0.1, -0.48); c.bezierCurveTo(0.26, -0.48, 0.26, 0.05, -0.1, 0.05); c.lineTo(-0.3, 0.05); c.lineTo(0.18, 0.55); c.stroke(); }
