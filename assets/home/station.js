import * as THREE from "./vendor/three.module.js";

const PAPER = 0xe7e1d6;
const INK = 0x161513;
const WHITE = 0xf3efe6;
const GREY = 0xd5cfc3;
const PLATE = 0xcfc6b6;
const STEEL = 0xc5cdd2;
const ICE = 0xe4ecee;
const RED = 0xb4331f;

const mats = {};
function mat(color, roughness, metalness) {
  const key = color + ":" + (roughness || 0.82) + ":" + (metalness || 0.04);
  if (!mats[key]) {
    mats[key] = new THREE.MeshStandardMaterial({
      color,
      roughness: roughness == null ? 0.82 : roughness,
      metalness: metalness == null ? 0.04 : metalness,
    });
  }
  return mats[key];
}

const edgeMat = new THREE.LineBasicMaterial({ color: INK });
const redMat = new THREE.LineBasicMaterial({ color: RED });

function addEdges(mesh, threshold) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, threshold == null ? 24 : threshold),
    edgeMat
  );
  mesh.add(edges);
  return mesh;
}

function solid(geo, color, roughness, metalness) {
  const mesh = new THREE.Mesh(geo, mat(color, roughness, metalness));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addEdges(mesh);
  return mesh;
}

function box(w, h, d, color) {
  return solid(new THREE.BoxGeometry(w, h, d), color == null ? WHITE : color);
}

function cyl(rt, rb, h, color, seg) {
  return solid(new THREE.CylinderGeometry(rt, rb, h, seg || 18), color == null ? WHITE : color);
}

function sph(r, color, seg) {
  return solid(new THREE.SphereGeometry(r, seg || 18, 14), color == null ? WHITE : color);
}

function place(mesh, x, y, z) {
  mesh.position.set(x, y, z);
  return mesh;
}

function bottle(x, y, z) {
  const g = new THREE.Group();
  const body = cyl(0.055, 0.062, 0.28, 0xeee8dc, 10);
  body.position.y = 0.14;
  const neck = cyl(0.018, 0.022, 0.1, 0xeee8dc, 8);
  neck.position.y = 0.33;
  g.add(body, neck);
  g.position.set(x, y, z);
  return g;
}

function stool(x, z) {
  const g = new THREE.Group();
  const seat = cyl(0.17, 0.17, 0.05, WHITE, 14);
  seat.position.y = 0.72;
  const stem = cyl(0.028, 0.028, 0.68, GREY, 8);
  stem.position.y = 0.34;
  const foot = cyl(0.16, 0.16, 0.03, GREY, 12);
  foot.position.y = 0.02;
  g.add(seat, stem, foot);
  g.position.set(x, 0, z);
  return g;
}

function person(x, z, seated) {
  const g = new THREE.Group();
  const body = cyl(0.13, 0.16, seated ? 0.42 : 0.7, GREY, 10);
  body.position.y = seated ? 0.95 : 0.55;
  const head = sph(0.11, WHITE, 12);
  head.position.y = seated ? 1.24 : 1.02;
  g.add(body, head);
  g.position.set(x, 0, z);
  return g;
}

function plinth(w, d) {
  const p = box(w, 0.06, d, PLATE);
  p.position.y = -0.03;
  p.receiveShadow = true;
  return p;
}

function ground(scene, size) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size || 18, size || 18),
    new THREE.ShadowMaterial({ opacity: 0.16 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xf7f1e6, 0xb7b0a4, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 0.95);
  key.position.set(5.2, 8.4, 3.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 28;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xf0e6d4, 0.28);
  fill.position.set(-4.5, 3.2, -2.4);
  scene.add(fill);
}

function ring(radius, color) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
  const pts = curve.getPoints(48).map((p) => new THREE.Vector3(p.x, 0.02, p.y));
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.LineLoop(geo, color === RED ? redMat : edgeMat);
}

