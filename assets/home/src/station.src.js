// Drinks By Neat homepage: the bar model.
// Source file. The page loads the bundled station.min.js; see README.md in this folder to rebuild it.
// The fixed parts of the bar carry light calculated in Blender Cycles (see render/). The things that move are lit live.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CurvePath, DirectionalLight, Group, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, QuadraticBezierCurve3, RingGeometry, Scene, ShadowMaterial, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, TextureLoader,
  TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { A, PITCH, REACH, STAND, FOUND, REBUILT, NAMES, ROUTES } from './layout.js';

const RED = 0xd3261b;
const V = (a) => new Vector3(a[0], a[1], a[2]);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// One camera shot per step. Step 0 is what the guest sees, steps 1 to 6 are the work.
// Azimuth 0 is the bartender's side, 180 the guest's. Width and height are the metres that must fit.
const SHOTS = [
  { az: 208, el: 15, t: [0.0, 0.62, 0.7], w: 6.9, h: 2.6 },
  { az: 16, el: 47, t: [0.0, 0.5, 0.95], w: 7.3, h: 4.3 },
  { az: -10, el: 44, t: [0.0, 0.55, 1.0], w: 6.7, h: 4.0 },
  { az: 9, el: 48, t: [0.0, 0.5, 0.95], w: 6.6, h: 4.0 },
  { az: 20, el: 46, t: [-1.12, 0.74, 0.6], w: 3.0, h: 2.35 },
  { az: -15, el: 48, t: [0.05, 0.5, 0.8], w: 6.7, h: 3.7 },
  { az: 0, el: 89.5, t: [0.0, 0.6, 0.84], w: 7.0, h: 4.7 },
];
// Which side of its number each name sits on, so names do not cover each other on a phone.
const SIDE = { gin: 'l', batch: 'l', liqueur: 'd', syrup: 'u', juice: 'd', garnish: 'l' };
const STEP_ROUTE = [null, 'found', 'found', 'batched', 'rebuilt', 'rebuilt', 'rebuilt'];
const LAST = SHOTS.length - 1;

async function loadMesh(base) {
  const [info, res] = await Promise.all([fetch(base + 'bar.json').then((r) => r.json()), fetch(base + 'bar.bin.gz')]);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = info.verts;
  let o = 0;
  const q = new Int16Array(buf.slice(o, (o += n * 6))), nn = new Int8Array(buf.slice(o, (o += n * 3)));
  const uv = new Uint16Array(buf.slice(o, (o += n * 4))), idx = new Uint32Array(buf.slice(o));
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = q[i] / 4000;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nn, 3, true));
  g.setAttribute('uv', new BufferAttribute(uv, 2, true));
  g.setIndex(new BufferAttribute(idx, 1));
  let start = 0;
  for (const [k, count] of info.groups) { if (count) g.addGroup(start, count, k); start += count; }
  return g;
}

