(function () {
  const canvas = document.getElementById('mc-heart-canvas') || document.getElementById('heart3d-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const parent = canvas.parentElement || document.body;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.15, 7.6);

  function resize() {
    const w = parent.clientWidth || 600;
    const h = parent.clientHeight || 420;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const group = new THREE.Group();
  scene.add(group);

  // Parametric 3D Heart surface particles in Maroon, Navy, Sky Blue, Peach & Light Green
  const count = 1650;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#7F1D3A'), // Deep Maroon
    new THREE.Color('#9F1239'), // Rich Crimson-Maroon
    new THREE.Color('#14213D'), // Deep Navy
    new THREE.Color('#0284C7'), // Sky Blue
    new THREE.Color('#EA580C'), // Warm Peach-Coral
    new THREE.Color('#15803D')  // Fresh Green
  ];

  const heartPts = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    const u = (Math.random() - 0.5) * 2;
    const x2d = 16 * Math.pow(Math.sin(t), 3);
    const y2d = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const shell = 0.72 + Math.random() * 0.32;
    const x = (x2d / 11.5) * shell;
    const y = (y2d / 11.5) * shell;
    const z = u * Math.sqrt(Math.max(0.05, 1 - Math.abs(x) / 2.2)) * 0.95;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    if (i < 220) heartPts.push(new THREE.Vector3(x, y, z));
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.068, vertexColors: true, transparent: true, opacity: 0.92 });
  group.add(new THREE.Points(pGeo, pMat));

  // Fine Plexus Network Lines
  const linePos = [];
  for (let i = 0; i < heartPts.length; i++) {
    for (let j = i + 1; j < heartPts.length; j++) {
      if (heartPts[i].distanceTo(heartPts[j]) < 0.72) {
        linePos.push(heartPts[i].x, heartPts[i].y, heartPts[i].z, heartPts[j].x, heartPts[j].y, heartPts[j].z);
      }
    }
  }
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  const lMat = new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.24 });
  group.add(new THREE.LineSegments(lGeo, lMat));

  // Flowing Silk Vital Rings around Heart
  const ringGeo = new THREE.TorusGeometry(2.35, 0.012, 12, 120);
  const ring1 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x7f1d3a, transparent: true, opacity: 0.22 }));
  ring1.rotation.x = 1.15;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.01, 12, 120), new THREE.MeshBasicMaterial({ color: 0x15803d, transparent: true, opacity: 0.2 }));
  ring2.rotation.y = 0.85;
  ring2.rotation.x = 0.65;
  group.add(ring2);

  let mx = 0, my = 0;
  window.addEventListener('mousemove', (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 0.7;
    my = (e.clientY / window.innerHeight - 0.5) * 0.45;
  });

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 3.8)), 6) * 0.095;
    group.scale.set(beat, beat, beat);
    group.rotation.y += (mx + t * 0.24 - group.rotation.y) * 0.04;
    group.rotation.x += (my - group.rotation.x) * 0.04;
    ring1.rotation.z = t * 0.25;
    ring2.rotation.z = -t * 0.18;
    renderer.render(scene, camera);
  }
  tick();
})();