function makeStation(full) {
  const root = new THREE.Group();
  root.add(plinth(9.4, 6.6));

  const back = place(box(8.4, 2.45, 0.22, WHITE), 0, 1.22, -2.55);
  root.add(back);
  for (let row = 0; row < 3; row += 1) {
    root.add(place(box(8.1, 0.045, 0.32, GREY), 0, 0.52 + row * 0.62, -2.38));
    for (let i = 0; i < 13; i += 1) root.add(bottle(-3.4 + i * 0.56, 0.55 + row * 0.62, -2.38));
  }

  root.add(place(box(8.4, 1.02, 1.12, WHITE), 0, 0.51, 0.12));
  root.add(place(box(8.2, 0.07, 0.14, PLATE), 0, 1.06, 0.64));
  root.add(place(box(1.65, 0.2, 0.68, ICE), -1.65, 1.12, 0.1));
  root.add(place(box(0.88, 0.16, 0.58, STEEL), -3.3, 1.12, 0.1));
  root.add(place(box(0.82, 0.14, 0.52, 0xe4dccb), -0.12, 1.12, 0.1));
  root.add(place(box(0.4, 0.36, 0.26, WHITE), 3.3, 1.26, 0.02));

  if (full !== false) {
    for (let i = 0; i < 7; i += 1) root.add(stool(-3.3 + i * 1.1, 1.52));
    root.add(place(box(8.4, 0.04, 1.25, PLATE), 0, 0.02, 2.12));
  }
  return root;
}

function sceneOpsStation() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 16);
  const root = makeStation(true);
  scene.add(root);
  root.add(person(-0.4, -0.85, false));
  return { scene, root, frustum: 5.4, target: new THREE.Vector3(0, 0.7, 0), mode: "axo" };
}

function sceneOpsPrep() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 16);
  const root = new THREE.Group();
  root.add(plinth(8.8, 6.2));
  root.add(place(box(8.2, 0.08, 1.3, WHITE), 0, 0.9, -1.7));
  root.add(place(box(8.2, 0.86, 1.2, GREY), 0, 0.43, -1.7));
  root.add(place(box(1.1, 0.12, 0.7, STEEL), -2.6, 0.98, -1.7));
  root.add(place(box(0.7, 1.15, 0.7, WHITE), 2.8, 1.5, -1.7));
  root.add(place(cyl(0.28, 0.08, 0.42, WHITE, 16), 2.55, 1.55, -1.55));
  root.children[root.children.length - 1].rotation.z = Math.PI / 2.5;
  root.add(place(cyl(0.42, 0.48, 0.55, WHITE, 18), 0.2, 1.22, -1.65));
  root.add(place(box(2.4, 1.7, 0.9, WHITE), -2.8, 0.85, 1.3));
  root.add(place(box(2.2, 0.08, 0.7, GREY), 1.4, 0.9, 1.35));
  root.add(place(box(2.2, 0.86, 0.64, GREY), 1.4, 0.43, 1.35));
  for (let i = 0; i < 6; i += 1) root.add(bottle(-0.6 + i * 0.28, 0.95, 1.35));
  scene.add(root);
  return { scene, root, frustum: 5.2, target: new THREE.Vector3(0, 0.7, 0), mode: "axo" };
}

function sceneOpsBatch() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 16);
  const root = new THREE.Group();
  root.add(plinth(8.4, 6.4));
  root.add(place(box(0.12, 2.4, 5.6, WHITE), -3.5, 1.2, 0));
  root.add(place(box(0.12, 2.4, 5.6, WHITE), 3.5, 1.2, 0));
  root.add(place(box(7.1, 2.4, 0.12, WHITE), 0, 1.2, -2.8));
  root.add(place(box(2.2, 2.1, 0.08, GREY), 0, 1.05, 2.75));
  for (let row = 0; row < 3; row += 1) {
    root.add(place(box(6.4, 0.05, 0.7, GREY), 0, 0.45 + row * 0.62, -2.2));
    root.add(place(box(0.7, 0.05, 4.6, GREY), -2.9, 0.45 + row * 0.62, 0));
    root.add(place(box(0.7, 0.05, 4.6, GREY), 2.9, 0.45 + row * 0.62, 0));
    for (let i = 0; i < 8; i += 1) {
      root.add(place(cyl(0.12, 0.12, 0.28, WHITE, 10), -2.2 + i * 0.62, 0.62 + row * 0.62, -2.2));
    }
  }
  const path = box(0.18, 0.02, 4.4, RED);
  path.position.set(0, 0.04, 0.2);
  root.add(path);
  scene.add(root);
  return { scene, root, frustum: 5.3, target: new THREE.Vector3(0, 0.8, 0), mode: "axo" };
}