export async function mount(stage, { still = false, shift = () => 0, base = '/assets/home/model/' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'station__canvas';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.setClearColor(0xffffff, 0);
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const tl = new TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = async (name, srgb = true) => { const t = await tl.loadAsync(base + name); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; return t; };
  const [geo, tMain, tSlab, tGround] = await Promise.all([loadMesh(base), tex('bar.webp'), tex('floor.webp'), tex('ground.webp')]);

  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 0.5, 80);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.03).texture;
  pmrem.dispose();
  const sun = new DirectionalLight(0xfff3e4, 2.3);   // same direction as the baked sun
  sun.position.set(-4.6 * 1.1, 6 * 1.1, 0.9 + 1.7 * 1.1);
  sun.target.position.set(0, 0, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.2, bottom: -3.2, near: 1, far: 14 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // --- fixed parts: calculated light as the base, live reflections on top
  const baked = (map, roughness, env, metal = 0, spec = 0x000000, k = 1) => new MeshStandardMaterial({ color: spec, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k, roughness, metalness: metal, envMapIntensity: env });
  const mats = [
    baked(tMain, 0.7, 0.12),
    baked(tMain, 0.32, 0.55, 1, 0x7d8286, 0.72),
    baked(tMain, 0.1, 1.15),
    baked(tMain, 0.35, 0.3),
  ];
  scene.add(new Mesh(geo, mats));
  const slab = new Mesh(new PlaneGeometry(6.9, 4.6), baked(tSlab, 0.3, 0.25));
  slab.rotation.x = -Math.PI / 2; slab.position.set(0, 0, 0.82);
  const edge = new Mesh(new BoxGeometry(6.9, 0.1, 4.6), new MeshBasicMaterial({ color: 0xc3c7ca }));
  edge.position.set(0, -0.0505, 0.82);
  const ground = new Mesh(new PlaneGeometry(14, 12), new MeshBasicMaterial({ map: tGround, transparent: true, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.102, 0.82);
  scene.add(slab, edge, ground);
  // the moving things cast live shadows onto the four surfaces they stand on
  const catcher = new ShadowMaterial({ color: 0x0c1116, opacity: 0.34 });
  for (const [w, d, x, y, z] of [[5.5, 0.7, 0, 1.1012, -0.02], [5.3, 0.5, 0, 0.7762, 0.55], [5.5, 0.58, 0, 0.9212, 2.12], [1.0, 0.12, A, 0.5072, 0.865], [1.0, 0.12, A + PITCH, 0.5072, 0.865]]) {
    const m = new Mesh(new PlaneGeometry(w, d), catcher);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
    scene.add(m);
  }

  // --- things that move
  const std = (color, roughness, metalness = 0, env = 0.9, extra = {}) => new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: env, ...extra });
  const glassy = (m, lo, hi) => { // clearer face-on, denser at the rim, like real glass
    m.transparent = true;
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n diffuseColor.a = mix(${lo.toFixed(2)}, ${hi.toFixed(2)}, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.6));`);
    };
    return m;
  };
  const M = {
    steel: std(0xc9cdd1, 0.2, 1, 1.1),
    white: std(0xe9ebec, 0.4),
    label: std(0xefeeea, 0.7),
    rubber: std(0x15171a, 0.8, 0, 0.5),
    juice: std(0xd9d98a, 0.3),
    amber: std(0x6b2b0a, 0.08, 0, 1.2),
    clear: glassy(std(0x9fb0b6, 0.04, 0, 1.5), 0.3, 0.9),
    glass: glassy(std(0x8fa0a8, 0.03, 0, 1.7), 0.1, 0.85),
    drink: std(0xc9cf6a, 0.12),
    bottle: std(0xffffff, 0.07, 0, 1.25),
    ice: glassy(std(0xdfe9ee, 0.08, 0, 1.4), 0.55, 0.95),
    lime: std(0x7d9a2c, 0.45),
    lemon: std(0xe3c63a, 0.45),
  };
  const put = (g, m, x, y, z, parent) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = !m.transparent || m === M.clear; o.receiveShadow = false; parent.add(o); return o; };
  const lathe = (pts, seg = 32) => new LatheGeometry(pts.map((p) => new Vector2(p[0], p[1])), seg);
  const BOTTLES = [
    [[0, 0], [0.036, 0], [0.039, 0.008], [0.039, 0.17], [0.034, 0.195], [0.016, 0.225], [0.0135, 0.285], [0.0165, 0.287], [0.0165, 0.302], [0, 0.302]],
    [[0, 0], [0.042, 0], [0.045, 0.008], [0.045, 0.13], [0.04, 0.155], [0.015, 0.175], [0.0135, 0.24], [0.018, 0.242], [0.018, 0.262], [0, 0.262]],
    [[0, 0], [0.031, 0], [0.034, 0.008], [0.034, 0.21], [0.026, 0.245], [0.0135, 0.27], [0.0125, 0.33], [0.0155, 0.332], [0.0155, 0.35], [0, 0.35]],
  ].map((p) => lathe(p, 26));
  const band = (r, y0, y1) => lathe([[r, y0], [r, y1]], 26);
  const LABELS = [band(0.0396, 0.045, 0.13), band(0.0456, 0.04, 0.1), band(0.0346, 0.05, 0.16)];
  const squeeze = lathe([[0, 0], [0.034, 0], [0.036, 0.01], [0.036, 0.17], [0.029, 0.19], [0.012, 0.2], [0.005, 0.25], [0, 0.25]]);
  const tin = lathe([[0, 0], [0.032, 0], [0.034, 0.003], [0.045, 0.17], [0.0465, 0.17], [0.0465, 0.174], [0.043, 0.172], [0.033, 0.006], [0, 0.006]], 40);
  const coupe = lathe([[0, 0], [0.036, 0], [0.036, 0.003], [0.005, 0.01], [0.004, 0.085], [0.02, 0.095], [0.044, 0.118], [0.05, 0.142], [0.0485, 0.142], [0.042, 0.12], [0.018, 0.099], [0, 0.096]], 40);
  const liquid = lathe([[0, 0.097], [0.018, 0.1], [0.041, 0.121], [0.0455, 0.133], [0, 0.133]], 40);
  const box = (w, h, d) => new BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const slice = new SphereGeometry(0.017, 14, 10);

  const build = {
    tins: (g) => { put(box(0.27, 0.005, 0.2), M.rubber, 0, 0, 0, g); put(tin, M.steel, -0.055, 0.005, 0.02, g); const b = put(tin, M.steel, 0.055, 0.179, -0.02, g); b.rotation.x = Math.PI; },
    juice: (g) => { put(squeeze, M.juice, 0, 0, 0, g); },
    syrup: (g) => { put(squeeze, M.white, 0, 0, 0, g); },
    liqueur: (g) => { put(BOTTLES[0], M.amber, 0, 0, 0, g); put(LABELS[0], M.label, 0, 0, 0, g); },
    gin: (g) => { put(BOTTLES[1], M.clear, 0, 0, 0, g); put(LABELS[1], M.label, 0, 0, 0, g); },
    batch: (g) => { put(BOTTLES[2], M.amber, 0, 0, 0, g); put(band(0.0348, 0.06, 0.12), M.label, 0, 0, 0, g); },
    glass: (g) => { for (let i = 0; i < 6; i++) put(coupe, M.glass, -0.115 + (i % 3) * 0.115, 0, -0.06 + Math.floor(i / 3) * 0.12, g); },
    garnish: (g) => {
      put(box(0.32, 0.05, 0.13), M.steel, 0, 0, 0, g);
      for (let i = 0; i < 4; i++) { put(box(0.066, 0.004, 0.1), M.rubber, -0.114 + i * 0.076, 0.05, 0, g); for (let k = 0; k < 6; k++) { const o = put(slice, i % 2 ? M.lime : M.lemon, -0.13 + i * 0.076 + (k % 2) * 0.032, 0.056, -0.034 + Math.floor(k / 2) * 0.034, g); o.scale.y = 0.6; } }
    },
    serve: (g) => { put(box(0.36, 0.007, 0.16), M.rubber, 0, 0, 0, g); put(coupe, M.glass, 0, 0.007, 0, g); put(liquid, M.drink, 0, 0.007, 0, g); },
  };
  const make = (key) => { const g = new Group(); build[key](g); scene.add(g); return g; };
  const one = {}, two = {};
  for (const k of Object.keys(build)) one[k] = make(k);
  for (const k of ['tins', 'juice', 'batch', 'glass', 'garnish', 'serve']) two[k] = make(k);

  const rnd = rng(7), o3 = new Object3D(), m4 = new Matrix4(), tmp = new Vector3();
  const ice = new InstancedMesh(new BoxGeometry(0.04, 0.04, 0.04), M.ice, 260);
  for (let i = 0; i < 260; i++) {
    o3.position.set((i < 130 ? A : A + PITCH) + (rnd() - 0.5) * 0.49, 0.715 + rnd() * 0.045, 0.55 + (rnd() - 0.5) * 0.37);
    o3.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o3.updateMatrix(); ice.setMatrixAt(i, o3.matrix);
  }
  scene.add(ice);

  // bottles that no drink on the list uses
  const spare = [];
  const used = [FOUND.liqueur[0], FOUND.syrup[0], FOUND.juice[0]];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 38; i++) {
    const x = -2.6 + i * 0.113 + rnd() * 0.016, z = row ? 2.02 : 2.26;
    if (x > 1.5 || (row && used.some((u) => Math.abs(u - x) < 0.12)) || rnd() < 0.12) continue;
    spare.push({ x, z, k: Math.floor(rnd() * 3), s: 0.94 + rnd() * 0.1, c: [0x5a2206, 0x10301c, 0x8a3d10, 0x15171a, 0x93a2a6, 0xa9b4b6][Math.floor(rnd() * 6)] });
  }
  const spareMesh = [0, 1, 2].map((k) => {
    const list = spare.filter((s) => s.k === k);
    const b = new InstancedMesh(BOTTLES[k], M.bottle, list.length), l = new InstancedMesh(LABELS[k], M.label, list.length);
    list.forEach((s, i) => b.setColorAt(i, new Color(s.c)));
    b.castShadow = true;
    scene.add(b, l);
    return { list, b, l };
  });

  // --- drawing marks: footprints, reach, route
  const mark = (color, opacity, depthTest = true) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest });
  const sole = new Shape();
  sole.moveTo(-0.03, -0.13); sole.bezierCurveTo(-0.045, -0.06, -0.03, -0.02, -0.036, 0.03); sole.bezierCurveTo(-0.055, 0.1, -0.03, 0.15, 0.004, 0.15);
  sole.bezierCurveTo(0.045, 0.15, 0.052, 0.09, 0.04, 0.03); sole.bezierCurveTo(0.03, -0.02, 0.04, -0.07, 0.032, -0.13); sole.bezierCurveTo(0.025, -0.16, -0.022, -0.16, -0.03, -0.13);
  const soleGeo = new ShapeGeometry(sole, 10);
  const addFeet = (x) => {
    const g = new Group(), m = mark(0x111111, 0);
    m.side = 2;
    for (const k of [-1, 1]) { const f = new Mesh(soleGeo, m); f.rotation.set(-Math.PI / 2, 0, k * 0.12); f.scale.x = k; f.position.set(k * 0.085, 0, 0); g.add(f); }
    g.position.set(x, 0.006, STAND[1] + 0.1);
    scene.add(g);
    return { g, m };
  };
  const stands = ROUTES.found.stands;
  const feet = stands.map(addFeet), feetTwo = addFeet(A + PITCH);
  const reach = [A, A + PITCH].map((x) => {
    const g = new Group(), disc = new Mesh(new CircleGeometry(REACH, 90), mark(RED, 0, false)), ring = new Mesh(new RingGeometry(REACH - 0.005, REACH + 0.005, 120), mark(RED, 0, false));
    disc.renderOrder = 3; ring.renderOrder = 4;
    g.add(disc, ring); g.rotation.x = -Math.PI / 2; g.position.set(x, 1.115, STAND[1]); scene.add(g);
    return { g, disc: disc.material, ring: ring.material };
  });
  function lift(k) { return { ice: 0.06, serve: 0.16, garnish: 0.09, glass: 0.16, tins: 0.19, juice: 0.26, syrup: 0.26, gin: 0.27, batch: 0.36 }[k] ?? 0.31; }
  function makeRoute({ stops, at }, dx = 0) {
    const pts = stops.map((k) => V(at[k]).add(new Vector3(dx, lift(k), 0))), path = new CurvePath();
    for (let i = 1; i < pts.length; i++) {
      const mid = pts[i - 1].clone().lerp(pts[i], 0.5);
      mid.y = Math.max(pts[i - 1].y, pts[i].y) + 0.05 + pts[i - 1].distanceTo(pts[i]) * 0.14;
      path.add(new QuadraticBezierCurve3(pts[i - 1], mid, pts[i]));
    }
    const cum = [0, ...path.getCurveLengths()], segs = (stops.length - 1) * 28, g = new TubeGeometry(path, segs, 0.0075, 8, false);
    const solid = new Mesh(g, mark(RED, 1)), behind = new Mesh(g, mark(RED, 0.28, false));
    solid.renderOrder = 6; behind.renderOrder = 5;
    const dot = new Mesh(new SphereGeometry(0.026, 20, 14), mark(RED, 1, false)); dot.renderOrder = 7;
    for (const m of [solid, behind, dot]) { m.visible = false; scene.add(m); }
    return { path, cum, len: cum[cum.length - 1], g, solid, behind, dot, unit: g.index.count / segs, segs };
  }
  const routes = {};
  for (const k in ROUTES) routes[k] = makeRoute(ROUTES[k]);
  const routeTwo = makeRoute(ROUTES.rebuilt, PITCH);

  // --- labels are HTML so they stay sharp; the text of each step says the same thing
  const layer = document.createElement('div');
  layer.className = 'station__labels';
  layer.setAttribute('aria-hidden', 'true');
  const labelSets = STEP_ROUTE.map((key, step) => {
    const list = [];
    const add = (cls, html, i, p) => { const el = document.createElement('span'); el.className = cls; el.innerHTML = html; el.hidden = true; layer.append(el); list.push({ el, i, p: V(p) }); };
    if (key) {
      const r = ROUTES[key], nums = step >= 5;
      for (const dx of nums ? [0, PITCH] : [0]) r.stops.forEach((k, i) => {
        const p = r.at[k];
        add(nums ? 'tag' : `tag tag--${step < 4 && k === 'garnish' ? 'r' : SIDE[k] || 'r'}`, `<b>${i + 1}</b>${nums ? '' : `<i>${NAMES[k]}</i>`}`, i, [p[0] + dx, p[1] + lift(k), p[2]]);
      });
    }
    const dims = { 4: [['3 ft reach', [A + REACH * 0.72, 1.115, STAND[1] + REACH * 0.7]]],
      6: [['3 ft reach', [A, 1.115, STAND[1] + REACH * 0.8]], ['3 ft reach', [A + PITCH, 1.115, STAND[1] + REACH * 0.8]], ['Guest side', [0.05, 0, -0.95]], ['Back bar', [0.05, 0.92, 2.12]], ['Sink', [0.05, 0.8, 0.55]]] }[step] || [];
    for (const [t, p] of dims) add('tag tag--dim', `<i>${t}</i>`, -1, p);
    return list;
  });
  stage.append(canvas, layer);

  // --- state
  let s = 0, target = 0, playing = null, visible = true, raf = 0, last = 0, W = 1, H = 1, dead = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 }, drag = { on: false, x0: 0, v: 0, tv: 0 };

  function pose() {
    const i = Math.min(LAST - 1, Math.floor(s)), f = ease(clamp01(s - i));
    const at = (n) => (s <= n - 1 ? 0 : s >= n ? 1 : ease(s - (n - 1))); // progress of the move into step n
    const toConcept = at(2), toBatch = at(3), toBuild = at(4), toTeam = at(5), work = at(1);

    let n = 0;
    for (const { list, b, l } of spareMesh) {
      list.forEach((c, j) => {
        const k = clamp01(toConcept * 1.6 - (n++ / spare.length) * 0.6), sc = Math.max(0.0001, c.s * (1 - k));
        m4.makeScale(sc, sc, sc).setPosition(c.x, 0.921 + k * 0.4, c.z);
        b.setMatrixAt(j, m4); l.setMatrixAt(j, m4);
      });
      b.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = true;
      b.visible = l.visible = toConcept < 1;
    }
    const arc = (g, a, b, t, h) => g.position.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(Math.PI * t) * h, lerp(a[2], b[2], t));
    for (const k of ['gin', 'liqueur', 'syrup']) {
      arc(one[k], FOUND[k], FOUND.batch, toBatch, k === 'gin' ? 0 : 0.5);
      const sc = 1 - clamp01((toBatch - 0.7) / 0.3);
      one[k].scale.setScalar(Math.max(0.0001, sc)); one[k].visible = sc > 0.001;
    }
    const bs = clamp01((toBatch - 0.65) / 0.35);
    one.batch.visible = bs > 0; one.batch.scale.setScalar(Math.max(0.0001, bs));
    for (const k of ['tins', 'juice', 'batch', 'glass', 'garnish', 'serve']) arc(one[k], FOUND[k], REBUILT[k], toBuild, 0.32);
    Object.keys(two).forEach((k, j) => {
      const t = clamp01(toTeam * 1.5 - j * 0.09), p = REBUILT[k];
      two[k].visible = t > 0; two[k].position.set(p[0] + PITCH, p[1] + (1 - ease(t)) * 0.4, p[2]); two[k].scale.setScalar(Math.max(0.0001, ease(t)));
    });
    feet.forEach((ft, j) => { ft.m.opacity = 0.82 * work * (stands[j] === A ? 1 : 1 - toBuild); ft.g.visible = ft.m.opacity > 0.01; });
    feetTwo.m.opacity = 0.82 * toTeam; feetTwo.g.visible = toTeam > 0.01;
    [toBuild, toTeam].forEach((k, j) => { reach[j].g.visible = k > 0.01; reach[j].disc.opacity = 0.05 * k; reach[j].ring.opacity = 0.9 * k; });

    const a = SHOTS[i], b = SHOTS[i + 1];
    const az = (lerp(a.az, b.az, f) + ptr.x * 4 + drag.v) * Math.PI / 180;
    const el = Math.min(89.5, lerp(a.el, b.el, f) + (s > 5.5 ? 0 : ptr.y * 2.5)) * Math.PI / 180;
    const off = shift(), vHalf = Math.tan((camera.fov * Math.PI) / 360), hHalf = vHalf * camera.aspect * (1 - Math.abs(off) * 2);
    // pull back a little in the middle of the long swing from the guest's side to the bartender's
    const dist = Math.max(lerp(a.w, b.w, f) / 2 / hHalf, lerp(a.h, b.h, f) / 2 / vHalf) * (1 + (s < 1 ? 0.12 * Math.sin(Math.PI * s) : 0));
    const tx = lerp(a.t[0], b.t[0], f), ty = lerp(a.t[1], b.t[1], f), tz = lerp(a.t[2], b.t[2], f);
    camera.position.set(tx + dist * Math.cos(el) * Math.sin(az), ty + dist * Math.sin(el), tz + dist * Math.cos(el) * Math.cos(az));
    camera.lookAt(tx, ty, tz);
    camera.near = dist * 0.3; camera.far = dist * 3;
    if (off) camera.setViewOffset(W, H, -off * W, 0, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function showRoute(step, progress) { // progress in metres of travel, or null to hide
    for (const r of [...Object.values(routes), routeTwo]) r.solid.visible = r.behind.visible = r.dot.visible = false;
    labelSets.forEach((set, n) => { if (n !== step || progress === null) set.forEach((l) => { l.el.hidden = true; }); });
    if (progress === null || !STEP_ROUTE[step]) return;
    const main = routes[STEP_ROUTE[step]];
    for (const r of step >= 5 ? [main, routeTwo] : [main]) {
      const u = Math.min(progress, r.len) / r.len;
      r.solid.visible = r.behind.visible = true;
      r.g.setDrawRange(0, Math.round(u * r.segs) * r.unit);
      r.dot.visible = u < 1;
      if (u < 1) r.dot.position.copy(r.path.getPointAt(u));
    }
    for (const l of labelSets[step]) { l.el.hidden = false; l.el.classList.toggle('is-on', l.i < 0 || progress >= main.cum[l.i] - 0.02); }
  }
  function placeLabels(step) {
    for (const l of labelSets[step]) { tmp.copy(l.p).project(camera); l.el.style.transform = `translate(${(((tmp.x + 1) / 2) * W).toFixed(1)}px,${(((1 - tmp.y) / 2) * H).toFixed(1)}px)`; }
  }
  const lenOf = (step) => (STEP_ROUTE[step] ? routes[STEP_ROUTE[step]].len : 0);

  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
    last = now;
    let busy = false, moved = false;
    if (Math.abs(target - s) > 0.0015) {
      const slow = Math.min(s, target) < 1 ? 0.62 : 1; // the first swing travels further, so it takes longer
      s += Math.sign(target - s) * Math.min(Math.abs(target - s), Math.max(0.3, Math.min(3.4, Math.abs(target - s) * 2.4)) * slow * dt);
      busy = moved = true;
      if (Math.abs(target - s) <= 0.0015) { s = target; playing = { step: target, d: 0, wait: 0.15 }; } else playing = null;
    }
    const k = Math.min(1, dt * 4);
    if (Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.002) { ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; busy = true; }
    if (Math.abs(drag.tv - drag.v) > 0.02) { drag.v += (drag.tv - drag.v) * Math.min(1, dt * (drag.on ? 14 : 3)); busy = true; }
    if (playing && playing.d < Infinity) {
      if (playing.wait > 0) playing.wait -= dt; else playing.d += dt * 3.2;
      if (playing.d >= lenOf(playing.step)) playing.d = Infinity;
      busy = true;
    }
    draw(moved);
    if (busy) request();
  }
  function draw(shadows = true) {
    pose();
    showRoute(Math.round(s), playing ? playing.d : null);
    if (playing) placeLabels(playing.step);
    if (shadows) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function request() { if (!raf && !dead && visible) raf = requestAnimationFrame(frame); }
  function resize() {
    W = stage.clientWidth || 1; H = stage.clientHeight || 1;
    renderer.setPixelRatio(still ? window.devicePixelRatio : Math.min(window.devicePixelRatio || 1, W > 900 ? 1.75 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    draw();
  }
  const wake = () => { last = performance.now(); request(); };

  // drag sideways to look around; it eases back when released
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => { drag.on = true; drag.x0 = e.clientX + drag.tv * 5; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag.on) { drag.tv = Math.max(-75, Math.min(75, (drag.x0 - e.clientX) / 5)); if (!raf) wake(); } });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { drag.on = false; drag.tv = 0; if (!raf) wake(); });

  const api = {
    canvas,
    go(step) { if (step !== target) { target = step; wake(); } },
    jump(step) { s = target = step; playing = { step, d: Infinity, wait: 0 }; draw(); },
    at(v) { s = target = v; playing = null; draw(); },
    replay() { if (s !== target) return; playing = { step: target, d: 0, wait: 0 }; wake(); },
    setVisible(v) { visible = v; if (v) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    pointer(x, y) { ptr.tx = x; ptr.ty = y; if (!raf) wake(); },
    resize,
    dispose() { dead = true; if (raf) cancelAnimationFrame(raf); renderer.dispose(); canvas.remove(); layer.remove(); },
  };
  resize();
  await renderer.compileAsync(scene, camera);
  draw();
  return api;
}

function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function studio() { // daylight room for the reflections: bright ceiling, tall windows on one side
  const sc = new Scene();
  sc.background = new Color(0.62, 0.65, 0.68);
  const panel = (w, h, x, y, z, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(1, 1, 1).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  panel(8, 8, 0, 7, 0, 1.5);
  for (let i = -2; i <= 2; i++) panel(1.1, 5, -6, 2.4, i * 2, 5);
  panel(9, 2.5, 0, 3.5, -7, 1.6); panel(9, 2.5, 0, 3.5, 7, 1.3);
  panel(14, 14, 0, -4, 0, 0.42);
  return sc;
}
