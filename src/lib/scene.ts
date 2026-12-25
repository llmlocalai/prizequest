import { AmbientLight, BoxGeometry, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage, Float32BufferAttribute, Fog, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import type { Item } from './find';

const INK = 0x101010, RED = 0xe4002b;
const TONE: Record<string, number> = { proof: 0xffffff, read: 0xb4b4b4, part: 0xb4b4b4, conflict: 0x5c5c5c, none: 0x5c5c5c, list: 0x5c5c5c };
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

// One canvas with a camera that a mouse, a finger or the wheel can turn. It draws only when something changes and stops when it is off the screen.
class Stage {
  scene = new Scene(); camera = new PerspectiveCamera(34, 1, 0.1, 200); gl: WebGLRenderer;
  yaw = 0; pitch: number; zoom = 1; target = new Vector3();
  frame?: (now: number) => boolean; drawn?: () => void; tap?: (x: number, y: number) => void; hover?: (x: number, y: number) => void;
  private id = 0; private seen = true; private stop: (() => void)[] = []; private far: () => number;
  constructor(public canvas: HTMLCanvasElement, pitch: number, far: () => number, private wide = 1.1) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    this.pitch = pitch; this.far = far; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = PCFShadowMap; this.gl.setClearColor(INK);
    const size = new ResizeObserver(() => this.resize()), view = new IntersectionObserver(e => { this.seen = e[0].isIntersecting; if (this.seen) this.draw(); });
    size.observe(canvas.parentElement!); view.observe(canvas);
    const down = new Map<number, [number, number]>(); let moved = 0, gap = 0;
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { canvas.addEventListener(k, f, o); this.stop.push(() => canvas.removeEventListener(k, f, o)); };
    on('pointerdown', e => { down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 1) moved = 0; gap = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
    on('pointermove', e => {
      const p = down.get(e.pointerId), box = canvas.getBoundingClientRect();
      if (!p) { if (e.pointerType === 'mouse') this.hover?.(e.clientX - box.left, e.clientY - box.top); return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); down.set(e.pointerId, [e.clientX, e.clientY]);
      if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom = clamp((this.zoom * gap) / d, 0.45, 1.3); gap = d; }
      else if (moved > 4) { this.yaw = clamp(this.yaw - dx * 0.006, -this.wide, this.wide); if (e.pointerType === 'mouse') this.pitch = clamp(this.pitch + dy * 0.005, 0.2, 1.35); }
      this.draw();
    });
    const up = (e: PointerEvent) => { if (down.delete(e.pointerId) && moved < 6 && e.type === 'pointerup') { const b = canvas.getBoundingClientRect(); this.tap?.(e.clientX - b.left, e.clientY - b.top); } gap = 0; };
    on('pointerup', up); on('pointercancel', up);
    // The plain wheel keeps scrolling the page. With Ctrl or a pinch on a trackpad it zooms.
    on('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.004), 0.45, 1.3); this.draw(); }, { passive: false });
    this.stop.push(() => { size.disconnect(); view.disconnect(); });
    this.scene.add(new AmbientLight(0xffffff, 1.1));
    this.resize();
  }
  sun(x: number, y: number, z: number, half: number, map = 1024) {
    const l = new DirectionalLight(0xffffff, 2.6); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03;
    Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 70 }); this.scene.add(l);
  }
  resize() { const b = this.canvas.parentElement!.getBoundingClientRect(), w = Math.max(1, b.width), h = Math.max(1, b.height); this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.draw(); }
  draw() { if (!this.id && this.seen) this.id = requestAnimationFrame(now => { this.id = 0; const more = this.frame?.(now); this.place(); this.gl.render(this.scene, this.camera); this.drawn?.(); if (more) this.draw(); }); }
  place() { const d = this.far() * this.zoom; this.camera.position.set(this.target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * d, this.target.y + Math.sin(this.pitch) * d, this.target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * d); this.camera.lookAt(this.target); this.camera.updateMatrixWorld(); }
  spot(v: Vector3) { const p = v.clone().project(this.camera), b = this.canvas.getBoundingClientRect(); return { x: ((p.x + 1) / 2) * b.width, y: ((1 - p.y) / 2) * b.height, ok: p.z < 1 }; }
  ray(x: number, y: number) { const b = this.canvas.getBoundingClientRect(), r = new Raycaster(); this.place(); r.setFromCamera(new Vector2((x / b.width) * 2 - 1, 1 - (y / b.height) * 2), this.camera); return r; }
  end() { cancelAnimationFrame(this.id); this.id = -1; this.stop.forEach(f => f()); this.scene.traverse(o => { const m = o as Mesh; if (m.geometry) { m.geometry.dispose(); ([] as { dispose(): void }[]).concat(m.material as never).forEach(x => x.dispose()); } }); this.gl.dispose(); }
}