function sceneOpsService() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 16);
  const root = makeStation(true);
  root.add(person(-0.2, -0.8, false));
  root.add(person(0.1, 2.15, true));
  const flow = box(0.08, 0.02, 2.4, RED);
  flow.position.set(0.15, 1.16, 0.7);
  root.add(flow);
  scene.add(root);
  return { scene, root, frustum: 5.5, target: new THREE.Vector3(0, 0.7, 0.2), mode: "axo" };
}

function sceneTrainRoom() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 18);
  const root = new THREE.Group();
  root.add(plinth(9.2, 7.2));
  root.add(place(box(8.6, 2.6, 0.12, WHITE), 0, 1.3, -3.1));
  root.add(place(box(3.4, 1.5, 0.06, GREY), 0, 1.55, -3.02));
  root.add(place(box(7.4, 0.08, 1.5, WHITE), 0, 0.78, -0.2));
  root.add(place(box(0.12, 0.74, 1.4, GREY), -3.4, 0.37, -0.2));
  root.add(place(box(0.12, 0.74, 1.4, GREY), 3.4, 0.37, -0.2));
  for (let i = 0; i < 6; i += 1) {
    root.add(place(box(0.42, 0.06, 0.42, WHITE), -2.6 + i * 1.05, 0.46, 1.15));
    root.add(person(-2.6 + i * 1.05, 1.15, true));
  }
  root.add(place(box(4.6, 1.02, 0.9, WHITE), 0, 0.51, -2.15));
  root.add(person(0, -2.15, false));
  scene.add(root);
  return { scene, root, frustum: 5.6, target: new THREE.Vector3(0, 0.8, -0.2), mode: "axo" };
}

function sceneTrainStation() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 16);
  const root = makeStation(true);
  root.add(person(-1.6, -0.85, false));
  root.add(person(1.5, -0.85, false));
  scene.add(root);
  return { scene, root, frustum: 5.4, target: new THREE.Vector3(0, 0.7, 0), mode: "axo" };
}

function studio(build) {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 10);
  const root = new THREE.Group();
  root.add(plinth(2.6, 2.6));
  build(root);
  scene.add(root);
  return { scene, root, frustum: 2.15, target: new THREE.Vector3(0, 0.7, 0), mode: "axo" };
}

