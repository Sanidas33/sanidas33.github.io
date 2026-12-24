// Drinks By Neat homepage: the bar station model.
// Source file. The page loads the bundled station.min.js; see README.md in this folder to rebuild it.
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry,
  DirectionalLight, EdgesGeometry, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry,
  Line, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  QuadraticBezierCurve3, CurvePath, RingGeometry, CircleGeometry, Scene, ShadowMaterial, SphereGeometry,
  TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { A, PITCH, REACH, STAND, FOUND, REBUILT, NAMES, ROUTES } from './layout.js';

const INK = 0x0c1829;
const ACCENT = 0xb9bd2f;
const V = (a) => new Vector3(a[0], a[1], a[2]);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// One camera shot per step: azimuth and elevation in degrees, target, visible width and height in metres.
const SHOTS = [
  { az: 13, el: 52, t: [0.0, 0.62, 1.02], w: 6.3, h: 3.9 },
  { az: -9, el: 49, t: [0.0, 0.66, 1.08], w: 6.0, h: 3.7 },
  { az: 8, el: 53, t: [0.0, 0.62, 1.02], w: 5.8, h: 3.6 },
  { az: 18, el: 53, t: [-1.12, 0.74, 0.6], w: 2.6, h: 2.25 },
  { az: -13, el: 54, t: [0.05, 0.6, 0.72], w: 5.7, h: 3.2 },
  { az: 0, el: 89.4, t: [0.05, 0.6, 0.86], w: 6.1, h: 3.6 },
];
// Which side of its number each name sits on, so names do not cover each other on a phone.
const SIDE = { gin: 'l', batch: 'l', liqueur: 'd', syrup: 'u', juice: 'd', garnish: 'l' };
const STEP_ROUTE = ['found', 'found', 'batched', 'rebuilt', 'rebuilt', 'rebuilt'];