// The map: left to right is time, front to back is the chance to win, height is the prize.
const W = 26, FRONT = 7, BACK = -4, FAR = -9, CELL = 0.46, LAST = 180;
export const across = (days: number) => (days === Infinity ? W / 2 - 0.4 : -W / 2 + 1 + (W - 4) * (Math.log1p(clamp(days, 0, LAST) / 5) / Math.log1p(LAST / 5)));
export const depth = (odds: number) => BACK + 0.8 + (FRONT - BACK - 1.4) * clamp((Math.log10(odds) + 4) / 3.2, 0, 1);
export const tall = (usd?: number) => (usd ? 0.2 + 3.7 * clamp((Math.log10(usd) - 1.5) / 5, 0, 1.15) ** 1.7 : 0.08);
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0) / 2 ** 32; };
const mix = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export interface Spot { x: number; z: number; h: number }
// Blocks that would overlap move to the nearest free cell.
export function layout(list: Item[]): Spot[] {
  const used = new Set<number>(), cols = Math.floor(W / CELL), rows = Math.floor((FRONT - FAR) / CELL);
  return list.map(({ c, s }) => {
    const x = Math.round((across(s.days) + W / 2) / CELL), z = Math.round(((s.odds ? depth(s.odds) : FAR + 0.6 + hash(c.id) * (BACK - FAR - 1.6)) - FAR) / CELL), low = s.odds ? Math.ceil((BACK - FAR) / CELL) : 0, high = s.odds ? rows : Math.floor((BACK - FAR) / CELL) - 1;
    for (let r = 0; r < cols; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const a = x + dx, b = z + dz;
      if (a < 0 || a > cols || b < low || b > high || used.has(a * 1000 + b)) continue;
      used.add(a * 1000 + b); return { x: a * CELL - W / 2, z: b * CELL + FAR, h: tall(c.usd) };
    }
    return { x: 0, z: 99, h: 0 };
  });
}

export interface MapView { show(list: Item[], picked: string, day: number): void; pick(id: string): void; day(n: number): void; end(): void }
export interface Mark { id: string; x: number; y: number; ok: boolean }
export function contestMap(canvas: HTMLCanvasElement, flip: boolean, on: { pick(id: string): void; hover(id: string): void; place(m: Mark[]): void }): MapView {
  const side = flip ? -1 : 1, stage = new Stage(canvas, canvas.clientWidth < 600 ? 0.86 : 0.7, () => (canvas.clientWidth < 600 ? 37 : clamp(66 / stageAspect(), 24, 40))), MAX = 1500;
  function stageAspect() { return canvas.clientWidth / Math.max(1, canvas.clientHeight); }
  stage.target.set(0, 0.4, 0.4); stage.scene.fog = new Fog(INK, 30, 56); stage.sun(-9 * side, 17, 9, 17);
  const floor = new Mesh(new PlaneGeometry(200, 200), new MeshStandardMaterial({ color: 0x0b0b0b, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; stage.scene.add(floor);
  const pts: number[] = [], line = (a: number, b: number, c: number, d: number) => pts.push(a * side, 0.012, b, c * side, 0.012, d);
  for (const d of [7, 30, 90]) line(across(d), FAR, across(d), FRONT); line(-W / 2, BACK, W / 2, BACK); line(-W / 2, FRONT, W / 2, FRONT);
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3)); stage.scene.add(new LineSegments(g, new LineBasicMaterial({ color: 0x5a5a5a })));
  const now = new Mesh(new BoxGeometry(0.09, 0.05, FRONT - FAR), new MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.7 })); now.position.set(across(0) * side, 0.03, (FRONT + FAR) / 2); stage.scene.add(now);
  const box = new BoxGeometry(0.36, 1, 0.36); box.translate(0, 0.5, 0);
  const blocks = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.55 }), MAX); blocks.castShadow = blocks.receiveShadow = true; blocks.instanceMatrix.setUsage(DynamicDrawUsage); blocks.frustumCulled = false; blocks.count = 0; stage.scene.add(blocks);
  const beam = new Mesh(new BoxGeometry(0.05, 1, 0.05), new MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 1 })); beam.visible = false; stage.scene.add(beam);

  let ids: string[] = [], days: number[] = [], spots: Spot[] = [], from: number[] = [], to: number[] = [], start = 0, picked = '', over = '', day = 0, first = true;
  const height = new Map<string, number>(), m = new Matrix4(), c = new Color(), base: number[] = [];
  const paint = () => { ids.forEach((id, i) => blocks.setColorAt(i, c.set(id === picked || i < 5 ? RED : id === over ? 0xff8094 : base[i]))); if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true; };
  const current = (i: number, t: number) => from[i] + (to[i] - from[i]) * ease(clamp(t * (first ? 1.6 : 1) - (first ? ((spots[i].x + W / 2) / W) * 0.6 : 0), 0, 1));
  stage.frame = time => {
    const t = still() ? 1 : clamp((time - start) / (first ? 1500 : 450), 0, 1);
    for (let i = 0; i < ids.length; i++) { const h = current(i, t); height.set(ids[i], h); m.makeScale(h > 0.001 ? 1 : 0, Math.max(h, 0.0001), h > 0.001 ? 1 : 0); m.setPosition(spots[i].x * side, 0, spots[i].z); blocks.setMatrixAt(i, m); }
    blocks.instanceMatrix.needsUpdate = true; blocks.computeBoundingSphere();
    const k = ids.indexOf(picked); beam.visible = k >= 0 && to[k] > 0; if (beam.visible) { beam.position.set(spots[k].x * side, height.get(picked)!, spots[k].z); beam.scale.y = 2.6; }
    if (t >= 1) { first = false; return false; } return true;
  };
  stage.drawn = () => {
    const at = (id: string, x: number, y: number, z: number): Mark => ({ id, ...stage.spot(new Vector3(x * side, y, z)) }), out = [at('now', across(day), 0, FRONT + 0.7), ...[7, 30, 90].filter(d => Math.abs(across(d) - across(day)) > 1.8).map(d => at('d' + d, across(d), 0, FRONT + 0.7)), at('back', 0, 0, FAR - 0.4)];
    for (let i = 0; i < Math.min(5, ids.length); i++) if (to[i] > 0) out.push(at('r' + (i + 1), spots[i].x, height.get(ids[i]) || 0, spots[i].z));
    if (beam.visible) out.push(at('pick', beam.position.x * side, beam.position.y + 2.6, beam.position.z));
    on.place(out);
  };
  const go = () => { from = ids.map((id, i) => (first ? 0 : (height.get(id) ?? 0) * 1) || (first ? 0 : Math.min(spots[i].h, 0.001))); to = ids.map((_, i) => (days[i] >= day ? spots[i].h : 0)); start = performance.now(); now.position.x = across(day) * side; paint(); stage.draw(); };
  const hit = (x: number, y: number) => { const h = stage.ray(x, y).intersectObject(blocks)[0]; return h?.instanceId === undefined ? '' : ids[h.instanceId]; };
  stage.tap = (x, y) => { const id = hit(x, y); on.pick(id); };
  let wait = 0; stage.hover = (x, y) => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { const id = hit(x, y); canvas.style.cursor = id ? 'pointer' : 'grab'; if (id !== over) { over = id; paint(); stage.draw(); on.hover(id); } }); };
  return {
    show(list, p, d) { const use = list.filter(x => x.c.kind !== 'bounty').slice(0, MAX); ids = use.map(x => x.c.id); days = use.map(x => x.s.days); spots = layout(use); base.length = 0; use.forEach(x => base.push(TONE[x.c.status] ?? 0x5c5c5c)); blocks.count = ids.length; const keep = new Set(ids); for (const k of height.keys()) if (!keep.has(k)) height.delete(k); picked = p; day = d; go(); },
    pick(id) { picked = id; paint(); stage.draw(); }, day(n) { day = n; go(); }, end() { cancelAnimationFrame(wait); stage.end(); },
  };
}

