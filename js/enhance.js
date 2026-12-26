/**
 * MedCore Enhancement Layer (js/enhance.js)
 * Final Consolidated Version — Copy & Paste Ready
 * Loaded AFTER existing scripts on all pages
 */
(function () {
  "use strict";

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const AVATAR_COLORS = [
    "#0d9488", "#0284c7", "#6366f1", "#059669",
    "#d97706", "#7c3aed", "#e11d48"
  ];

  function getAvatarColor(name) {
    let hash = 0;
    const str = String(name || "P");
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }

  function getInitials(name) {
    const parts = String(name || "PT").trim().split(/\s+/);
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }

  /* 1. Animated ₹ Billing Counters */
  function animateCurrency(el, duration = 650) {
    if (!el || el.dataset.mcCounted === "1") return;
    const raw = (el.textContent || "").trim();
    const match = raw.match(/₹\s*([\d,]+)/);
    if (!match) return;

    const target = Number(match[1].replace(/,/g, ""));
    if (!Number.isFinite(target) || target <= 0) return;

    el.dataset.mcCounted = "1";
    if (prefersReduced) return;

    const prefix = raw.slice(0, raw.indexOf("₹"));
    const start = performance.now();

    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${prefix}₹${Math.round(target * eased).toLocaleString("en-IN")}`;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = raw;
    }
    requestAnimationFrame(tick);
  }

  function runCounters() {
    document
      .querySelectorAll(".stat-strip-right strong, .kpi-value")
      .forEach((el) => animateCurrency(el));
  }

  /* 2. Today's Queue 75% / 25% Side Panel (Dashboard only) */
  function renderHomeSummary() {
    if (document.body.dataset.page !== "dashboard") return;
    const wrapper = document.querySelector(".main-wrapper");
    if (!wrapper || !window.StorageService) return;

    const { KEYS, getAll, getDateISO, formatCurrency } = window.StorageService;
    const today = getDateISO(0);

    const todayAppts = getAll(KEYS.appointments).filter(
      (a) => a.date === today && a.status !== "Cancelled"
    );
    const pendingInvoices = getAll(KEYS.invoices).filter(
      (i) => String(i.status || "").toLowerCase() !== "paid"
    );
    const pendingTotal = pendingInvoices.reduce(
      (sum, i) => sum + ((Number(i.total) || 0) - (Number(i.paidAmount) || 0)),
      0
    );

    const workspace = wrapper.querySelector(".queue-workspace");
    let grid = document.getElementById("mc-dashboard-grid");
    if (!grid && workspace) {
      grid = document.createElement("div");
      grid.id = "mc-dashboard-grid";
      grid.className = "mc-dashboard-grid";
      workspace.parentNode.insertBefore(grid, workspace);
      grid.appendChild(workspace);
    }

    let bar = document.getElementById("mc-home-summary");
    if (!bar) {
      bar = document.createElement("aside");
      bar.id = "mc-home-summary";
      bar.className = "mc-home-summary";
      (grid || wrapper).appendChild(bar);
    }

    bar.innerHTML = `
      <div class="mc-summary-card">
        <div class="mc-summary-left">
          <div class="mc-summary-title">Today's Appointments (${todayAppts.length})</div>
          <div class="mc-summary-meta">
            ${todayAppts.length ? `Active queue &amp; scheduled visits for ${today}` : "No appointments booked for today yet."}
          </div>
        </div>
        <a href="./pages/appointments.html" class="mc-summary-link">View all →</a>
      </div>

      <div class="mc-summary-card">
        <div class="mc-summary-left">
          <div class="mc-summary-title">Pending Bills (${pendingInvoices.length})</div>
          <div class="mc-summary-meta">
            ${pendingInvoices.length ? `${formatCurrency(pendingTotal)} awaiting collection` : "All bills are settled for today."}
          </div>
        </div>
        <a href="./pages/billing.html" class="mc-summary-link">Open billing →</a>
      </div>
    `;
  }

  /* 3. Live Topbar Clock (All pages) */
  function initLiveClock() {
    const right = document.querySelector(".topbar-right");
    if (!right || document.getElementById("mc-live-clock")) return;

    const pill = document.createElement("div");
    pill.id = "mc-live-clock";
    pill.className = "mc-live-clock";
    pill.innerHTML = `<span class="mc-clock-dot"></span><span id="mc-clock-text"></span>`;
    right.insertBefore(pill, right.firstChild);

    const textEl = document.getElementById("mc-clock-text");
    function update() {
      const now = new Date();
      const d = now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" });
      const t = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
      textEl.textContent = `${d} · ${t}`;
    }
    update();
    setInterval(update, 1000);
  }

  /* 4. Patient Initials Avatars & Empty States (Dashboard only) */
  function enhanceQueueUI() {
    document.querySelectorAll(".queue-card").forEach((card) => {
      if (card.dataset.mcAvatar === "1") return;
      const nameEl = card.querySelector(".qc-name");
      if (!nameEl) return;

      const name = nameEl.textContent.trim();
      const row = document.createElement("div");
      row.className = "mc-qc-header";

      const avatar = document.createElement("span");
      avatar.className = "mc-avatar";
      avatar.style.background = getAvatarColor(name);
      avatar.textContent = getInitials(name);

      nameEl.parentNode.insertBefore(row, nameEl);
      row.appendChild(avatar);
      row.appendChild(nameEl);
      card.dataset.mcAvatar = "1";
    });

    document.querySelectorAll(".queue-col-body").forEach((body) => {
      if (body.querySelector(".queue-card") || body.querySelector(".mc-empty-col")) return;
      const txt = body.textContent.trim();
      if (txt.toLowerCase().startsWith("no patients")) {
        body.innerHTML = `<div class="mc-empty-col"><strong>All clear</strong><span>${txt}</span></div>`;
      }
    });
  }

  function initAll() {
    runCounters();
    renderHomeSummary();
    initLiveClock();
    enhanceQueueUI();
  }

  document.addEventListener("DOMContentLoaded", () => setTimeout(initAll, 90));
  window.addEventListener("medcore:queuechange", () => {
    document
      .querySelectorAll(".stat-strip-right strong, .kpi-value")
      .forEach((el) => { el.dataset.mcCounted = "0"; });
    setTimeout(initAll, 60);
  });
})();