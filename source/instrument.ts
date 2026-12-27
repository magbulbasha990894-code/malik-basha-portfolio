import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Look, Metal } from './looks';
import { ANGLE, HALF, IN, OUT, paintCoin, paintDial, segment } from './dial';

export const R = 1.6;
type P = [x: number, y: number, r?: number];
/** Turns a cross-section into a solid. Every corner is rounded, because real machined edges are and they catch the light. */
let SEG = 144;
export function turned(points: P[], seg = SEG) {
  const out: THREE.Vector2[] = [], n = points.length;
  points.forEach((p, i) => {
    const r = p[2] ?? 0, a = points[(i + n - 1) % n], b = points[(i + 1) % n]; if (!r) { out.push(new THREE.Vector2(p[0], p[1])); return; }
    const c = new THREE.Vector2(p[0], p[1]), u = new THREE.Vector2(a[0], a[1]).sub(c), v = new THREE.Vector2(b[0], b[1]).sub(c), ru = Math.min(r, u.length() * 0.49), rv = Math.min(r, v.length() * 0.49); u.normalize().multiplyScalar(ru).add(c); v.normalize().multiplyScalar(rv).add(c);
    for (let k = 0; k <= 5; k++) { const t = k / 5, s = 1 - t; out.push(new THREE.Vector2(s * s * u.x + 2 * s * t * c.x + t * t * v.x, s * s * u.y + 2 * s * t * c.y + t * t * v.y)); }
  });
  out.push(out[0].clone());
  // keep flat faces flat: repeat points close to the ends of each straight run
  const fine: THREE.Vector2[] = []; out.forEach((p, i) => { fine.push(p); const q = out[i + 1]; if (q && p.distanceTo(q) > 0.03) { fine.push(p.clone().lerp(q, 0.02), p.clone().lerp(q, 0.98)); } });
  return new THREE.LatheGeometry(fine, seg);
}
export function teeth(n: number, r: number, depth: number, thick: number, hole: number, spokes = 0) {
  const s = new THREE.Shape(), step = (Math.PI * 2) / n; for (let i = 0; i < n; i++) { const a = i * step; for (const [f, q] of [[0, r - depth], [0.18, r - depth], [0.33, r], [0.62, r], [0.77, r - depth]] as const) { const x = Math.cos(a + f * step) * q, y = Math.sin(a + f * step) * q; if (i + f === 0) s.moveTo(x, y); else s.lineTo(x, y); } } s.closePath();
  const ring = (c: number) => { const h = new THREE.Path(); h.absarc(0, 0, c, 0, Math.PI * 2, true); s.holes.push(h); }; ring(hole);
  for (let i = 0; i < spokes; i++) { const h = new THREE.Path(), a0 = (i / spokes) * Math.PI * 2 + 0.16, a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.16, inner = hole + 0.12, outer = r - depth - 0.09; h.absarc(0, 0, outer, a0, a1, false); h.absarc(0, 0, inner, a1 - 0.1, a0 + 0.1, true); h.closePath(); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 28 }); g.rotateX(-Math.PI / 2); return g;
}
/** Joins the parts of a group that share a material and don't move on their own, so that each layer is a few draws instead of dozens. */
function bake(g: THREE.Object3D, keep: THREE.Object3D[] = []) {
  g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert(), sets = new Map<THREE.Material, THREE.BufferGeometry[]>(), gone: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => { if (keep.includes(o) || (o as THREE.InstancedMesh).isInstancedMesh) return; const m = o as THREE.Mesh; if (m.isMesh) { const q = m.geometry.clone().applyMatrix4(back.clone().multiply(m.matrixWorld)); if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); q.clearGroups(); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); const l = sets.get(m.material as THREE.Material); if (l) l.push(q); else sets.set(m.material as THREE.Material, [q]); gone.push(m); } o.children.forEach(walk); };
  g.children.forEach(walk); for (const m of gone) { m.geometry.dispose(); m.removeFromParent(); } for (const [m, l] of sets) g.add(new THREE.Mesh(mergeGeometries(l), m));
}
export const mat = () => new THREE.MeshPhysicalMaterial();

