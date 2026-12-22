// 3D chip package for the homepage hero: one compute die (FHE engine tiles + NoC mesh + pad ring)
// on a silicon interposer with four HBM stacks. Areas: fhe (compute tiles), noc (the path from HBM
// into the chip: interposer traces, HBM interface blocks on the die edge, on-chip NoC mesh),
// chip (die body + pad ring). The HBM stacks themselves are memory and stay neutral.
// No text inside the scene; the page's cards carry labels.
import * as THREE from 'three';

const AREAS = ['fhe', 'noc', 'chip'];

export function mountPackage(canvas, opts = {}) {
  const t = Object.assign({
    substrate: 0x3d4855, substrateTop: 0x4a5562, interposer: 0xa3acb7, die: 0x1b2230,
    tile: 0x2c3646, mesh: 0x56627a, hbmA: 0xd3d7de, hbmB: 0xb3bac4, hbmBase: 0x5d6673,
    pad: 0xc9a54a, trace: 0x7d8796, shadow: 0.16,
    hemiSky: 0xffffff, hemiGround: 0x9aa0aa, hemi: 1.05, keyI: 1.9, rimI: 0.55, glow: 0.65,
    accent: { fhe: 0xe0702f, noc: 0x2f7bd0, chip: 0x8a63c9 },
    packet: 0x2f7bd0,
  }, opts.theme || {});
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    if (opts.onFail) opts.onFail(e);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const camBase = new THREE.Vector3(8.0, 7.4, 9.2);
  const target = new THREE.Vector3(0, 0.35, 0);

  scene.add(new THREE.HemisphereLight(t.hemiSky, t.hemiGround, t.hemi));
  const key = new THREE.DirectionalLight(0xffffff, t.keyI);
  key.position.set(4, 10, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  key.shadow.bias = -0.0006;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, t.rimI);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  if (t.shadow > 0) {
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: t.shadow }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.receiveShadow = true;
    scene.add(catcher);
  }

  const pkg = new THREE.Group();
  scene.add(pkg);
  const parts = { fhe: [], noc: [], chip: [] };
  const pickables = [];

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.1 }, o));
  // y is the bottom face of the box
  function box(w, h, d, m, x, y, z, area) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pkg.add(mesh);
    if (area) {
      parts[area].push(mesh);
      mesh.userData.area = area;
      pickables.push(mesh);
    }
    return mesh;
  }

  // package substrate and interposer
  box(6.6, 0.24, 6.6, mat(t.substrate, { roughness: 0.85 }), 0, 0, 0);
  box(6.3, 0.02, 6.3, mat(t.substrateTop, { roughness: 0.8 }), 0, 0.24, 0);
  box(5.4, 0.14, 4.4, mat(t.interposer, { metalness: 0.35, roughness: 0.4 }), 0, 0.26, 0);
  const IP_TOP = 0.40;

  // compute die
  const DIE_W = 2.2, DIE_D = 3.0, DIE_H = 0.2;
  box(DIE_W, DIE_H, DIE_D, mat(t.die, { metalness: 0.5, roughness: 0.32 }), 0, IP_TOP, 0, 'chip');
  const DIE_TOP = IP_TOP + DIE_H;

  // pad ring
  const padStep = 0.18;
  for (let x = -DIE_W / 2 + 0.12; x <= DIE_W / 2 - 0.11; x += padStep) {
    for (const z of [-DIE_D / 2 + 0.08, DIE_D / 2 - 0.08]) {
      box(0.07, 0.03, 0.07, mat(t.pad, { metalness: 0.8, roughness: 0.3 }), x, DIE_TOP, z, 'chip');
    }
  }
  for (let z = -DIE_D / 2 + 0.26; z <= DIE_D / 2 - 0.25; z += padStep) {
    for (const x of [-DIE_W / 2 + 0.08, DIE_W / 2 - 0.08]) {
      box(0.07, 0.03, 0.07, mat(t.pad, { metalness: 0.8, roughness: 0.3 }), x, DIE_TOP, z, 'chip');
    }
  }

  // FHE engine tiles (3 x 4) and the NoC mesh between them
  const colX = [-0.58, 0, 0.58], rowZ = [-0.96, -0.32, 0.32, 0.96];
  for (const x of colX) for (const z of rowZ) {
    box(0.44, 0.07, 0.5, mat(t.tile, { metalness: 0.3, roughness: 0.45 }), x, DIE_TOP, z, 'fhe');
  }
  for (const z of rowZ) box(1.84, 0.025, 0.035, mat(t.mesh, { metalness: 0.6, roughness: 0.35 }), 0, DIE_TOP, z, 'noc');
  for (const x of colX) box(0.035, 0.025, 2.3, mat(t.mesh, { metalness: 0.6, roughness: 0.35 }), x, DIE_TOP, 0, 'noc');

  // HBM stacks: base die + 8 DRAM layers, with traces to the die
  const HX = 2.05, HZ = 1.05, HW = 0.95, HD = 1.25;
  const stacks = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * HX, z = sz * HZ;
    box(HW, 0.1, HD, mat(t.hbmBase, { metalness: 0.4, roughness: 0.4 }), x, IP_TOP, z);
    for (let i = 0; i < 8; i++) {
      box(HW - 0.02, 0.07, HD - 0.02, mat(i % 2 ? t.hbmB : t.hbmA, { metalness: 0.25, roughness: 0.5 }), x, IP_TOP + 0.1 + i * 0.075, z);
    }
    const gap0 = DIE_W / 2, gap1 = HX - HW / 2;
    for (const dz of [-0.36, -0.12, 0.12, 0.36]) {
      box(gap1 - gap0, 0.025, 0.05, mat(t.trace, { metalness: 0.7, roughness: 0.3 }), sx * (gap0 + gap1) / 2, IP_TOP, z + dz, 'noc');
    }
    // HBM interface block (controller + PHY) on the die edge facing this stack
    box(0.1, 0.05, 0.7, mat(t.mesh, { metalness: 0.6, roughness: 0.35 }), sx * 0.92, DIE_TOP, z * 0.97, 'noc');
    stacks.push({ sx, x, z });
  }

  // packets: ping-pong between a compute tile and an HBM stack, over the NoC
  const packetMat = new THREE.MeshBasicMaterial({ color: t.packet });
  const packetGeo = new THREE.SphereGeometry(0.05, 16, 12);
  const packets = [];
  stacks.forEach((s, si) => {
    for (const lane of [-0.12, 0.12]) {
      const zt = s.z > 0 ? 0.96 : -0.96;
      const xt = lane < 0 ? 0 : s.sx * 0.58;
      const pts = [
        new THREE.Vector3(xt, DIE_TOP + 0.06, zt),
        new THREE.Vector3(s.sx * (DIE_W / 2 - 0.02), DIE_TOP + 0.06, s.z + lane),
        new THREE.Vector3(s.sx * (DIE_W / 2 + 0.03), IP_TOP + 0.05, s.z + lane),
        new THREE.Vector3(s.sx * (HX - HW / 2), IP_TOP + 0.05, s.z + lane),
      ];
      const lens = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); lens.push(l); total += l; }
      const m = new THREE.Mesh(packetGeo, packetMat);
      pkg.add(m);
      packets.push({ m, pts, lens, total, phase: (si * 2 + (lane > 0 ? 1 : 0)) * 0.37 });
    }
  });
  const place = (p, u) => {
    let d = u * p.total;
    for (let i = 0; i < p.lens.length; i++) {
      if (d <= p.lens[i] || i === p.lens.length - 1) {
        p.m.position.lerpVectors(p.pts[i], p.pts[i + 1], Math.min(1, d / p.lens[i]));
        return;
      }
      d -= p.lens[i];
    }
  };
  packets.forEach(p => place(p, 0.5));

  // highlight
  let hoverArea = null, forced = null;
  function applyHighlight() {
    const a = forced || hoverArea;
    for (const k of AREAS) for (const mesh of parts[k]) {
      const on = a === k;
      mesh.material.emissive.setHex(on ? t.accent[k] : 0x000000);
      mesh.material.emissiveIntensity = on ? t.glow : 0;
    }
  }

  // interaction: drag to rotate, hover/click to pick an area
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let dragging = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
  let rotY = -0.5, rotX = 0, idle = 0;
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';
  function pick() {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    const a = hit ? hit.object.userData.area : null;
    if (a !== hoverArea) {
      hoverArea = a;
      canvas.style.cursor = a ? 'pointer' : 'grab';
      applyHighlight();
      if (opts.onHover) opts.onHover(a);
    }
  }
  canvas.addEventListener('pointerdown', e => {
    dragging = true; lastX = downX = e.clientX; lastY = downY = e.clientY;
    stopIntro();
  });
  window.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) < 5 && hoverArea && opts.onClick) opts.onClick(hoverArea);
  });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (dragging) {
      rotY += (e.clientX - lastX) * 0.008;
      rotX = Math.max(-0.22, Math.min(0.3, rotX + (e.clientY - lastY) * 0.004));
      lastX = e.clientX; lastY = e.clientY; idle = 0;
    } else {
      pick();
    }
  });
  canvas.addEventListener('pointerleave', () => {
    if (dragging) return;
    if (hoverArea) { hoverArea = null; applyHighlight(); if (opts.onHover) opts.onHover(null); }
  });

  // short intro: light up each area once so the mapping to the cards is visible
  let introT = reduce ? -1 : 0;
  function stopIntro() {
    if (introT >= 0) { introT = -1; forced = null; applyHighlight(); if (opts.onHover) opts.onHover(null); }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const s = Math.max(1, 1.2 / camera.aspect);
    camera.position.copy(camBase).multiplyScalar(s);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);

  const clock = new THREE.Clock();
  let time = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    if (introT >= 0) {
      introT += dt;
      const step = Math.floor((introT - 0.6) / 1.1);
      const a = introT < 0.6 ? null : (AREAS[step] || null);
      if (a !== forced) { forced = a; applyHighlight(); if (opts.onHover) opts.onHover(a); }
      if (introT > 0.6 + 1.1 * AREAS.length) stopIntro();
    }
    if (!dragging && !reduce) {
      idle += dt;
      if (idle > 1.2 && !hoverArea && !forced) rotY += dt * 0.12;
    }
    pkg.rotation.y += (rotY - pkg.rotation.y) * 0.1;
    pkg.rotation.x += (rotX - pkg.rotation.x) * 0.1;
    if (!reduce) {
      for (const p of packets) {
        const u = ((time * 0.42 + p.phase) % 2);
        place(p, u < 1 ? u : 2 - u);
      }
    }
    renderer.render(scene, camera);
  }
  applyHighlight();
  frame();

  return {
    highlight(area) { introT = -1; forced = area; applyHighlight(); },
  };
}
