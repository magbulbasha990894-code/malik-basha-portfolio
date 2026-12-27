import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startPages } from './site';
import { createStage } from './stage';
gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement, $ = <T extends Element>(q: string) => document.querySelector<T>(q)!, all = <T extends Element>(q: string) => [...document.querySelectorAll<T>(q)];
const canvas = $<HTMLCanvasElement>('#view'), wait = $<HTMLElement>('#wait'), fps = $<HTMLElement>('#fps'), home = $<HTMLElement>('#home'), scenes = all<HTMLElement>('.scene'), steps = all<HTMLElement>('.home .step'), tags = all<HTMLElement>('.tags li'), lines = all<SVGPathElement>('.lines path');
let refresh = () => {};
startPages(() => refresh());
function flat(why: unknown) { console.warn('The 3D view is off:', why); wait.hidden = true; root.classList.remove('live'); root.classList.add('flat'); for (const s of steps) { s.style.cssText = ''; s.inert = false; } for (const t of [...tags, ...lines]) t.style.cssText = ''; }

async function start() {
  const small = Math.min(screen.width, screen.height) < 700, still = matchMedia('(prefers-reduced-motion: reduce)'), breath = () => new Promise((r) => setTimeout(r, 0));
  let done = 0; const tick = () => { done++; wait.hidden = false; wait.textContent = `Loading, ${Math.round((done / 4) * 100)}%`; };
  await Promise.race([document.fonts.load('600 40px Archivo', 'Data'), new Promise((r) => setTimeout(r, 5000))]); tick(); await breath();
  const stage = createStage(canvas, { small }), film = { m: 0, v: 0 }; tick(); await breath();
  let dirty = true, raf = 0, w = 0, h = 0, path: [y: number, m: number][] = [[0, 0]], goal = -1;
  const wake = () => { dirty = true; if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
  let spans: [number, number][] = []; const seen = () => { const y = scrollY, b = y + innerHeight; return spans.some(([p, q]) => q > y && p < b); };
  /** Ties places on the page to points of the film. */
  function measure() {
    const vh = innerHeight, top = (e: Element) => e.getBoundingClientRect().top + scrollY, run = home.offsetHeight - vh; spans = scenes.map((s) => { const t = top(s); return [t, t + s.offsetHeight]; }); if (run <= 0) { spans = []; return; }
    path = [[0, 0], [run * 0.04, 0], [run * 0.4, 1], [run * 0.55, 1], [run * 0.84, 2], [run + vh, 3]];
    for (const s of scenes) { const m = Number(s.dataset.scene); if (m) { const t = top(s), end = s.classList.contains('end'); path.push([t - vh, m], [t + s.offsetHeight - (end ? vh : 0), m + 1]); } }
  }
  function where(y: number) {
    let i = 0; while (i < path.length - 2 && y > path[i + 1][0]) i++; const [a, p] = path[i], [b, q] = path[i + 1], m = p + (q - p) * Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)));
    return still.matches ? (m < 0.5 ? 0 : m < 1.5 ? 1 : m < 3.5 ? 2.6 : m < 5.5 ? 4.6 : m < 7.5 ? 6.6 : 9) : m;
  }
  function go(y: number) { goal = where(y); if (still.matches || !seen()) { film.m = goal; film.v = 0; } wake(); }
  /** Follows the scroll like a weight on a soft spring: no jumps, no overshoot, the same at any frame rate. */
  function follow(dt: number) {
    if (Math.abs(goal - film.m) > 1.6) film.m = goal - Math.sign(goal - film.m) * 1.6; // after a long jump, play only the end of it
    const o = 2 / 0.2, x = o * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = film.m - goal, t = (film.v + o * d) * dt; film.v = (film.v - o * t) * k; film.m = goal + (d + t) * k;
    if (Math.abs(film.m - goal) < 0.0004 && Math.abs(film.v) < 0.002) { film.m = goal; film.v = 0; return false; } return true;
  }
  const fade = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const put = (e: HTMLElement | SVGElement, k: 'opacity' | 'visibility' | 'transform' | 'maxWidth', v: string) => { if (e.style[k] !== v) e.style[k] = v; };
  function say() {
    const m = film.m, on = [1 - fade(m, 0.12, 0.36), fade(m, 0.6, 0.82) * (1 - fade(m, 1.1, 1.32)), fade(m, 1.62, 1.86)];
    steps.forEach((s, i) => { put(s, 'opacity', on[i].toFixed(3)); put(s, 'visibility', on[i] ? 'visible' : 'hidden'); if (s.inert !== on[i] < 0.5) s.inert = on[i] < 0.5; });
    const wide = w > 960 && w / h > 1.2; if (!wide) { if (tags[0].style.cssText) { tags.forEach((t) => (t.style.cssText = '')); lines.forEach((l) => (l.style.cssText = '')); } return; }
    if (!on[1]) return; const edge = Math.min(72, Math.max(24, w * 0.05));
    stage.anchors().forEach((a, i) => { const q = fade(m, 0.7 + i * 0.05, 0.84 + i * 0.05), x = a.x + 14; put(tags[i], 'opacity', q.toFixed(3)); put(tags[i], 'transform', `translate(${(x + 48).toFixed(1)}px,${a.y.toFixed(1)}px) translateY(-.78em)`); put(tags[i], 'maxWidth', `${Math.max(120, Math.min(250, w - x - 48 - edge)).toFixed(0)}px`); put(lines[i], 'transform', `translate(${x.toFixed(1)}px,${a.y.toFixed(1)}px) scaleX(${q.toFixed(3)})`); });
  }
  function lay() { const nw = canvas.clientWidth, nh = canvas.clientHeight; if (nw && nh && (nw !== w || nh !== h)) { w = nw; h = nh; stage.size(w, h, devicePixelRatio || 1); } measure(); go(scrollY); }
  const aim = { x: 0, y: 0 }; let last = 0, count = 0, since = 0, slow = 0, run = 0;
  function frame(t: number) {
    raf = 0; const gap = t - last, dt = Math.min(0.05, gap / 1000); last = t; if (!seen()) { dirty = false; run = 0; return; } // nothing of the scene is on screen
    const k = 1 - Math.exp(-dt * 5), dx = aim.x - stage.nudge.x, dy = aim.y - stage.nudge.y, moving = goal !== film.m || film.v !== 0;
    if (moving) { follow(dt); dirty = true; } if (Math.abs(dx) + Math.abs(dy) > 0.002) { stage.nudge.x += dx * k; stage.nudge.y += dy * k; dirty = true; }
    const busy = dirty; if (dirty) { dirty = false; stage.draw(film.m); say(); }
    // while it moves, count slow frames; when a third of them are slow, draw fewer pixels
    if (busy && gap < 250) { run++; if (gap > 24) slow++; if (run >= 24) { if (slow > 8 && stage.ease()) dirty = true; run = slow = 0; } } else if (!busy) run = slow = 0;
    if (!fps.hidden) { dirty = true; count++; if (t - since > 500) { const i = stage.renderer.info.render; fps.textContent = `${Math.round((count * 1000) / (t - since))} frames a second, ${i.calls} draws`; count = 0; since = t; } }
    if ((busy || dirty) && !document.hidden) raf = requestAnimationFrame(frame);
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !still.matches) addEventListener('pointermove', (e) => { aim.x = (e.clientX / innerWidth) * 2 - 1; aim.y = 1 - (e.clientY / innerHeight) * 2; wake(); });
  if (/fps/.test(location.search + location.hash)) fps.hidden = false;
  root.classList.add('live'); lay(); await stage.compile(); tick(); for (const m of [1, 2, 4, 6, 9, film.m]) { await breath(); stage.draw(m); } say(); tick(); // every shader, shape and texture is on the graphics card before the first scroll
  if (stage.renderer.getContext().isContextLost()) throw new Error('context lost');
  canvas.classList.add('in'); wait.hidden = true;
  const trigger = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => go(scrollY), onRefresh: lay }), watch = new ResizeObserver(() => refresh());
  refresh = () => { lay(); ScrollTrigger.refresh(); }; watch.observe($('#site')); watch.observe(canvas); document.addEventListener('visibilitychange', wake); still.addEventListener('change', lay);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); trigger.kill(); watch.disconnect(); refresh = () => {}; flat('the graphics context was lost'); });
  refresh();
}
start().catch(flat);
