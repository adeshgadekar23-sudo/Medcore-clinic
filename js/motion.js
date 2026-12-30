(function () {
  // 1. Force Light Mode permanently across all pages
  document.documentElement.setAttribute('data-theme', 'light');
  try { localStorage.setItem('mc_theme', 'light'); } catch (e) {}

  // Remove any dark-mode toggle button if present
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#mc-theme-toggle, [data-theme-toggle], button[title*="theme" i], button[aria-label*="theme" i]').forEach(el => el.remove());

    // 2. Ambient Light-Mode Flowing Silk Waves & Soft Bokeh Orbs
    let amb = document.getElementById('mc-home-ambient') || document.getElementById('mc-light-ambient');
    if (!amb) {
      amb = document.createElement('canvas');
      amb.id = 'mc-light-ambient';
      document.body.prepend(amb);
    }
    const ctx = amb.getContext('2d');
    if (ctx) {
      const resizeAmb = () => { amb.width = window.innerWidth; amb.height = window.innerHeight; };
      resizeAmb();
      window.addEventListener('resize', resizeAmb);

      const orbs = [
        { x: 0.16, y: 0.24, r: 190, c: 'rgba(253, 186, 116, 0.18)', vx: 0.00018, vy: 0.00012 },
        { x: 0.82, y: 0.20, r: 220, c: 'rgba(56, 189, 248, 0.15)', vx: -0.00015, vy: 0.00014 },
        { x: 0.72, y: 0.78, r: 210, c: 'rgba(134, 239, 172, 0.17)', vx: -0.00012, vy: -0.00016 },
        { x: 0.28, y: 0.82, r: 170, c: 'rgba(127, 29, 58, 0.07)', vx: 0.00014, vy: -0.00011 }
      ];

      let tick = 0;
      function drawAmbient() {
        tick += 0.012;
        ctx.clearRect(0, 0, amb.width, amb.height);
        for (const o of orbs) {
          o.x += o.vx; o.y += o.vy;
          if (o.x < 0.05 || o.x > 0.95) o.vx *= -1;
          if (o.y < 0.05 || o.y > 0.95) o.vy *= -1;
          const gx = o.x * amb.width, gy = o.y * amb.height;
          const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, o.r);
          grad.addColorStop(0, o.c);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(gx, gy, o.r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle flowing clinical silk wave
        ctx.beginPath();
        for (let x = 0; x <= amb.width; x += 24) {
          const y = amb.height * 0.72 + Math.sin(x * 0.004 + tick) * 26 + Math.cos(x * 0.002 - tick * 0.7) * 16;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.09)';
        ctx.lineWidth = 2;
        ctx.stroke();
        requestAnimationFrame(drawAmbient);
      }
      drawAmbient();
    }

    // 3. Dashboard Hero Live 3D Rotating DNA Double Helix Object (replaces static SVG)
    const hero = document.querySelector('.mc-hero-banner, .page-hero');
    if (hero && !hero.querySelector('.mc-dna-stage')) {
      const oldArt = hero.querySelector('img, svg.mc-hero-art, .mc-hero-art');
      const stage = document.createElement('div');
      stage.className = 'mc-dna-stage';
      stage.title = 'Live 3D Molecular Helix';
      const c = document.createElement('canvas');
      c.width = 340;
      c.height = 224;
      stage.appendChild(c);
      if (oldArt && oldArt.parentElement) {
        oldArt.replaceWith(stage);
      } else {
        hero.appendChild(stage);
      }

      const dctx = c.getContext('2d');
      let phase = 0;
      function drawDNA() {
        phase += 0.032;
        dctx.clearRect(0, 0, c.width, c.height);
        const pairs = 13;
        const cx = c.width / 2;
        const cy = c.height / 2;
        const nodes = [];

        for (let i = 0; i < pairs; i++) {
          const x = 36 + (i / (pairs - 1)) * (c.width - 72);
          const a = phase + i * 0.52;
          const y1 = cy + Math.sin(a) * 44;
          const z1 = Math.cos(a);
          const y2 = cy + Math.sin(a + Math.PI) * 44;
          const z2 = Math.cos(a + Math.PI);

          // Connecting rung
          dctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 33, 61, 0.22)' : 'rgba(127, 29, 58, 0.22)';
          dctx.lineWidth = 2.2;
          dctx.beginPath();
          dctx.moveTo(x, y1);
          dctx.lineTo(x, y2);
          dctx.stroke();

          nodes.push({ x, y: y1, z: z1, color: i % 3 === 0 ? '#7F1D3A' : '#0284C7' });
          nodes.push({ x, y: y2, z: z2, color: i % 3 === 0 ? '#EA580C' : '#15803D' });
        }

        // Depth-sort spheres for true 3D feel
        nodes.sort((a, b) => a.z - b.z);
        for (const n of nodes) {
          const r = 5.5 + (n.z + 1) * 3.2;
          dctx.beginPath();
          dctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          dctx.fillStyle = n.color;
          dctx.globalAlpha = 0.55 + (n.z + 1) * 0.22;
          dctx.fill();
          // Gloss highlight
          dctx.beginPath();
          dctx.arc(n.x - r * 0.28, n.y - r * 0.28, r * 0.3, 0, Math.PI * 2);
          dctx.fillStyle = '#FFFFFF';
          dctx.globalAlpha = 0.7;
          dctx.fill();
        }
        dctx.globalAlpha = 1;
        requestAnimationFrame(drawDNA);
      }
      drawDNA();
    }

    // 4. Smooth Entrance Animations via GSAP (if loaded)
    if (typeof gsap !== 'undefined') {
      gsap.from('.mc-kpi, .kpi-card, .mc-mod-card', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });
    }
  });
})();

// Auto-inject section-specific animated background photo on every dashboard & login page
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname.toLowerCase();
    if (path.endsWith('/') || path.endsWith('/index.html')) return;

    const map = {
      'queue': 'atrium.png',
      'login': 'atrium.png',
      'patients': 'lounge.png',
      'appointments': 'lounge.png',
      'doctors': 'consult.png',
      'consultation': 'consult.png',
      'pharmacy': 'pharmacy.png',
      'billing': 'admin.png',
      'reports': 'admin.png',
      'settings': 'admin.png'
    };

    let file = 'atrium.png';
    for (const key in map) {
      if (path.includes(key)) { file = map[key]; break; }
    }

    const prefix = path.includes('/pages/') ? '../assets/images/bg/' : 'assets/images/bg/';
    if (!document.getElementById('mc-page-bg-wrap')) {
      const wrap = document.createElement('div');
      wrap.id = 'mc-page-bg-wrap';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.innerHTML = '<img id="mc-page-bg-img" src="' + prefix + file + '" alt="" /><div id="mc-page-bg-veil"></div>';
      document.body.prepend(wrap);
    }
  });
})();
