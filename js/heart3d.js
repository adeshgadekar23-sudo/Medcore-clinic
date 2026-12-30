import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

(function initHeartNetwork() {
  const canvas = document.getElementById("heart-3d-canvas");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    canvas.style.display = "none";
    return;
  }

  const wrap = canvas.parentElement;
  function size() {
    const w = wrap.clientWidth || 720;
    const h = wrap.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    return { w, h };
  }
  const initDim = size();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, initDim.w / initDim.h, 0.1, 100);
  camera.position.set(0, 0.3, 15.2);

  const root = new THREE.Group();
  root.position.set(0.8, 0.1, 0);
  scene.add(root);

  // 1. Sculpted 3D Anatomical Heart Point Cloud (parametric volumetric heart + upper aortic arch)
  const heartPts = [];
  const heartColors = [];
  const cTeal = new THREE.Color(0x19c3b1);
  const cSky = new THREE.Color(0x38bdf8);
  const cCoral = new THREE.Color(0xff6b5e);

  const totalSamples = 1400;
  for (let i = 0; i < totalSamples; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = (Math.random() - 0.5) * Math.PI;
    const shell = 0.86 + Math.random() * 0.16;

    // Classic 3D volumetric heart curve scaled with anatomical asymmetry
    const hx = 16 * Math.pow(Math.sin(u), 3);
    const hy = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
    const depthProfile = Math.cos(v);
    const x = (hx * 0.21) * Math.abs(depthProfile) * shell;
    const y = (hy * 0.21) * shell + (x > 0 ? 0.15 : -0.05);
    const z = Math.sin(v) * 2.15 * (1 - Math.abs(hy) / 28) * shell;

    heartPts.push(new THREE.Vector3(x, y, z));

    const mix = THREE.MathUtils.clamp((y + 3.4) / 6.8, 0, 1);
    const col = cTeal.clone().lerp(cSky, mix);
    if (Math.random() < 0.14) col.lerp(cCoral, 0.65);
    heartColors.push(col.r, col.g, col.b);
  }

  // Add upper aortic arch & vessel cluster particles
  for (let i = 0; i < 180; i++) {
    const t = i / 180;
    const ang = t * Math.PI * 1.15;
    const ax = -0.35 + Math.cos(ang) * 1.05 + (Math.random() - 0.5) * 0.24;
    const ay = 2.65 + Math.sin(ang) * 1.25 + (Math.random() - 0.5) * 0.24;
    const az = (Math.random() - 0.5) * 0.7;
    heartPts.push(new THREE.Vector3(ax, ay, az));
    heartColors.push(cCoral.r, cCoral.g, cCoral.b);
  }

  const pPos = new Float32Array(heartPts.length * 3);
  heartPts.forEach(function (v, idx) {
    pPos[idx * 3] = v.x;
    pPos[idx * 3 + 1] = v.y;
    pPos[idx * 3 + 2] = v.z;
  });

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(heartColors), 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.085,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  root.add(new THREE.Points(pGeo, pMat));

  // 2. Plexus Line Network connecting nearby heart particles
  const linePositions = [];
  const stride = 3; // subset for crisp 60fps plexus density
  for (let i = 0; i < heartPts.length; i += stride) {
    let links = 0;
    for (let j = i + stride; j < heartPts.length && links < 4; j += stride) {
      const d = heartPts[i].distanceTo(heartPts[j]);
      if (d < 0.72) {
        linePositions.push(
          heartPts[i].x, heartPts[i].y, heartPts[i].z,
          heartPts[j].x, heartPts[j].y, heartPts[j].z
        );
        links++;
      }
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending
  });
  root.add(new THREE.LineSegments(lineGeo, lineMat));

  // 3. FLUX-style flowing horizontal wave filaments trailing left from the heart
  const waveGroup = new THREE.Group();
  const waveCount = 16;
  const waves = [];
  for (let w = 0; w < waveCount; w++) {
    const pts = [];
    const yBase = -2.8 + (w / (waveCount - 1)) * 5.6;
    for (let s = 0; s <= 48; s++) {
      const x = -7.6 + (s / 48) * 7.8;
      pts.push(new THREE.Vector3(x, yBase, -0.6 + Math.sin(w * 0.5) * 0.9));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineBasicMaterial({
      color: w % 3 === 0 ? 0x19c3b1 : 0x38bdf8,
      transparent: true,
      opacity: 0.22
    });
    const line = new THREE.Line(g, m);
    waveGroup.add(line);
    waves.push({ line, yBase, phase: w * 0.45 });
  }
  scene.add(waveGroup);

  let targetRotY = 0, targetRotX = 0;
  wrap.addEventListener("mousemove", function (e) {
    const r = wrap.getBoundingClientRect();
    targetRotY = ((e.clientX - r.left) / r.width - 0.5) * 0.55;
    targetRotX = ((e.clientY - r.top) / r.height - 0.5) * 0.25;
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (document.body.classList.contains("reduce-motion")) {
      renderer.render(scene, camera);
      return;
    }
    const t = clock.getElapsedTime();

    // Realistic lub-dub cardiac heartbeat pulse (~1.15s cycle)
    const cycle = (t % 1.15) / 1.15;
    let pulse = 1.0;
    if (cycle < 0.14) pulse = 1 + Math.sin((cycle / 0.14) * Math.PI) * 0.055;
    else if (cycle > 0.22 && cycle < 0.34) pulse = 1 + Math.sin(((cycle - 0.22) / 0.12) * Math.PI) * 0.032;

    root.scale.setScalar(pulse);
    root.rotation.y += (t * 0.22 + targetRotY - root.rotation.y) * 0.04;
    root.rotation.x += (targetRotX - root.rotation.x) * 0.04;

    waves.forEach(function (w) {
      const pos = w.line.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = w.yBase + Math.sin(x * 0.85 + t * 1.6 + w.phase) * 0.22;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    });

    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener("resize", function () {
    const d = size();
    camera.aspect = d.w / d.h;
    camera.updateProjectionMatrix();
  });
})();
