(function () {
  "use strict";

  function initAmbientCanvas() {
    if (document.getElementById("mc-bg-ambient") || document.getElementById("medcore-3d-canvas")) return;
    const canvas = document.createElement("canvas");
    canvas.id = "mc-bg-ambient";
    document.body.insertBefore(canvas, document.body.firstChild);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0;
    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const nodes = Array.from({ length: 34 }, function () {
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1.5 + Math.random() * 2.2
      };
    });

    function frame() {
      requestAnimationFrame(frame);
      if (document.body.classList.contains("reduce-motion")) {
        ctx.clearRect(0, 0, w, h);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(6, 214, 160, 0.38)";
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = "rgba(56, 189, 248," + ((1 - dist / 140) * 0.14).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
    }
    frame();
  }

  function animateCounters() {
    if (document.body.classList.contains("reduce-motion") || !window.gsap) return;
    document.querySelectorAll(".mc-kpi-val").forEach(function (el) {
      const raw = (el.textContent || "").trim();
      const isINR = raw.startsWith("₹");
      const target = Number(raw.replace(/[^\d.]/g, ""));
      if (!target || isNaN(target)) return;
      const obj = { val: 0 };
      window.gsap.to(obj, {
        val: target, duration: 0.65, ease: "power2.out",
        onUpdate: function () {
          const n = Math.round(obj.val).toLocaleString("en-IN");
          el.textContent = isINR ? "₹" + n : n;
        }
      });
    });
  }

  function runEntrance() {
    if (document.body.classList.contains("reduce-motion") || !window.gsap) return;
    const targets = document.querySelectorAll(".mc-hero-banner, .mc-main .mc-glass");
    if (targets.length) {
      window.gsap.from(targets, {
        y: 14, opacity: 0, duration: 0.34, stagger: 0.045, ease: "power2.out", clearProps: "transform,opacity"
      });
    }
    setTimeout(animateCounters, 90);
  }

  function bind3DTilt() {
    document.querySelectorAll(".mc-kpi-card, .mc-glass-accent").forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        if (document.body.classList.contains("reduce-motion")) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(750px) rotateX(" + (-y * 4) + "deg) rotateY(" + (x * 4) + "deg)";
      });
      card.addEventListener("mouseleave", function () { card.style.transform = ""; });
    });
  }

  initAmbientCanvas();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { runEntrance(); bind3DTilt(); });
  } else {
    runEntrance();
    bind3DTilt();
  }
})();