const equipment = {
  "eq-rotovap": () => studio((root) => {
    root.add(place(box(0.14, 1.7, 0.14, GREY), -0.45, 0.85, 0));
    root.add(place(box(0.5, 0.38, 0.38, WHITE), -0.08, 1.38, 0));
    const flask = cyl(0.26, 0.07, 0.46, WHITE, 16);
    flask.rotation.z = Math.PI / 2.55;
    flask.position.set(0.42, 1.28, 0);
    root.add(flask);
    const cond = cyl(0.07, 0.07, 0.85, WHITE, 12);
    cond.rotation.z = Math.PI / 2.35;
    cond.position.set(0.88, 1.62, 0);
    root.add(cond);
    root.add(place(cyl(0.36, 0.4, 0.26, GREY, 18), 0.32, 0.2, 0));
  }),
  "eq-centrifuge": () => studio((root) => {
    root.add(place(cyl(0.52, 0.6, 0.62, WHITE, 22), 0, 0.38, 0));
    root.add(place(cyl(0.48, 0.48, 0.1, GREY, 22), 0, 0.74, 0));
    root.add(place(box(0.22, 0.08, 0.08, PLATE), 0.28, 0.42, 0.5));
  }),
  "eq-sousvide": () => studio((root) => {
    root.add(place(box(1.35, 0.7, 0.85, STEEL), 0, 0.38, 0));
    root.add(place(box(1.15, 0.04, 0.68, ICE), 0, 0.72, 0));
    root.add(place(box(0.18, 0.55, 0.18, WHITE), 0.48, 0.95, 0.22));
    root.add(place(box(0.28, 0.12, 0.16, GREY), 0.48, 1.26, 0.22));
  }),
  "eq-ultrasonic": () => studio((root) => {
    root.add(place(box(0.7, 0.85, 0.55, WHITE), 0, 0.46, 0));
    root.add(place(cyl(0.05, 0.05, 0.7, GREY, 10), 0, 1.2, 0));
    root.add(place(cyl(0.035, 0.02, 0.28, STEEL, 10), 0, 0.72, 0));
    root.add(place(box(0.34, 0.08, 0.18, PLATE), 0, 0.92, 0.22));
  }),
  "eq-spinzall": () => studio((root) => {
    root.add(place(cyl(0.5, 0.56, 0.85, WHITE, 22), 0, 0.48, 0));
    root.add(place(cyl(0.46, 0.46, 0.08, GREY, 22), 0, 0.94, 0));
    root.add(place(cyl(0.12, 0.12, 0.06, PLATE, 14), 0, 1.0, 0));
  }),
  "eq-vacuum": () => studio((root) => {
    root.add(place(box(1.4, 0.28, 0.7, WHITE), 0, 0.2, 0));
    root.add(place(box(1.4, 0.08, 0.7, GREY), 0, 0.42, -0.28));
    root.children[root.children.length - 1].rotation.x = -0.55;
    root.add(place(box(0.9, 0.02, 0.42, PLATE), 0, 0.36, 0.02));
  }),
  "eq-batching": () => studio((root) => {
    root.add(place(box(1.8, 1.7, 0.08, WHITE), 0, 0.88, -0.58));
    root.add(place(box(0.08, 1.7, 1.2, WHITE), -0.86, 0.88, 0));
    root.add(place(box(0.08, 1.7, 1.2, WHITE), 0.86, 0.88, 0));
    root.add(place(box(1.8, 0.08, 1.28, GREY), 0, 1.72, 0));
    for (let row = 0; row < 3; row += 1) {
      root.add(place(box(1.5, 0.04, 1.05, GREY), 0, 0.4 + row * 0.42, 0));
      for (let i = 0; i < 4; i += 1) root.add(place(cyl(0.1, 0.1, 0.22, WHITE, 10), -0.5 + i * 0.32, 0.54 + row * 0.42, 0));
    }
  }),
  "eq-chiller": () => studio((root) => {
    root.add(place(box(1.15, 1.2, 0.85, WHITE), 0, 0.64, 0));
    root.add(place(box(0.72, 0.08, 0.04, PLATE), 0, 0.95, 0.44));
    root.add(place(box(0.72, 0.08, 0.04, PLATE), 0, 0.78, 0.44));
    root.add(place(box(0.72, 0.08, 0.04, PLATE), 0, 0.61, 0.44));
    root.add(place(cyl(0.06, 0.06, 0.08, GREY, 10), -0.32, 0.28, 0.4));
    root.add(place(cyl(0.06, 0.06, 0.08, GREY, 10), 0.32, 0.28, 0.4));
  }),
};

function sceneBarBack() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 14);
  const root = new THREE.Group();
  root.add(plinth(8.2, 3.4));
  root.add(place(box(7.8, 2.6, 0.18, WHITE), 0, 1.3, -0.7));
  for (let row = 0; row < 4; row += 1) {
    root.add(place(box(7.5, 0.04, 0.3, GREY), 0, 0.4 + row * 0.55, -0.52));
    for (let i = 0; i < 14; i += 1) root.add(bottle(-3.3 + i * 0.5, 0.43 + row * 0.55, -0.52));
  }
  scene.add(root);
  return { scene, root, frustum: 4.4, target: new THREE.Vector3(0, 1.1, 0), mode: "axo" };
}

