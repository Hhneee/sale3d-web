import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let activeCleanup = null;

function disposeScene(renderer, scene, controls, ro, rafId) {
  if (rafId) cancelAnimationFrame(rafId);
  if (ro) ro.disconnect();
  if (controls) controls.dispose();
  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    }
  });
  renderer.dispose();
}

export function cleanupThree() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

export function mountHeroThree(container) {
  if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = container.clientWidth || 320;
  const h = container.clientHeight || 320;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
  camera.position.set(0, 0.8, 4.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const group = new THREE.Group();
  const outerGeo = new THREE.IcosahedronGeometry(1.15, 0);
  const outerMat = new THREE.MeshBasicMaterial({ color: 0xa6a182, wireframe: true, transparent: true, opacity: 0.45 });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);

  const innerGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
  const innerMat = new THREE.MeshStandardMaterial({ color: 0xc69123, metalness: 0.65, roughness: 0.25 });
  const innerMesh = new THREE.Mesh(innerGeo, innerMat);

  group.add(outerMesh, innerMesh);
  scene.add(group);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(3, 4, 3);
  scene.add(keyLight, new THREE.AmbientLight(0xffffff, 0.6));

  // Programmatic AnimationMixer KeyframeTrack (Three.js Animation skill)
  const rotKF = new THREE.QuaternionKeyframeTrack(
    '.quaternion',
    [0, 4, 8],
    [0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, -1]
  );
  const clip = new THREE.AnimationClip('hero-spin', 8, [rotKF]);
  const mixer = new THREE.AnimationMixer(group);
  mixer.clipAction(clip).play();

  const clock = new THREE.Clock();
  let rafId = 0;

  const ro = new ResizeObserver(() => {
    const nw = container.clientWidth || 320;
    const nh = container.clientHeight || 320;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
  ro.observe(container);

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) return;
    const dt = clock.getDelta();
    mixer.update(dt);
    innerMesh.rotation.x += dt * 0.4;
    renderer.render(scene, camera);
  }
  animate();

  return () => disposeScene(renderer, scene, null, ro, rafId);
}

export function mountDetailThree(container, modelInfo) {
  cleanupThree();
  if (!container) return;

  const w = container.clientWidth || 780;
  const h = container.clientHeight || 480;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2f2ef);

  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(3.2, 2.1, 3.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 0.65, 0);

  // Studio 3-point lighting + shadow floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.ShadowMaterial({ opacity: 0.18 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(8, 16, 0xa6a182, 0xd4d4ce);
  grid.position.y = 0.002;
  scene.add(grid);

  const keyLight = new THREE.DirectionalLight(0xfff8ed, 2.5);
  keyLight.position.set(4, 6, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
  fillLight.position.set(-4, 3, -2);
  scene.add(keyLight, fillLight, new THREE.AmbientLight(0xffffff, 0.65));

  // Procedural Architectural Lounge Chair + Side Table
  const furniture = new THREE.Group();
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0xe5e5e0, roughness: 0.85, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.55, metalness: 0.1 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc69123, roughness: 0.25, metalness: 0.85 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.15), fabricMat);
  seat.position.set(0, 0.48, 0);
  seat.castShadow = true;

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.22), fabricMat);
  back.position.set(0, 0.92, -0.46);
  back.rotation.x = -0.14;
  back.castShadow = true;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 1.1), fabricMat);
  armL.position.set(-0.66, 0.66, 0);
  armL.castShadow = true;

  const armR = armL.clone();
  armR.position.x = 0.66;

  [[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.36, 12), woodMat);
    leg.position.set(lx, 0.18, lz);
    leg.castShadow = true;
    furniture.add(leg);
  });

  // Brass accent side table
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 32), brassMat);
  tableTop.position.set(1.25, 0.54, 0.2);
  tableTop.castShadow = true;
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 16), woodMat);
  tableLeg.position.set(1.25, 0.26, 0.2);
  tableLeg.castShadow = true;
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), brassMat);
  tableBase.position.set(1.25, 0.015, 0.2);

  furniture.add(seat, back, armL, armR, tableTop, tableLeg, tableBase);
  scene.add(furniture);

  // AnimationMixer Keyframe turntable + subtle breathing
  const mixer = new THREE.AnimationMixer(furniture);
  const rotKF = new THREE.QuaternionKeyframeTrack(
    '.quaternion',
    [0, 5, 10],
    [0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, -1]
  );
  const clip = new THREE.AnimationClip('turntable', 10, [rotKF]);
  const action = mixer.clipAction(clip);
  action.play();

  let wireframe = false;
  window.__threeControls = {
    togglePlay() {
      action.paused = !action.paused;
      return !action.paused;
    },
    toggleWireframe() {
      wireframe = !wireframe;
      [fabricMat, woodMat, brassMat].forEach((m) => (m.wireframe = wireframe));
      return wireframe;
    },
  };

  const clock = new THREE.Clock();
  let rafId = 0;

  const ro = new ResizeObserver(() => {
    const nw = container.clientWidth || 780;
    const nh = container.clientHeight || 480;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
  ro.observe(container);

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) return;
    const dt = clock.getDelta();
    mixer.update(dt);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  activeCleanup = () => disposeScene(renderer, scene, controls, ro, rafId);
}

window.__mountHeroThree = mountHeroThree;
window.__mountDetailThree = mountDetailThree;
window.__cleanupThree = cleanupThree;
