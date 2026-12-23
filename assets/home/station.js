import * as THREE from "./vendor/three.module.js";

const PAPER = 0xe7e1d6;
const INK = 0x161513;
const WHITE = 0xf4f0e8;
const PLATE = 0xd9d2c4;

function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(PAPER, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

function addLights(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 0.85);
  key.position.set(4.5, 8, 3.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xf0e6d4, 0.28);
  fill.position.set(-5, 3, -2);
  scene.add(fill);
}

function box(w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.02 })
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color: INK })
  );
  mesh.add(edges);
  return mesh;
}

function cyl(rTop, rBot, h, color, seg) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, h, seg || 16),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.04 })
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, 20),
    new THREE.LineBasicMaterial({ color: INK })
  );
  mesh.add(edges);
  return mesh;
}

function resize(renderer, camera, canvas) {
  const parent = canvas.parentElement;
  const w = parent.clientWidth || 640;
  const h = parent.clientHeight || 420;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function bindLoop(renderer, scene, camera, canvas, onFrame) {
  const host = canvas.parentElement;
  let running = true;
  const tick = () => {
    if (!running) return;
    onFrame();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  const onResize = () => resize(renderer, camera, canvas);
  window.addEventListener("resize", onResize);
  const io = new IntersectionObserver((entries) => {
    running = entries[0] && entries[0].isIntersecting;
    if (running) tick();
  }, { threshold: 0.05 });
  io.observe(host);
  resize(renderer, camera, canvas);
  host.classList.add("is-live");
  tick();
}

function scrollProgress(el) {
  const rect = el.getBoundingClientRect();
  const span = Math.max(1, rect.height + window.innerHeight);
  return Math.min(1, Math.max(0, (window.innerHeight - rect.top) / span));
}

export function mountStation(canvas) {
  const host = canvas.parentElement;
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  addLights(scene);

  const root = new THREE.Group();
  scene.add(root);

  const floor = box(9.2, 0.06, 6.4, PLATE);
  floor.position.y = -0.03;
  root.add(floor);

  const back = box(8.4, 2.4, 0.28, WHITE);
  back.position.set(0, 1.2, -2.55);
  root.add(back);

  for (let row = 0; row < 3; row += 1) {
    const shelf = box(8.1, 0.05, 0.34, WHITE);
    shelf.position.set(0, 0.55 + row * 0.62, -2.38);
    root.add(shelf);
    for (let i = 0; i < 14; i += 1) {
      const bottle = cyl(0.07, 0.08, 0.42, 0xeee8dc, 10);
      bottle.position.set(-3.5 + i * 0.54, 0.78 + row * 0.62, -2.38);
      root.add(bottle);
    }
  }

  const bar = box(8.4, 1.05, 1.15, WHITE);
  bar.position.set(0, 0.52, 0.15);
  root.add(bar);

  const rail = box(8.2, 0.08, 0.16, 0xcfc6b6);
  rail.position.set(0, 1.08, 0.68);
  root.add(rail);

  const ice = box(1.7, 0.22, 0.7, 0xe8eef0);
  ice.position.set(-1.7, 1.12, 0.12);
  root.add(ice);

  const sink = box(0.9, 0.18, 0.62, 0xd5dbe0);
  sink.position.set(-3.35, 1.12, 0.12);
  root.add(sink);

  const garnish = box(0.85, 0.16, 0.55, 0xe4dccb);
  garnish.position.set(-0.15, 1.12, 0.12);
  root.add(garnish);

  const pos = box(0.42, 0.38, 0.28, WHITE);
  pos.position.set(3.35, 1.28, 0.05);
  root.add(pos);

  for (let i = 0; i < 7; i += 1) {
    const stool = cyl(0.18, 0.18, 0.08, WHITE, 14);
    stool.position.set(-3.3 + i * 1.1, 0.72, 1.55);
    root.add(stool);
    const stem = cyl(0.035, 0.035, 0.68, WHITE, 8);
    stem.position.set(-3.3 + i * 1.1, 0.34, 1.55);
    root.add(stem);
  }

  const guest = box(8.4, 0.04, 1.3, PLATE);
  guest.position.set(0, 0.02, 2.15);
  root.add(guest);

  camera.position.set(6.4, 5.2, 7.2);
  camera.lookAt(0, 0.7, 0);

  bindLoop(renderer, scene, camera, canvas, () => {
    const t = scrollProgress(host.closest("#operations") || host);
    root.rotation.y = -0.55 + t * 0.95;
    camera.position.y = 5.2 - t * 0.7;
    camera.lookAt(0, 0.7, 0);
  });
}

export function mountEquipment(canvas) {
  const host = canvas.parentElement;
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  addLights(scene);

  const root = new THREE.Group();
  scene.add(root);

  const plinth = box(8.6, 0.08, 2.6, PLATE);
  plinth.position.y = -0.04;
  root.add(plinth);

  // Rotary evaporator study model
  const rotovap = new THREE.Group();
  const stand = box(0.18, 1.7, 0.18, WHITE);
  stand.position.set(-0.55, 0.85, 0);
  rotovap.add(stand);
  const motor = box(0.55, 0.42, 0.42, WHITE);
  motor.position.set(-0.15, 1.35, 0);
  rotovap.add(motor);
  const flask = cyl(0.28, 0.08, 0.5, WHITE, 18);
  flask.rotation.z = Math.PI / 2.6;
  flask.position.set(0.45, 1.28, 0);
  rotovap.add(flask);
  const condenser = cyl(0.08, 0.08, 0.9, WHITE, 12);
  condenser.rotation.z = Math.PI / 2.4;
  condenser.position.set(0.95, 1.62, 0);
  rotovap.add(condenser);
  const bath = cyl(0.38, 0.42, 0.28, WHITE, 18);
  bath.position.set(0.35, 0.2, 0);
  rotovap.add(bath);
  rotovap.position.set(-2.7, 0, 0);
  root.add(rotovap);

  // Centrifuge study model
  const centrifuge = new THREE.Group();
  const body = cyl(0.55, 0.62, 0.7, WHITE, 20);
  body.position.y = 0.4;
  centrifuge.add(body);
  const lid = cyl(0.5, 0.5, 0.1, WHITE, 20);
  lid.position.y = 0.8;
  centrifuge.add(lid);
  centrifuge.position.set(0, 0, 0);
  root.add(centrifuge);

  // Glycol chiller study model
  const chiller = new THREE.Group();
  const cabinet = box(1.15, 1.15, 0.85, WHITE);
  cabinet.position.y = 0.58;
  chiller.add(cabinet);
  const vent = box(0.7, 0.08, 0.04, PLATE);
  vent.position.set(0, 0.85, 0.44);
  chiller.add(vent);
  chiller.position.set(2.7, 0, 0);
  root.add(chiller);

  camera.position.set(0.2, 3.4, 7.4);
  camera.lookAt(0, 0.6, 0);

  bindLoop(renderer, scene, camera, canvas, () => {
    const t = scrollProgress(host.closest("#equipment") || host);
    root.rotation.y = -0.35 + t * 0.7;
  });
}