function sceneBarFront() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 14);
  const root = new THREE.Group();
  root.add(plinth(8.4, 4.2));
  root.add(place(box(8, 1.08, 0.7, WHITE), 0, 0.54, 0));
  root.add(place(box(8.1, 0.06, 0.86, GREY), 0, 1.1, 0.04));
  for (let i = 0; i < 7; i += 1) root.add(stool(-3.2 + i * 1.05, 1.15));
  scene.add(root);
  return { scene, root, frustum: 4.6, target: new THREE.Vector3(0, 0.7, 0.2), mode: "axo" };
}

function sceneBarUnder() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 14);
  const root = new THREE.Group();
  root.add(plinth(8.2, 3.6));
  root.add(place(box(7.8, 1.02, 1.15, WHITE), 0, 0.51, 0));
  root.add(place(box(1.5, 0.55, 0.7, ICE), -2.2, 0.4, 0.05));
  root.add(place(box(0.9, 0.5, 0.62, STEEL), -3.4, 0.38, 0.05));
  root.add(place(box(0.85, 0.42, 0.55, 0xe4dccb), -0.7, 0.36, 0.05));
  root.add(place(box(1.3, 0.7, 0.7, GREY), 1.1, 0.4, 0.05));
  root.add(place(box(1.1, 0.78, 0.7, WHITE), 2.7, 0.44, 0.05));
  scene.add(root);
  return { scene, root, frustum: 4.5, target: new THREE.Vector3(0, 0.55, 0), mode: "axo" };
}

function sceneBarReach() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 14);
  const root = makeStation(false);
  const r1 = ring(1.15, RED);
  r1.position.set(-0.2, 1.08, -0.15);
  const r2 = ring(2.05, RED);
  r2.position.set(-0.2, 1.08, -0.15);
  root.add(r1, r2);
  root.add(person(-0.2, -0.7, false));
  scene.add(root);
  return { scene, root, frustum: 5.2, target: new THREE.Vector3(0, 0.7, 0), mode: "axo" };
}

function sceneBarPlan() {
  const built = sceneOpsStation();
  built.mode = "plan";
  built.frustum = 5.6;
  return built;
}

function sceneBarElev() {
  const scene = new THREE.Scene();
  lights(scene);
  ground(scene, 14);
  const root = makeStation(true);
  scene.add(root);
  return { scene, root, frustum: 4.8, target: new THREE.Vector3(0, 0.9, 0), mode: "elev" };
}

function sceneBarAxo() {
  return sceneOpsStation();
}

const builders = {
  "ops-station": sceneOpsStation,
  "ops-prep": sceneOpsPrep,
  "ops-batch": sceneOpsBatch,
  "ops-service": sceneOpsService,
  "train-room": sceneTrainRoom,
  "train-station": sceneTrainStation,
  "bar-back": sceneBarBack,
  "bar-front": sceneBarFront,
  "bar-under": sceneBarUnder,
  "bar-reach": sceneBarReach,
  "bar-plan": sceneBarPlan,
  "bar-elev": sceneBarElev,
  "bar-axo": sceneBarAxo,
  ...equipment,
};

function scrollProgress(el) {
  const rect = el.getBoundingClientRect();
  const span = Math.max(1, rect.height + window.innerHeight);
  return Math.min(1, Math.max(0, (window.innerHeight - rect.top) / span));
}

function fitCamera(view, w, h) {
  const aspect = w / Math.max(1, h);
  const cam = view.camera;
  const f = view.frustum;
  cam.left = -f * aspect;
  cam.right = f * aspect;
  cam.top = f;
  cam.bottom = -f;
  cam.updateProjectionMatrix();
}