export function buildInstrument(opt: { dial: number; anisotropy: number; seg: number; light: boolean }) {
  SEG = opt.seg; const root = new THREE.Group(), M = { body: mat(), accent: mat(), plate: mat(), tile: mat(), works: mat(), gear: mat(), card: mat(), tray: mat(), sign: mat() }, shadowed = (o: THREE.Object3D) => o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const layer = () => { const g = new THREE.Group(); root.add(g); return g; }, put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, y = 0, x = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const face = layer(), labels = layer(), checks = layer(), records = layer();

  /* 1. text: the bezel, the printed dial and the glass */
  put(face, turned([[R - 0.21, 0.0], [R - 0.0, 0.0, 0.03], [R, 0.2, 0.12], [R - 0.13, 0.31, 0.06], [R - 0.21, 0.24, 0.02]]), M.body);
  put(face, teeth(160, R + 0.012, 0.022, 0.05, R - 0.14), M.accent, -0.058); put(face, turned([[R - 0.22, -0.31], [R - 0.055, -0.31, 0.01], [R - 0.055, -0.04], [R - 0.22, -0.04]]), M.body);
  const cv = document.createElement('canvas'), print = new THREE.CanvasTexture(cv); print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = opt.anisotropy;
  const dialMat = new THREE.MeshPhysicalMaterial({ map: print, roughness: 0.5, specularIntensity: 0.35 });
  put(face, turned([[0.001, 0.02], [R - 0.2, 0.02], [R - 0.2, 0.09], [0.001, 0.09]]), M.tray); const sheet = put(face, new THREE.CircleGeometry(R - 0.2, 128), dialMat, 0.095); sheet.rotation.x = -Math.PI / 2;
  const D = R - 0.2; put(face, turned([[D * 0.365, 0.092], [D * 0.392, 0.092], [D * 0.392, 0.118, 0.008], [D * 0.365, 0.118, 0.008]]), M.accent);
  const pointer = new THREE.Group(); face.add(pointer); { const s = new THREE.Shape(); s.moveTo(-0.055, 0.05); s.lineTo(0.055, 0.05); s.lineTo(0, -0.055); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, M.accent); o.position.set(0, 0.285, -(R - 0.125)); pointer.add(o);
    const f = new THREE.Shape(), h = new THREE.Path(); segment(f, Math.PI / 2, HALF + 0.012, D * (IN - 0.012), D * (OUT + 0.012), D * 0.06); segment(h, Math.PI / 2, HALF - 0.012, D * (IN + 0.012), D * (OUT - 0.012), D * 0.042); f.holes.push(h);
    const w = new THREE.ExtrudeGeometry(f, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); w.rotateX(-Math.PI / 2); const frame = new THREE.Mesh(w, M.accent); frame.position.y = 0.097; pointer.add(frame); }
  const glass = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 96, 24, 0, Math.PI * 2, 0, Math.asin((R - 0.205) / 5.2)), glass); dome.position.y = 0.235 - 5.2 * Math.cos(Math.asin((R - 0.205) / 5.2)); face.add(dome);

  /* 2. annotation: twelve tags on a plate, one of them different */
  put(labels, turned([[0.3, 0], [R - 0.13, 0, 0.02], [R - 0.13, 0.07, 0.025], [0.3, 0.07, 0.02]]), M.plate); put(labels, turned([[0.3, 0.06], [0.42, 0.06], [0.42, 0.12, 0.02], [0.3, 0.12, 0.02]]), M.accent);
  for (const q of [0.56, 1.36]) put(labels, turned([[q, 0.066], [q + 0.012, 0.066], [q + 0.012, 0.076], [q, 0.076]]), M.accent);
  const tag = new RoundedBoxGeometry(0.44, 0.1, 0.34, 5, 0.045), bar = new RoundedBoxGeometry(0.24, 0.012, 0.03, 2, 0.006), bar2 = new RoundedBoxGeometry(0.15, 0.012, 0.03, 2, 0.006);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.25, odd = i === 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 1.03, 0.115, Math.sin(a) * 1.03); g.rotation.y = -a + Math.PI / 2; labels.add(g); put(g, tag, odd ? M.accent : M.tile); put(g, bar, odd ? M.tray : M.plate, 0.052, -0.03, -0.055); put(g, bar2, odd ? M.tray : M.plate, 0.052, -0.075, 0.045); }

  /* 3. software: a train of gears that really mesh */
  put(checks, turned([[0.001, 0], [R - 0.13, 0, 0.02], [R - 0.13, 0.08, 0.025], [0.001, 0.08]]), M.works);
  for (const q of [1.2, 1.4]) put(checks, turned([[q, 0.076], [q + 0.01, 0.076], [q + 0.01, 0.084], [q, 0.084]]), M.tray);
  const m = 0.056, wheels: { o: THREE.Mesh; n: number; dir: number; off: number }[] = [], wheel = (n: number, x: number, z: number, y: number, mt: THREE.Material, dir: number, off: number, spokes: number, thick = 0.06) => { const o = put(checks, teeth(n, (m * n) / 2 + 0.036, 0.085, thick, 0.05, spokes), mt, y, x, z); wheels.push({ o, n, dir, off }); put(checks, turned([[0.001, 0], [0.085, 0], [0.085, thick + 0.05, 0.02], [0.001, thick + 0.05]], 40), M.accent === mt ? M.works : M.accent, y, x, z); };
  const N0 = 28, N1 = 18, N2 = 14, N3 = 12, at = (x: number, z: number, d: number, a: number) => [x + Math.cos(a) * d, z + Math.sin(a) * d] as const, a1 = -0.42, a2 = -1.9, a3 = -2.2, c0 = [-0.3, 0.52] as const, [x1, z1] = at(c0[0], c0[1], (m * (N0 + N1)) / 2, a1), [x2, z2] = at(x1, z1, (m * (N1 + N2)) / 2, a2), [x3, z3] = at(c0[0], c0[1], (m * (N0 + N3)) / 2, a3);
  const mesh = (na: number, off: number, nb: number, a: number) => -(a + Math.PI) - ((Math.PI * 2) / nb) * (1.45 + (a + off) / ((Math.PI * 2) / na)); // a tooth of one wheel sits in a gap of the next
  const o1 = mesh(N0, 0, N1, a1);
  wheel(N0, c0[0], c0[1], 0.1, M.gear, 1, 0, 0); wheel(N1, x1, z1, 0.1, M.body, -1, o1, 4); wheel(N2, x2, z2, 0.1, M.gear, 1, mesh(N1, o1, N2, a2), 0); wheel(N3, x3, z3, 0.1, M.tile, -1, mesh(N0, 0, N3, a3), 0);
  put(checks, turned([[0.001, 0], [0.5, 0], [0.5, 0.1, 0.03], [0.001, 0.1]], 96), M.body, 0.17, c0[0], c0[1]);
  const stick = (x0: number, y0: number, x1: number, y1: number) => { const l = Math.hypot(x1 - x0, y1 - y0) + 0.055, o = put(checks, new RoundedBoxGeometry(l, 0.04, 0.055, 3, 0.018), M.sign, 0.28, c0[0] + (x0 + x1) / 2, c0[1] + (y0 + y1) / 2); o.rotation.y = -Math.atan2(y1 - y0, x1 - x0); };
  stick(-0.17, -0.14, -0.32, 0); stick(-0.32, 0, -0.17, 0.14); stick(0.17, -0.14, 0.32, 0); stick(0.32, 0, 0.17, 0.14); stick(0.055, -0.18, -0.055, 0.18);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.2; put(checks, turned([[0.001, 0], [0.06, 0], [0.06, 0.035, 0.012], [0.001, 0.035]], 28), M.accent, 0.078, Math.cos(a) * 1.33, Math.sin(a) * 1.33); }

  /* 4. trading: a round index of invoices in the base */
  put(records, turned([[0.001, 0], [R - 0.06, 0, 0.09], [R, 0.16, 0.1], [R, 0.56, 0.05], [R - 0.12, 0.56, 0.03], [R - 0.12, 0.1, 0.04], [0.001, 0.1]]), M.body); put(records, turned([[0.001, 0.1], [R - 0.125, 0.1], [R - 0.125, 0.125], [0.001, 0.125]]), M.tray);
  put(records, turned([[0.001, 0.1], [0.36, 0.1], [0.36, 0.44, 0.04], [0.001, 0.44]], 64), M.body); put(records, turned([[0.001, 0.43], [0.31, 0.43], [0.31, 0.5, 0.025], [0.001, 0.5]], 96), M.accent);
  const coin = document.createElement('canvas'), rupee = new THREE.CanvasTexture(coin); rupee.colorSpace = THREE.SRGBColorSpace; rupee.anisotropy = opt.anisotropy; const top = put(records, new THREE.CircleGeometry(0.28, 64), new THREE.MeshPhysicalMaterial({ map: rupee, metalness: 0.75, roughness: 0.36 }), 0.503); top.rotation.x = -Math.PI / 2;
  const CARDS = 44, slip = new THREE.InstancedMesh(new RoundedBoxGeometry(0.92, 0.34, 0.024, 2, 0.01), M.card, CARDS), mk = new THREE.InstancedMesh(new RoundedBoxGeometry(0.2, 0.09, 0.03, 2, 0.01), M.accent, 9), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1); let t = 0;
  for (let i = 0; i < CARDS; i++) { const a = (i / CARDS) * Math.PI * 2, y = 0.29 + (i % 3) * 0.006; q.setFromEuler(e.set(0.16, -a, 0, 'YXZ')); slip.setMatrixAt(i, mm.compose(new THREE.Vector3(Math.cos(a) * 0.9, y, Math.sin(a) * 0.9), q, one)); if (i % 5 === 1 && t < 9) mk.setMatrixAt(t++, mm.compose(new THREE.Vector3(Math.cos(a) * (0.72 + (i % 4) * 0.14), y + 0.2, Math.sin(a) * (0.72 + (i % 4) * 0.14)), q, one)); }
  records.add(slip, mk);

  // the knob and the key on the side, fixed to the base like the rest of the case
  const side = new THREE.Group(); records.add(side); { const k = put(side, teeth(26, 0.17, 0.022, 0.16, 0.001), M.accent); k.rotation.z = -Math.PI / 2; k.position.set(R + 0.06, 0.36, 0); const stem = put(side, new THREE.CylinderGeometry(0.075, 0.075, 0.12, 32), M.body, 0.36, R + 0.02, 0); stem.rotation.z = Math.PI / 2; side.rotation.y = 0.62; }
  const key = put(records, new RoundedBoxGeometry(0.07, 0.15, 0.42, 4, 0.03), M.accent, 0.36, Math.cos(0.1) * R, Math.sin(0.1) * R); key.rotation.y = -0.1;
  bake(pointer); bake(face, [pointer, sheet, dome]); bake(labels); bake(checks, wheels.map((k) => k.o)); bake(records, [slip, mk, top]);
  shadowed(root); dome.castShadow = false; dome.receiveShadow = false;

  /** at: the height of each layer. turn: which kind of work the pointer is on, 0 to 2. spin: how far the wheels have run. */
  function pose(at: readonly number[], turn: number, spin: number) {
    const shut = at[0] - at[3] < 0.9; [face, labels, checks, records].forEach((g, i) => { g.position.y = at[i]; g.visible = Math.abs(at[i]) < 4.6 && !(shut && (i === 1 || i === 2)); });
    pointer.rotation.y = -((2 * Math.PI) / 3) * turn; labels.rotation.y = spin * 0.3; slip.rotation.y = mk.rotation.y = spin * 0.22; for (const k of wheels) k.o.rotation.y = k.off + (k.dir * spin * N0) / k.n;
  }
  function dress(k: Look) {
    const set = (m: THREE.MeshPhysicalMaterial, s: Metal) => { m.color.set(s.color); m.roughness = s.rough; m.metalness = s.metal; m.clearcoat = opt.light && m !== M.body ? 0 : s.coat ?? 0; m.clearcoatRoughness = 0.12; m.needsUpdate = true; };
    set(M.body, k.body); set(M.accent, k.accent); set(M.plate, k.plate); M.plate.specularIntensity = 0.35; set(M.tile, k.tile); set(M.works, k.works); set(M.gear, k.gear); set(M.card, k.card); set(M.tray, k.tray); set(M.sign, k.sign); paintCoin(coin, 512, k); rupee.needsUpdate = true; paintDial(cv, opt.dial, k); print.needsUpdate = true;
  }
  return { root, pose, dress, layers: [face, labels, checks, records], heights: [0.16, 0.06, 0.08, 0.36] };
}
