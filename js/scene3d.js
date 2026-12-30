import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

(function initMedCore3D() {
  const canvas = document.getElementById("medcore-3d-canvas");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    // Plain CSS + SVG fallback stays visible if WebGL is unavailable
    canvas.style.display = "none";
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 0.8, 15.5);

  // Lights
  const ambient = new THREE.AmbientLight(0xeaf6f6, 0.65);
  scene.add(ambient);
  const tealLight = new THREE.PointLight(0x19c3b1, 26, 45);
  tealLight.position.set(-6, 5, 8);
  scene.add(tealLight);
  const coralLight = new THREE.PointLight(0xff6b5e, 10, 35);
  coralLight.position.set(8, -4, 6);
  scene.add(coralLight);

  // 1. Rotating DNA Double Helix (left-center clinical focal piece)
  const dnaGroup = new THREE.Group();
  dnaGroup.position.set(-5.2, 0, -1.5);
  const sphereGeo = new THREE.SphereGeometry(0.16, 16, 16);
  const matTeal = new THREE.MeshStandardMaterial({ color: 0x19c3b1, emissive: 0x0b5f56, roughness: 0.25, metalness: 0.35 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xeaf6f6, emissive: 0x1b3649, roughness: 0.3, metalness: 0.2 });
  const rungMat = new THREE.MeshStandardMaterial({ color: 0x19c3b1, transparent: true, opacity: 0.45 });

  for (let i = 0; i < 28; i++) {
    const t = i * 0.42;
    const y = (i - 14) * 0.42;
    const r = 1.55;
    const x1 = Math.cos(t) * r, z1 = Math.sin(t) * r;
    const x2 = Math.cos(t + Math.PI) * r, z2 = Math.sin(t + Math.PI) * r;

    const a = new THREE.Mesh(sphereGeo, matTeal);
    a.position.set(x1, y, z1);
    const b = new THREE.Mesh(sphereGeo, matWhite);
    b.position.set(x2, y, z2);
    dnaGroup.add(a, b);

    const rungGeo = new THREE.CylinderGeometry(0.03, 0.03, r * 2, 8);
    const rung = new THREE.Mesh(rungGeo, rungMat);
    rung.position.set(0, y, 0);
    rung.rotation.z = Math.PI / 2;
    rung.rotation.y = -t;
    dnaGroup.add(rung);
  }
  dnaGroup.rotation.z = 0.22;
  scene.add(dnaGroup);

  // 2. Floating 3D Medical Cross & Capsules
  const floaters = [];
  const crossGroup = new THREE.Group();
  const barMat = new THREE.MeshStandardMaterial({ color: 0x19c3b1, emissive: 0x094e47, roughness: 0.2, metalness: 0.5 });
  crossGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 0.42), barMat));
  crossGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.42), barMat));
  crossGroup.position.set(4.8, 3.2, -2.5);
  scene.add(crossGroup);
  floaters.push({ mesh: crossGroup, baseY: 3.2, speed: 0.8, amp: 0.35 });

  const capGeo = new THREE.CapsuleGeometry(0.28, 0.72, 8, 16);
  const capMat1 = new THREE.MeshStandardMaterial({ color: 0xeaf6f6, roughness: 0.25, metalness: 0.25 });
  const capMat2 = new THREE.MeshStandardMaterial({ color: 0xff6b5e, emissive: 0x5c1a14, roughness: 0.3, metalness: 0.2 });

  [
    { pos: [6.2, -2.6, -2], mat: capMat2, rot: [0.6, 0.2, 0.8] },
    { pos: [-1.2, 4.1, -4], mat: capMat1, rot: [0.2, 0.8, -0.5] },
    { pos: [1.6, -3.5, -3.5], mat: barMat, rot: [0.9, 0.4, 0.3] }
  ].forEach(function (cfg, idx) {
    const m = new THREE.Mesh(capGeo, cfg.mat);
    m.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    m.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    scene.add(m);
    floaters.push({ mesh: m, baseY: cfg.pos[1], speed: 0.65 + idx * 0.18, amp: 0.28 });
  });

  // 3. Glowing 3D ECG Heartbeat Line
  const ecgPoints = [];
  for (let i = 0; i <= 120; i++) {
    const x = -12 + (i / 120) * 24;
    let y = 0;
    const mod = ((i % 40) / 40);
    if (mod > 0.42 && mod < 0.47) y = 0.55;
    else if (mod >= 0.47 && mod < 0.50) y = -0.65;
    else if (mod >= 0.50 && mod < 0.54) y = 1.65;
    else if (mod >= 0.54 && mod < 0.58) y = -0.95;
    else if (mod >= 0.58 && mod < 0.64) y = 0.4;
    ecgPoints.push(new THREE.Vector3(x, y - 3.6, -1.8));
  }
  const ecgGeo = new THREE.BufferGeometry().setFromPoints(ecgPoints);
  const ecgLine = new THREE.Line(ecgGeo, new THREE.LineBasicMaterial({ color: 0x19c3b1, transparent: true, opacity: 0.55 }));
  scene.add(ecgLine);

  // 4. Subtle Ambient Particles
  const pCount = 160;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 28;
    pPos[i + 1] = (Math.random() - 0.5) * 16;
    pPos[i + 2] = (Math.random() - 0.5) * 12 - 3;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x19c3b1, size: 0.08, transparent: true, opacity: 0.45 }));
  scene.add(particles);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (document.body.classList.contains("reduce-motion")) {
      renderer.render(scene, camera);
      return;
    }
    const t = clock.getElapsedTime();
    dnaGroup.rotation.y = t * 0.35;
    floaters.forEach(function (f) {
      f.mesh.position.y = f.baseY + Math.sin(t * f.speed) * f.amp;
      f.mesh.rotation.y += 0.004;
      f.mesh.rotation.x += 0.002;
    });
    particles.rotation.y = t * 0.025;
    ecgLine.position.x = Math.sin(t * 0.5) * 0.6;
    camera.position.x = Math.sin(t * 0.18) * 0.9;
    camera.position.y = 0.8 + Math.cos(t * 0.14) * 0.35;
    camera.lookAt(0, 0, -2);
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
