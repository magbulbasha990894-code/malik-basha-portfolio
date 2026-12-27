import * as THREE from 'three';
import { buildInstrument, R } from './instrument';
import { NAVY } from './looks';
import { shotAt } from './story';

/** A photo studio: a big soft box overhead, two tall strips, a low fill and dark flags between them. */
export function studio(renderer: THREE.WebGLRenderer, wall: string) {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(), add = (k: number, w: number, h: number, d: number, x: number, y: number, z: number, c = '#ffffff', ry = 0) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; s.add(m); };
  add(1, 40, 24, 40, 0, 4, 0, wall);
  add(3.9, 13, 0.1, 17, -1, 11, -3); add(11, 0.1, 9, 3.2, -11, 3, 5, '#fff7ea'); add(6, 0.1, 10, 1.6, 12, 3, 1, '#dfe9ff'); add(3.2, 16, 5, 0.1, 0, 11, 11, '#ffffff'); add(1.5, 5, 9, 0.1, -9, 2, 13, '#ffffff'); add(2.2, 12, 0.1, 8, 0, -7, 4, '#cfd8ea');
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.01, 0.1, 100, { size: 256 }).texture; p.dispose(); g.dispose(); return t;
}

export function createStage(canvas: HTMLCanvasElement, opt: { small: boolean; context?: WebGL2RenderingContext }) {
  const renderer = new THREE.WebGLRenderer({ canvas, context: opt.context, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 1, 60), it = buildInstrument({ dial: opt.small ? 1024 : 2048, seg: opt.small ? 72 : 96, light: opt.small, anisotropy: Math.min(16, renderer.capabilities.getMaxAnisotropy()) }), holder = new THREE.Group(); holder.add(it.root); scene.add(holder);
  const key = new THREE.DirectionalLight('#fff6ea', 2.1); key.position.set(-5, 9, 6);  key.castShadow = true; key.shadow.mapSize.setScalar(opt.small ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -5, right: 7, top: 6, bottom: -6, near: 1, far: 28 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight('#dbe6ff', 1.3); rim.position.set(7, 4, -6); scene.add(key, rim);
  // a soft pool of shadow on the studio floor
  const blot = document.createElement('canvas'); blot.width = blot.height = 256; { const c = blot.getContext('2d')!, g = c.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 12; i++) { const t = i / 12; g.addColorStop(t, `rgba(0,0,0,${((1 - t) ** 2 * (1 + 2 * t)).toFixed(3)})`); } c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  const floorMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blot), transparent: true, depthWrite: false, toneMapped: false }), floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMat); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  let W = 1, H = 1, shown = -1, crisp = 1, ratio = 1; const nudge = { x: 0, y: 0 };
  scene.environment = studio(renderer, NAVY.wall); scene.environmentIntensity = 0.9 * NAVY.light; key.intensity = 1.9 * NAVY.light; floorMat.opacity = NAVY.shade; floorMat.color.set('#02040c'); it.dress(NAVY);
  function size(w: number, h: number, dpr: number) { W = w; H = h; ratio = dpr; shown = -1; renderer.setPixelRatio(Math.max(Math.min(1, dpr) * 0.85, Math.min(dpr, opt.small ? 1.75 : 2) * crisp)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const v = new THREE.Vector3();
  function draw(m: number) {
    const tall = W / H < 1.2, t = Math.tan((camera.fov * Math.PI) / 360), p = shotAt(m, tall);
    // how much of the scene the camera takes in, by the shape of the screen
    const z = tall ? Math.max(3.9 / 2 / (t * camera.aspect), 7.6 / 2 / t) : Math.max(4.6 / 2 / t, 7.4 / 2 / (t * camera.aspect)), half = z * t, halfW = half * camera.aspect;
    camera.position.set(nudge.x * 0.3, 0.5 + nudge.y * 0.22, z); camera.lookAt(0, 0, 0);
    holder.position.set(halfW * p.x, half * p.y, 0); holder.scale.setScalar(p.s); holder.quaternion.copy(p.q); it.pose(p.at, p.turn, p.spin);
    floor.visible = !p.close; floor.position.set(holder.position.x + (tall ? 0.15 : 0.7) * p.s, holder.position.y - (THREE.MathUtils.lerp(2.15, 2.75, Math.min(1, Math.max(0, p.at[0] - 0.31)))) * p.s, -0.3); floor.scale.set((tall ? 4.6 : 6.6) * p.s, 4.6 * p.s, 1);
    if (m !== shown) { shown = m; renderer.shadowMap.needsUpdate = true; } // the pointer moves the camera only, so shadows can stay
    renderer.render(scene, camera);
  }
  /** One step fewer pixels, for screens that can't keep up. */
  function ease() { const p = renderer.getPixelRatio(); crisp *= 0.82; size(W, H, ratio); return renderer.getPixelRatio() < p; }
  /** Where each layer's label line starts, in screen pixels. */
  function anchors() {
    camera.updateMatrixWorld(); holder.updateMatrixWorld(true); return it.layers.map((l, i) => { let best = { x: -1e9, y: 0 }; for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; v.set(Math.cos(a) * (i === 1 || i === 2 ? R - 0.13 : R), it.heights[i], Math.sin(a) * (i === 1 || i === 2 ? R - 0.13 : R)); l.localToWorld(v).project(camera); const x = ((v.x + 1) / 2) * W; if (x > best.x) best = { x, y: ((1 - v.y) / 2) * H }; } return best; });
  }
  return { renderer, size, ease, draw, nudge, anchors, compile: () => renderer.compileAsync(scene, camera) };
}