function placeCamera(view) {
  const cam = view.camera;
  const t = view.target;
  if (view.mode === "plan") {
    cam.position.set(t.x, 12, t.z + 0.01);
    cam.up.set(0, 0, -1);
    cam.lookAt(t.x, 0, t.z);
    return;
  }
  cam.up.set(0, 1, 0);
  if (view.mode === "elev") {
    cam.position.set(t.x, t.y + 0.4, t.z + 10);
    cam.lookAt(t);
    return;
  }
  cam.position.set(t.x + 7.2, t.y + 6.4, t.z + 7.2);
  cam.lookAt(t);
}

export function mountStudio() {
  const hosts = Array.prototype.slice.call(document.querySelectorAll(".render[data-scene]"));
  if (!hosts.length) return;

  const glCanvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(PAPER, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const views = [];
  hosts.forEach((host) => {
    const name = host.getAttribute("data-scene");
    const build = builders[name];
    const canvas = host.querySelector("canvas");
    if (!build || !canvas) return;
    const built = build();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
    const view = {
      host,
      canvas,
      ctx: canvas.getContext("2d"),
      scene: built.scene,
      root: built.root,
      camera,
      frustum: built.frustum,
      target: built.target,
      mode: built.mode,
      visible: false,
      dirty: true,
      hover: false,
    };
    placeCamera(view);
    host.addEventListener("pointerenter", () => { view.hover = true; });
    host.addEventListener("pointerleave", () => { view.hover = false; });
    views.push(view);
  });

  function sizeOf(view) {
    const stage = view.host.querySelector(".render-stage") || view.host;
    return {
      w: Math.max(1, stage.clientWidth),
      h: Math.max(1, stage.clientHeight),
    };
  }

  function paint(view) {
    const size = sizeOf(view);
    const dpr = renderer.getPixelRatio();
    fitCamera(view, size.w, size.h);
    renderer.setSize(size.w, size.h, false);
    renderer.render(view.scene, view.camera);
    view.canvas.width = Math.floor(size.w * dpr);
    view.canvas.height = Math.floor(size.h * dpr);
    view.canvas.style.width = size.w + "px";
    view.canvas.style.height = size.h + "px";
    view.ctx.setTransform(1, 0, 0, 1, 0, 0);
    view.ctx.drawImage(renderer.domElement, 0, 0, view.canvas.width, view.canvas.height);
    view.dirty = false;
    view.host.classList.add("is-live");
  }

  let last = 0;
  let raf = 0;
  let running = false;

  function anyVisible() {
    return views.some((view) => view.visible);
  }

  function shouldRun() {
    return document.visibilityState !== "hidden" && anyVisible();
  }

  function tick(now) {
    if (!shouldRun()) {
      running = false;
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
    const step = now - last > 32;
    views.forEach((view) => {
      if (!view.visible) return;
      const animate = view.hover || view.host.classList.contains("render--hero");
      if (animate && step) {
        const t = scrollProgress(view.host);
        if (view.mode === "axo") {
          view.root.rotation.y = -0.28 + t * 0.36 + (view.hover ? 0.06 : 0);
        }
        view.dirty = true;
      }
      if (view.dirty) paint(view);
    });
    if (step) last = now;
  }

  function startLoop() {
    if (running || !shouldRun()) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    running = false;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const view = views.find((item) => item.host === entry.target);
      if (!view) return;
      view.visible = entry.isIntersecting;
      if (view.visible) {
        view.dirty = true;
        paint(view);
      }
    });
    if (shouldRun()) startLoop();
    else stopLoop();
  }, { rootMargin: "80px 0px", threshold: 0.08 });
  views.forEach((view) => io.observe(view.host));

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") stopLoop();
    else startLoop();
  });

  window.addEventListener("resize", () => {
    views.forEach((view) => { view.dirty = true; });
  });

  views.forEach((view) => {
    if (view.host.getBoundingClientRect().top < window.innerHeight + 80) {
      view.visible = true;
      paint(view);
    }
  });
  startLoop();
}