export function mount(stage, { still = false, shift = () => 0, onDone } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'station__canvas';
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: still });
  renderer.setClearColor(INK, 1);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.5, 80);

  // --- light: a soft overhead studio, painted once and turned into an environment map
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();
  scene.add(new AmbientLight(0x9db4d0, 0.35));
  const sun = new DirectionalLight(0xffffff, 2.1);
  sun.position.set(-3.2, 7, 4.6);
  sun.target.position.set(0, 0, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 3.4, bottom: -3.4, near: 1, far: 14 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  // --- materials
  const std = (color, roughness, metalness = 0, extra = {}) => new MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const M = {
    stone: std(0x4b5a6c, 0.34, 0.0),
    carcass: std(0x223043, 0.7),
    steel: std(0xc3ccd6, 0.36, 0.9),
    steelDark: std(0x8593a3, 0.42, 0.85),
    well: std(0x2a3747, 0.5, 0.3),
    ice: std(0xc4d6e6, 0.12, 0, { transparent: true, opacity: 0.86 }),
    prop: std(0xeaf0f6, 0.22, 0.02),
    glass: std(0xf4f8fc, 0.05, 0, { transparent: true, opacity: 0.5 }),
    clutter: std(0xffffff, 0.22, 0.05),
    accent: std(ACCENT, 0.3, 0),
    ghost: std(0x2a3a4e, 0.6, 0, { transparent: true, opacity: 0.3, depthWrite: false }),
    rubber: std(0x0a1320, 0.9),
  };
  const edge = new LineBasicMaterial({ color: 0x6d86a3, transparent: true, opacity: 0.5, toneMapped: false });
  const edgeSoft = new LineBasicMaterial({ color: 0x6d86a3, transparent: true, opacity: 0.32, toneMapped: false });

  const box = (w, h, d, x, y, z, mat, lines = edge, parent = scene) => {
    const g = new BoxGeometry(w, h, d);
    const m = new Mesh(g, mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = mat !== M.ghost;
    m.receiveShadow = true;
    if (lines) m.add(new LineSegments(new EdgesGeometry(g), lines));
    parent.add(m);
    return m;
  };
  const lathe = (pts, seg = 28) => new LatheGeometry(pts.map((p) => new Vector2(p[0], p[1])), seg);
  const put = (geo, mat, x, y, z, parent = scene) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // --- floor: shadow catcher plus a one-metre grid that fades out
  const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ color: 0x02060c, opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  scene.add(grid());

  // --- what the room already has and keeps
  box(5.5, 0.05, 0.68, 0, 1.05, -0.02, M.stone);                 // bar top
  box(5.4, 1.05, 0.1, 0, 0, -0.18, M.carcass, edgeSoft);          // bar front
  box(5.3, 0.045, 0.5, 0, 0.73, 0.55, M.steel);                   // underbar worktop
  for (const x of [-2.6, -1.75, -0.65, 0.3, 0.75, 1.85, 2.6]) box(0.04, 0.73, 0.04, x, 0, 0.76, M.steelDark, null);
  box(5.3, 0.03, 0.42, 0, 0.18, 0.55, M.steelDark, edgeSoft);     // low shelf
  for (const x of [A, A + PITCH]) {                                 // ice wells and speed rails stay where the plumbing is
    box(0.56, 0.03, 0.4, x, 0.765, 0.55, M.well);
    box(1.0, 0.14, 0.13, x, 0.5, 0.87, M.steelDark);
  }
  box(0.42, 0.02, 0.36, 0.05, 0.772, 0.55, M.well);               // sink
  const tap = put(new CylinderGeometry(0.014, 0.014, 0.24, 12), M.steel, 0.05, 0.89, 0.36);
  tap.castShadow = true;
  box(0.02, 0.02, 0.14, 0.05, 1.0, 0.42, M.steel, null);
  // fridge under the bar, right-hand end
  box(0.66, 0.68, 0.46, 2.26, 0.02, 0.55, M.steel);
  box(0.02, 0.3, 0.03, 1.99, 0.25, 0.79, M.steelDark, null);
  // back bar, shown cut away so the aisle stays visible
  box(5.3, 0.88, 0.5, 0, 0, 2.12, M.ghost);
  const backTop = box(5.4, 0.04, 0.56, 0, 0.88, 2.12, M.stone);
  backTop.castShadow = false;
  // guest side
  for (let i = 0; i < 6; i++) {
    const x = -2.2 + i * 0.88;
    put(new CylinderGeometry(0.17, 0.17, 0.05, 32), M.carcass, x, 0.76, -0.72);
    put(new CylinderGeometry(0.016, 0.016, 0.74, 10), M.steelDark, x, 0.37, -0.72);
    put(new CylinderGeometry(0.15, 0.16, 0.015, 32), M.carcass, x, 0.01, -0.72);
  }

  // --- ice
  const cube = new BoxGeometry(0.042, 0.042, 0.042);
  const ice = new InstancedMesh(cube, M.ice, 150);
  const o = new Object3D();
  const rnd = rng(7);
  for (let i = 0; i < 150; i++) {
    const cx = i < 75 ? A : A + PITCH;
    o.position.set(cx + (rnd() - 0.5) * 0.46, 0.8 + rnd() * 0.035, 0.55 + (rnd() - 0.5) * 0.31);
    o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    o.updateMatrix();
    ice.setMatrixAt(i, o.matrix);
  }
  ice.castShadow = true;
  scene.add(ice);

  // --- props
  const bottleGeo = lathe([[0, 0], [0.036, 0], [0.039, 0.008], [0.039, 0.17], [0.034, 0.195], [0.016, 0.225], [0.0135, 0.285], [0.017, 0.288], [0.017, 0.3], [0, 0.3]]);
  const squeezeGeo = lathe([[0, 0], [0.036, 0], [0.038, 0.01], [0.038, 0.18], [0.03, 0.2], [0.012, 0.215], [0.005, 0.27], [0, 0.27]]);
  const tinGeo = lathe([[0, 0], [0.032, 0], [0.045, 0.17], [0.047, 0.17], [0.047, 0.174], [0.043, 0.172]]);
  const coupeGeo = lathe([[0, 0], [0.036, 0], [0.036, 0.003], [0.005, 0.01], [0.004, 0.085], [0.02, 0.095], [0.044, 0.118], [0.05, 0.142], [0.0485, 0.142], [0.042, 0.12], [0.018, 0.099], [0, 0.096]], 36);
  const liquidGeo = lathe([[0, 0.097], [0.018, 0.1], [0.041, 0.121], [0.0455, 0.133], [0, 0.133]], 36);

  const build = {
    tins: (g) => {
      put(tinGeo, M.steel, -0.05, 0, 0.02, g);
      const b = put(tinGeo, M.steel, 0.055, 0.174, -0.02, g);
      b.rotation.x = Math.PI;
      box(0.26, 0.006, 0.2, 0, -0.012, 0, M.rubber, null, g);
    },
    juice: (g) => { put(squeezeGeo, M.prop, 0, 0, 0, g); },
    syrup: (g) => { put(squeezeGeo, M.prop, 0, 0, 0, g); },
    liqueur: (g) => { put(bottleGeo, M.prop, 0, 0, 0, g); },
    gin: (g) => { put(bottleGeo, M.prop, 0, 0, 0, g); },
    batch: (g) => { put(bottleGeo, M.accent, 0, 0, 0, g); },
    glass: (g) => {
      for (let i = 0; i < 6; i++) put(coupeGeo, M.glass, -0.11 + (i % 3) * 0.11, 0, -0.06 + Math.floor(i / 3) * 0.12, g);
    },
    garnish: (g) => {
      box(0.3, 0.05, 0.13, 0, 0, 0, M.steel, edge, g);
      for (let i = 0; i < 4; i++) box(0.058, 0.012, 0.1, -0.105 + i * 0.07, 0.045, 0, i % 2 ? M.prop : M.accent, null, g);
    },
    serve: (g) => {
      box(0.34, 0.008, 0.2, 0, 0, 0, M.rubber, null, g);
      put(coupeGeo, M.glass, 0, 0.008, 0, g);
      put(liquidGeo, M.accent, 0, 0.008, 0, g);
    },
  };
  const make = (key) => { const g = new Group(); build[key](g); scene.add(g); return g; };
  const one = {}, two = {};
  for (const k of Object.keys(build)) one[k] = make(k);
  for (const k of ['tins', 'juice', 'batch', 'glass', 'garnish', 'serve']) two[k] = make(k);

  // bottles that no drink on the list uses
  const clutterAt = [];
  const used = [FOUND.liqueur[0], FOUND.syrup[0], FOUND.juice[0]];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 34; i++) {
      const x = -2.55 + i * 0.118 + rnd() * 0.02;
      const z = row ? 2.02 : 2.24;
      if (x > 1.5) continue;
      if (row && used.some((u) => Math.abs(u - x) < 0.12)) continue;
      if (rnd() < 0.14) continue;
      clutterAt.push([x, 0.92, z, 0.82 + rnd() * 0.32]);
    }
  }
  const clutter = new InstancedMesh(bottleGeo, M.clutter, clutterAt.length);
  clutterAt.forEach((_, n) => clutter.setColorAt(n, new Color([0x4f6076, 0x6b7a8c, 0x3d4d61, 0x5b6f7f, 0x47566a][Math.floor(rnd() * 5)])));
  clutter.castShadow = true;
  scene.add(clutter);

  // --- where the bartender has to stand
  const feet = [];
  const soleMat = () => new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const soleGeo = new CapsuleGeometry(0.036, 0.15, 6, 14);
  const addFeet = (x, z) => {
    const g = new Group();
    const m = soleMat();
    for (const s of [-1, 1]) {
      const f = new Mesh(soleGeo, m);
      f.rotation.set(Math.PI / 2, 0, s * -0.12);
      f.scale.set(1, 1, 0.02);
      f.position.set(s * 0.085, 0, 0);
      g.add(f);
    }
    g.position.set(x, 0.012, z);
    g.renderOrder = 3;
    scene.add(g);
    return { g, m };
  };
  const stands = ROUTES.found.stands;
  stands.forEach((x) => feet.push(addFeet(x, STAND[1] + 0.08)));
  const feetTwo = addFeet(A + PITCH, STAND[1] + 0.08);

  // --- reach
  const reach = [A, A + PITCH].map((x) => {
    const g = new Group();
    const disc = new Mesh(new CircleGeometry(REACH, 72), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }));
    const ring = new Mesh(new RingGeometry(REACH - 0.006, REACH + 0.006, 96), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }));
    g.add(disc, ring);
    g.rotation.x = -Math.PI / 2;
    g.position.set(x, 1.12, STAND[1]);
    scene.add(g);
    return { disc: disc.material, ring: ring.material };
  });

  // --- the route of one drink
  const routes = {};
  for (const k in ROUTES) routes[k] = makeRoute(ROUTES[k]);
  const routeTwo = makeRoute(ROUTES.rebuilt, PITCH);
  function makeRoute({ stops, at }, dx = 0) {
    const pts = stops.map((s) => V(at[s]).add(new Vector3(dx, lift(s), 0)));
    const path = new CurvePath();
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const d = a.distanceTo(b);
      const mid = a.clone().lerp(b, 0.5);
      mid.y = Math.max(a.y, b.y) + 0.06 + d * 0.16;
      path.add(new QuadraticBezierCurve3(a, mid, b));
    }
    const lens = path.getCurveLengths();
    lens.forEach((l) => cum.push(l));
    const segs = (stops.length - 1) * 26;
    const geo = new TubeGeometry(path, segs, 0.0095, 7, false);
    const mesh = new Mesh(geo, new MeshBasicMaterial({ color: ACCENT, transparent: true, depthTest: false, toneMapped: false }));
    mesh.renderOrder = 5;
    mesh.visible = false;
    scene.add(mesh);
    const dot = new Mesh(new SphereGeometry(0.03, 20, 14), new MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, toneMapped: false }));
    dot.renderOrder = 6;
    dot.visible = false;
    scene.add(dot);
    return { path, cum, len: cum[cum.length - 1], mesh, dot, total: geo.index.count, unit: geo.index.count / segs, segs };
  }
  function lift(s) { return { ice: 0.08, serve: 0.16, garnish: 0.07, glass: 0.15, tins: 0.18 }[s] ?? 0.3; }

  // --- labels are HTML so they stay sharp; the text of each step says the same thing
  const layer = document.createElement('div');
  layer.className = 'station__labels';
  layer.setAttribute('aria-hidden', 'true');
  const labelSets = STEP_ROUTE.map((key, step) => {
    const r = ROUTES[key];
    const list = [];
    const numbersOnly = step >= 4;
    for (const dx of numbersOnly ? [0, PITCH] : [0]) {
      r.stops.forEach((s, i) => {
        const el = document.createElement('span');
        el.className = numbersOnly ? 'tag tag--num' : `tag tag--${step < 3 && s === 'garnish' ? 'r' : SIDE[s] || 'r'}`;
        el.innerHTML = numbersOnly ? `<b>${i + 1}</b>` : `<b>${i + 1}</b><i>${NAMES[s]}</i>`;
        el.hidden = true;
        layer.append(el);
        list.push({ el, i, p: V(r.at[s]).add(new Vector3(dx, lift(s), 0)) });
      });
    }
    const dims = step === 3 ? [['3 ft reach', [A + REACH * 0.72, 1.12, STAND[1] + REACH * 0.7]]]
      : step === 5 ? [['3 ft reach', [A, 1.12, STAND[1] + REACH]], ['3 ft reach', [A + PITCH, 1.12, STAND[1] + REACH]], ['Guest side', [0.05, 0, -0.72]], ['Back bar', [0.05, 0.92, 2.12]]] : [];
    for (const [text, p] of dims) {
      const el = document.createElement('span');
      el.className = 'tag tag--dim';
      el.innerHTML = `<i>${text}</i>`;
      el.hidden = true;
      layer.append(el);
      list.push({ el, i: -1, p: V(p) });
    }
    return list;
  });
  stage.append(canvas, layer);

  // --- state
  let s = 0, target = 0, playing = null, visible = true, raf = 0, last = 0, W = 1, H = 1, dead = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const m4 = new Matrix4(), tmp = new Vector3();

  function pose() {
    const i = Math.min(4, Math.floor(s)), f = ease(clamp01(s - i));
    const at = (n) => (s <= n - 1 ? 0 : s >= n ? 1 : ease(s - (n - 1))); // progress of the move into step n
    const toConcept = at(1), toBatch = at(2), toBuild = at(3), toTeam = at(4);

    clutterAt.forEach((c, n) => {
      const k = clamp01(toConcept * 1.6 - (n / clutterAt.length) * 0.6);
      const sc = Math.max(0.0001, c[3] * (1 - k));
      m4.makeScale(sc, sc, sc).setPosition(c[0], c[1] + k * 0.35, c[2]);
      clutter.setMatrixAt(n, m4);
    });
    clutter.instanceMatrix.needsUpdate = true;
    clutter.visible = toConcept < 1;

    const arc = (g, a, b, t, h) => g.position.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(Math.PI * t) * h, lerp(a[2], b[2], t));
    for (const k of ['gin', 'liqueur', 'syrup']) {
      arc(one[k], FOUND[k], FOUND.batch, toBatch, k === 'gin' ? 0 : 0.5);
      const sc = 1 - clamp01((toBatch - 0.7) / 0.3);
      one[k].scale.setScalar(Math.max(0.0001, sc));
      one[k].visible = sc > 0.001;
    }
    const bs = clamp01((toBatch - 0.65) / 0.35);
    one.batch.visible = bs > 0;
    one.batch.scale.setScalar(Math.max(0.0001, bs));
    for (const k of ['tins', 'juice', 'batch', 'glass', 'garnish', 'serve']) arc(one[k], FOUND[k], REBUILT[k], toBuild, 0.35);
    Object.keys(two).forEach((k, n) => {
      const t = clamp01(toTeam * 1.5 - n * 0.09);
      const p = REBUILT[k];
      two[k].visible = t > 0;
      two[k].position.set(p[0] + PITCH, p[1] + (1 - ease(t)) * 0.45, p[2]);
      two[k].scale.setScalar(Math.max(0.0001, ease(t)));
    });

    feet.forEach((ft, n) => { ft.m.opacity = (stands[n] === A ? 0.8 : 0.8 * (1 - toBuild)); ft.g.visible = ft.m.opacity > 0.01; });
    feetTwo.m.opacity = 0.8 * toTeam; feetTwo.g.visible = toTeam > 0.01;
    reach[0].disc.opacity = 0.05 * toBuild; reach[0].ring.opacity = 0.75 * toBuild;
    reach[1].disc.opacity = 0.05 * toTeam; reach[1].ring.opacity = 0.75 * toTeam;

    const a = SHOTS[i], b = SHOTS[i + 1];
    const az = (lerp(a.az, b.az, f) + ptr.x * 5) * Math.PI / 180;
    const el = Math.min(89.4, lerp(a.el, b.el, f) + ptr.y * 3 * (s > 4.5 ? 0 : 1)) * Math.PI / 180;
    const off = shift(), freeW = 1 - Math.abs(off) * 2;
    const vHalf = Math.tan((camera.fov * Math.PI) / 360), hHalf = vHalf * camera.aspect * freeW;
    const dist = Math.max(lerp(a.w, b.w, f) / 2 / hHalf, lerp(a.h, b.h, f) / 2 / vHalf);
    const tx = lerp(a.t[0], b.t[0], f), ty = lerp(a.t[1], b.t[1], f), tz = lerp(a.t[2], b.t[2], f);
    camera.position.set(tx + dist * Math.cos(el) * Math.sin(az), ty + dist * Math.sin(el), tz + dist * Math.cos(el) * Math.cos(az));
    camera.lookAt(tx, ty, tz);
    if (off) camera.setViewOffset(W, H, -off * W, 0, W, H); else camera.clearViewOffset();
    camera.updateMatrixWorld();
  }

  function showRoute(step, progress) { // progress in metres of travel, or null to hide
    for (const r of [...Object.values(routes), routeTwo]) { r.mesh.visible = false; r.dot.visible = false; }
    labelSets.forEach((set, n) => { if (n !== step || progress === null) set.forEach((l) => { l.el.hidden = true; }); });
    if (progress === null) return;
    const main = routes[STEP_ROUTE[step]];
    for (const r of step >= 4 ? [main, routeTwo] : [main]) {
      const d = Math.min(progress, r.len);
      const u = d / r.len;
      r.mesh.visible = true;
      r.mesh.geometry.setDrawRange(0, Math.round(u * r.segs) * r.unit);
      r.dot.visible = u < 1;
      if (u < 1) r.dot.position.copy(r.path.getPointAt(u));
    }
    for (const l of labelSets[step]) {
      l.el.hidden = false;
      l.el.classList.toggle('is-on', l.i < 0 || progress >= main.cum[l.i] - 0.02);
    }
  }
  function placeLabels(step) {
    for (const l of labelSets[step]) {
      tmp.copy(l.p).project(camera);
      l.el.style.transform = `translate(${(((tmp.x + 1) / 2) * W).toFixed(1)}px,${(((1 - tmp.y) / 2) * H).toFixed(1)}px)`;
    }
  }

  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
    last = now;
    let busy = false, moved = false;
    if (Math.abs(target - s) > 0.0015) {
      const v = Math.max(0.35, Math.min(3.2, Math.abs(target - s) * 2.6));
      s += Math.sign(target - s) * Math.min(Math.abs(target - s), v * dt);
      busy = moved = true;
      if (Math.abs(target - s) <= 0.0015) { s = target; playing = { step: target, d: 0, wait: 0.15 }; }
      else playing = null;
    }
    const pd = Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y);
    if (pd > 0.002) { ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 4); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 4); busy = true; }
    if (playing && playing.d < Infinity) {
      if (playing.wait > 0) playing.wait -= dt;
      else playing.d += dt * 3.2;
      if (playing.d >= routes[STEP_ROUTE[playing.step]].len) { playing.d = Infinity; onDone && onDone(playing.step); }
      busy = true;
    }
    draw(moved);
    if (busy && visible) request();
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
    renderer.setPixelRatio(still ? window.devicePixelRatio : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    draw();
  }

  const api = {
    canvas,
    go(step) { if (step !== target) { target = step; last = performance.now(); request(); } },
    jump(step) { s = target = step; playing = { step, d: Infinity, wait: 0 }; draw(); },
    replay() { if (s !== target) return; playing = { step: target, d: 0, wait: 0 }; last = performance.now(); request(); },
    setVisible(v) { visible = v; if (v) { last = performance.now(); request(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    pointer(x, y) { ptr.tx = x; ptr.ty = y; request(); },
    resize, get running() { return !!raf; },
    dispose() { dead = true; if (raf) cancelAnimationFrame(raf); renderer.dispose(); canvas.remove(); layer.remove(); },
  };
  resize();
  return renderer.compileAsync(scene, camera).then(() => { draw(); return api; });
}

function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function grid() {
  const pos = [], col = [];
  const base = new Color(INK), line = new Color(0x3b5270), c = new Color();
  const fade = (x, z) => { const r = Math.hypot(x / 1.45, z - 0.9) / 5.2; return Math.max(0, 1 - r * r); };
  const seg = (x1, z1, x2, z2) => {
    for (const [x, z] of [[x1, z1], [x2, z2]]) { pos.push(x, 0.002, z); c.copy(base).lerp(line, fade(x, z)); col.push(c.r, c.g, c.b); }
  };
  for (let i = -9; i <= 9; i++) for (let j = -7; j < 9; j += 0.5) { seg(i, j, i, j + 0.5); if (Math.abs(i) <= 7) seg(j, i, j + 0.5, i); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return new LineSegments(g, new LineBasicMaterial({ vertexColors: true, toneMapped: false }));
}

function studio() {
  const sc = new Scene();
  sc.background = new Color(0x18283d);
  const panel = (w, h, x, y, z, k) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(1, 1, 1).multiplyScalar(k), side: 2 }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(7, 3, 0, 6, 1, 6);
  panel(9, 3.4, 0, 5, -6, 3.4);
  panel(3, 5, -7, 3, 2, 2.4);
  panel(3, 5, 7, 2, -2, 1.4);
  return sc;
}
