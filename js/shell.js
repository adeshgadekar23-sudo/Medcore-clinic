/* MedCore Clinic — Fixed Top Bar, Role-Based Sidebar & Quick Controls */
(function () {
  "use strict";

  function applySavedPreferences() {
    document.documentElement.setAttribute("data-theme", localStorage.getItem("mc_theme") || "dark");
    document.body.classList.toggle("reduce-motion", localStorage.getItem("mc_reduce_motion") === "1");
  }

  function initials(name) {
    return (name || "MC").split(/\s+/).slice(0, 2).map(function (p) { return p[0] ? p[0].toUpperCase() : ""; }).join("");
  }

  function showToast(msg) {
    const t = document.createElement("div");
    t.className = "mc-toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function initShell(options) {
    applySavedPreferences();
    const opts = options || {};
    const staff = window.MedCoreAuth.requireAuth(opts.allowedRoles);
    if (!staff) return null;

    const BASE = window.MedCoreAuth.BASE;
    const menu = window.MedCoreAuth.ROLE_MENUS[staff.role] || [];
    const activeKey = opts.pageKey || document.body.dataset.page || "queue";
    const pageTitle = opts.title || document.body.dataset.title || "MedCore Clinic";
    const pageSub = opts.subtitle || "Clinical Operations Console";

    let navHtml = "";
    let lastGroup = "";
    menu.forEach(function (item) {
      if (item.group !== lastGroup) {
        navHtml += '<div class="mc-nav-group-label">' + item.group + "</div>";
        lastGroup = item.group;
      }
      navHtml += '<a class="mc-nav-link' + (item.key === activeKey ? " active" : "") + '" href="' + BASE + item.href + '"><i data-lucide="' + item.icon + '" style="width:18px;height:18px;"></i><span>' + item.label + "</span></a>";
    });

    const sidebarEl = document.getElementById("mc-sidebar");
    if (sidebarEl) {
      sidebarEl.innerHTML =
        '<a class="mc-brand" href="' + BASE + 'index.html"><div class="mc-brand-cube">M+</div><div class="mc-brand-text"><strong>MEDCORE</strong><span>Clinic OS</span></div></a>' +
        '<nav class="mc-nav" aria-label="Main navigation">' + navHtml + "</nav>" +
        '<div class="mc-sidebar-footer"><div class="mc-avatar">' + initials(staff.full_name) + '</div><div class="mc-staff-meta"><div class="mc-staff-name">' + staff.full_name + '</div><span class="mc-badge mc-badge-teal" style="margin-top:4px;">' + staff.role + '</span></div><button class="mc-btn mc-btn-icon mc-btn-coral" id="mc-logout-btn" title="Sign Out"><i data-lucide="log-out" style="width:16px;height:16px;"></i></button></div>';
    }

    const topbarEl = document.getElementById("mc-topbar");
    if (topbarEl) {
      const rmActive = document.body.classList.contains("reduce-motion");
      topbarEl.innerHTML =
        '<div class="mc-topbar-left"><div><h1 class="mc-page-title">' + pageTitle + '</h1><div class="mc-page-sub">' + pageSub + "</div></div></div>" +
        '<div class="mc-topbar-right">' +
          '<button class="mc-btn" id="mc-quick-jump-btn"><i data-lucide="search" style="width:15px;height:15px;"></i><span>Quick Jump</span><kbd style="opacity:.65;font-size:.75rem;">Ctrl+K</kbd></button>' +
          '<button class="mc-btn" id="mc-motion-toggle"><i data-lucide="sparkles" style="width:15px;height:15px;"></i><span>' + (rmActive ? "Motion: Off" : "Motion: On") + "</span></button>" +
          '<button class="mc-btn mc-btn-icon" id="mc-theme-toggle" title="Toggle Dark/Light Theme"><i data-lucide="sun-moon" style="width:16px;height:16px;"></i></button>' +
        "</div>";
    }

    let modal = document.getElementById("mc-jump-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "mc-jump-modal";
      modal.className = "mc-modal-backdrop";
      modal.innerHTML = '<div class="mc-modal-card"><input class="mc-input" id="mc-jump-input" placeholder="Jump to page..." autocomplete="off"><div class="mc-jump-list" id="mc-jump-list"></div></div>';
      document.body.appendChild(modal);
    }

    function renderJumpList(filter) {
      const q = (filter || "").toLowerCase();
      document.getElementById("mc-jump-list").innerHTML = menu
        .filter(function (m) { return m.label.toLowerCase().includes(q) || m.group.toLowerCase().includes(q); })
        .map(function (m) { return '<a class="mc-jump-item" href="' + BASE + m.href + '"><span>' + m.label + '</span><span class="mc-badge mc-badge-teal">' + m.group + "</span></a>"; })
        .join("") || '<div style="padding:12px;color:var(--text-muted);">No matching pages.</div>';
    }

    function openJump() {
      modal.classList.add("open");
      const inp = document.getElementById("mc-jump-input");
      inp.value = "";
      renderJumpList("");
      setTimeout(function () { inp.focus(); }, 20);
    }

    document.getElementById("mc-quick-jump-btn")?.addEventListener("click", openJump);
    document.getElementById("mc-jump-input")?.addEventListener("input", function (e) { renderJumpList(e.target.value); });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
    window.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openJump(); }
      else if (e.key === "Escape") { modal.classList.remove("open"); }
    });
    document.getElementById("mc-motion-toggle")?.addEventListener("click", function () {
      const next = !document.body.classList.contains("reduce-motion");
      document.body.classList.toggle("reduce-motion", next);
      localStorage.setItem("mc_reduce_motion", next ? "1" : "0");
      this.querySelector("span").textContent = next ? "Motion: Off" : "Motion: On";
    });
    document.getElementById("mc-theme-toggle")?.addEventListener("click", function () {
      const next = (document.documentElement.getAttribute("data-theme") || "dark") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("mc_theme", next);
    });
    document.getElementById("mc-logout-btn")?.addEventListener("click", function () { window.MedCoreAuth.signOut(); });
    if (window.lucide && typeof window.lucide.createIcons === "function") window.lucide.createIcons();
    return staff;
  }

  window.MedCoreShell = { initShell, applySavedPreferences, showToast };
})();

/* === MEDCORE_PHASE6_MOTION: Auto-load Page Background, GSAP 3.12.5 & Motion === */
(function attachPhase6Visuals() {
  const BASE = window.location.pathname.includes("/pages/") ? "../" : "./";
  const pageKey = (document.body && document.body.dataset && document.body.dataset.page) || "";
  if (!pageKey) return;

  if (!document.querySelector('link[href*="scene3d.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = BASE + "css/scene3d.css";
    document.head.appendChild(link);
  }

  if (!document.querySelector(".mc-page-bg")) {
    const bg = document.createElement("div");
    bg.className = "mc-page-bg";
    bg.style.backgroundImage = 'url("' + BASE + "assets/images/bg/" + pageKey + '.svg")';
    document.body.insertBefore(bg, document.body.firstChild);
  }

  const gsapScript = document.createElement("script");
  gsapScript.src = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js";
  gsapScript.onload = function () {
    const m = document.createElement("script");
    m.src = BASE + "js/motion.js";
    document.body.appendChild(m);
  };
  document.body.appendChild(gsapScript);
})();
