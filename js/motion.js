(function () {
  "use strict";

  function animateCounters() {
    if (document.body.classList.contains("reduce-motion")) return;
    document.querySelectorAll(".mc-kpi-val").forEach(function (el) {
      const raw = (el.textContent || "").trim();
      const isINR = raw.startsWith("₹");
      const target = Number(raw.replace(/[^\d.]/g, ""));
      if (!target || isNaN(target)) return;
      const obj = { val: 0 };
      if (window.gsap) {
        window.gsap.to(obj, {
          val: target,
          duration: 0.65,
          ease: "power2.out",
          onUpdate: function () {
            const n = Math.round(obj.val).toLocaleString("en-IN");
            el.textContent = isINR ? "₹" + n : n;
          }
        });
      }
    });
  }

  function runEntrance() {
    if (document.body.classList.contains("reduce-motion") || !window.gsap) return;
    const panels = document.querySelectorAll(".mc-main .mc-glass");
    if (panels.length) {
      window.gsap.from(panels, {
        y: 14,
        opacity: 0,
        duration: 0.32,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform,opacity"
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
        card.style.transform = "perspective(700px) rotateX(" + (-y * 4) + "deg) rotateY(" + (x * 4) + "deg)";
      });
      card.addEventListener("mouseleave", function () {
        card.style.transform = "";
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { runEntrance(); bind3DTilt(); });
  } else {
    runEntrance();
    bind3DTilt();
  }
})();