// The odds board: a thousand tries as blocks. The ones that win a prize rise and turn red.
export interface TryView { set(wins: number): void; end(): void }
export function tryBoard(canvas: HTMLCanvasElement): TryView {
  const X = 50, Z = 20, S = 0.4, stage = new Stage(canvas, 0.7, () => clamp(46 / (canvas.clientWidth / Math.max(1, canvas.clientHeight)), 13, 36), 0.9); stage.sun(-6, 14, 7, 12);
  const floor = new Mesh(new PlaneGeometry(120, 120), new MeshStandardMaterial({ color: 0x0b0b0b, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; stage.scene.add(floor);
  const box = new BoxGeometry(0.3, 1, 0.3); box.translate(0, 0.5, 0); const b = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.55 }), X * Z); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; stage.scene.add(b);
  // A fixed shuffle, so that raising the odds only ever adds winners.
  const order = Array.from({ length: X * Z }, (_, i) => i).sort((a, c) => mix(a) - mix(c)), place = new Array<number>(X * Z); order.forEach((k, i) => { place[k] = i; });
  const h = new Array<number>(X * Z).fill(0.16), m = new Matrix4(), c = new Color(); let wins = 0;
  stage.frame = () => { let more = false; for (let i = 0; i < h.length; i++) { const to = place[i] < wins ? 1.7 : 0.16; h[i] = still() || Math.abs(to - h[i]) < 0.01 ? to : h[i] + (to - h[i]) * 0.18; if (h[i] !== to) more = true; m.makeScale(1, h[i], 1); m.setPosition(((i % X) - (X - 1) / 2) * S, 0, (Math.floor(i / X) - (Z - 1) / 2) * S); b.setMatrixAt(i, m); b.setColorAt(i, c.set(place[i] < wins ? RED : 0xc8c8c8)); } b.instanceMatrix.needsUpdate = true; b.instanceColor!.needsUpdate = true; return more; };
  return { set(n) { wins = n; stage.draw(); }, end() { stage.end(); } };
}
