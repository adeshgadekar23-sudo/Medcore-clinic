/**
 * MedCore — Shared App Shell, Ctrl+K Search, New Walk-in & Printable Slips
 * Includes full backwards compatibility for Stage 2–5 modules.
 */
(function (global) {
  "use strict";

  const { KEYS, get, set, getAll, findById, generateId, nextToken, hasSlotConflict, getDateISO, nowTimeLabel, formatDate, formatCurrency, logActivity } = global.StorageService;

  const NAV_GROUPS = [
    {
      label: "Main Menu",
      items: [
        { id: "dashboard", label: "Today's Queue", icon: "layout-grid", href: "index.html" },
        { id: "patients", label: "Patients", icon: "users", href: "pages/patients.html" },
        { id: "doctors", label: "Doctors", icon: "stethoscope", href: "pages/doctors.html" },
        { id: "appointments", label: "Appointments", icon: "calendar-days", href: "pages/appointments.html" }
      ]
    },
    {
      label: "Clinical",
      items: [
        { id: "laboratory", label: "Laboratory", icon: "flask-conical", href: "pages/laboratory.html" },
        { id: "prescriptions", label: "Prescriptions", icon: "pill", href: "pages/prescriptions.html" },
        { id: "billing", label: "Billing", icon: "receipt", href: "pages/billing.html" }
      ]
    },
    {
      label: "System",
      items: [
        { id: "reports", label: "Reports", icon: "chart-column", href: "pages/reports.html" },
        { id: "settings", label: "Settings", icon: "settings", href: "pages/settings.html" }
      ]
    }
  ];

  function escapeHtml(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "AG").trim().split(/\s+/);
    return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : (parts[0] || "AG").slice(0, 2).toUpperCase();
  }

  function debounce(fn, wait = 150) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function refreshIcons(root = document) {
    if (global.lucide && typeof global.lucide.createIcons === "function") global.lucide.createIcons({ root });
  }

  function getStatusBadgeClass(status) {
    const s = String(status || "").toLowerCase();
    if (["completed", "paid", "available", "collected"].includes(s)) return "badge-success";
    if (["scheduled", "processing", "in consultation"].includes(s)) return "badge-info";
    if (["pending", "partially paid", "on leave", "waiting"].includes(s)) return "badge-warning";
    if (["cancelled", "unpaid"].includes(s)) return "badge-danger";
    return "badge-neutral";
  }

  function renderEmptyState({ icon = "inbox", title = "No records found", text = "" }) {
    return `
      <div style="text-align:center;padding:28px 16px;">
        <i data-lucide="${escapeHtml(icon)}" style="width:28px;height:28px;color:var(--text-muted);margin-bottom:8px;"></i>
        <div style="font-weight:600;color:var(--text-primary);margin-bottom:4px;">${escapeHtml(title)}</div>
        ${text ? `<div style="font-size:12px;color:var(--text-muted);">${escapeHtml(text)}</div>` : ""}
      </div>
    `;
  }

  function getBadgeCount(id) {
    if (id === "dashboard") return getAll(KEYS.appointments).filter((a) => a.date === getDateISO(0) && a.queueStage && a.queueStage !== "completed").length;
    if (id === "patients") return getAll(KEYS.patients).length;
    if (id === "doctors") return getAll(KEYS.doctors).length;
    if (id === "appointments") return getAll(KEYS.appointments).filter((a) => a.status !== "Cancelled").length;
    if (id === "laboratory") return getAll(KEYS.labOrders).filter((o) => o.status !== "Completed").length;
    return null;
  }

  function syncSidebarBadges() {
    document.querySelectorAll("[data-badge-for]").forEach((el) => {
      const c = getBadgeCount(el.dataset.badgeFor);
      if (c !== null) el.textContent = c;
    });
  }

  function toast(message, opts = {}) {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      document.body.appendChild(container);
    }
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span>${escapeHtml(message)}</span>${opts && opts.onUndo ? `<button type="button" class="toast-undo">Undo</button>` : ""}`;
    if (opts && opts.onUndo) {
      el.querySelector(".toast-undo").addEventListener("click", () => {
        opts.onUndo();
        el.remove();
      });
    }
    container.appendChild(el);
    setTimeout(() => el.remove(), opts && opts.onUndo ? 6000 : 3200);
  }

  let activeModal = null;
  function closeModal() { if (activeModal) { activeModal.remove(); activeModal = null; } }

  function openModal({ title, bodyHtml, footerHtml = "", maxWidth = "560px" }) {
    closeModal();
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal-card" style="max-width:${maxWidth};">
        <div class="modal-head">
          <h3 style="font-size:14px;font-weight:700;">${escapeHtml(title)}</h3>
          <button type="button" class="btn-icon" data-close-modal aria-label="Close"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-foot">${footerHtml}</div>` : ""}
      </div>
    `;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
    overlay.querySelector("[data-close-modal]").addEventListener("click", closeModal);
    document.body.appendChild(overlay);
    activeModal = overlay;
    refreshIcons(overlay);
    return overlay;
  }

  function confirmDialog({ title = "Confirm Action", message = "Are you sure?", confirmText = "Confirm", variant = "danger", onConfirm }) {
    const btnStyle = variant === "danger" ? "background:#dc2626;color:#fff;" : "";
    const overlay = openModal({
      title,
      maxWidth: "420px",
      bodyHtml: `<p style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="confirm-cancel-btn">Cancel</button>
        <button type="button" class="btn btn-primary" id="confirm-ok-btn" style="${btnStyle}">${escapeHtml(confirmText)}</button>
      `
    });
    overlay.querySelector("#confirm-cancel-btn").addEventListener("click", closeModal);
    overlay.querySelector("#confirm-ok-btn").addEventListener("click", () => {
      closeModal();
      if (typeof onConfirm === "function") onConfirm();
    });
  }

  /* ---------- Printable Token Slip & Prescription ---------- */
  function printTokenSlip(apptId) {
    const a = findById(KEYS.appointments, apptId);
    if (!a) return;
    const p = findById(KEYS.patients, a.patientId);
    const d = findById(KEYS.doctors, a.doctorId);
    const s = get(KEYS.settings, {});
    const win = window.open("", "_blank", "width=420,height=520");
    win.document.write(`<!DOCTYPE html><html><head><title>Token ${escapeHtml(a.token || a.id)}</title>
      <style>body{font-family:Inter,sans-serif;padding:24px;color:#0f172a;text-align:center;} .box{border:2px dashed #0d9488;padding:18px;border-radius:10px;} h1{font-size:42px;margin:8px 0;color:#0d9488;} .row{display:flex;justify-content:space-between;font-size:13px;padding:4px 0;border-bottom:1px solid #e2e8f0;}</style>
      </head><body><div class="box"><div style="font-weight:700;font-size:15px;">${escapeHtml(s.clinicName || "MedCore Clinic")}</div>
      <div style="font-size:11px;color:#475569;">${escapeHtml(s.address || "")}</div>
      <h1>${escapeHtml(a.token || a.id)}</h1>
      <div class="row"><span>Patient</span><strong>${escapeHtml(p?.fullName || a.patientId)}</strong></div>
      <div class="row"><span>Doctor</span><strong>${escapeHtml(d?.fullName || a.doctorId)}</strong></div>
      <div class="row"><span>Date / Time</span><strong>${escapeHtml(formatDate(a.date))} · ${escapeHtml(a.time)}</strong></div>
      <div class="row"><span>Reason</span><strong>${escapeHtml(a.reason || a.type)}</strong></div>
      <div style="margin-top:12px;font-size:11px;color:#475569;">Please wait in the reception lounge. Thank you.</div>
      </div></body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }

  function printPrescription(rxId) {
    const rx = findById(KEYS.prescriptions, rxId);
    if (!rx) return;
    const p = findById(KEYS.patients, rx.patientId);
    const d = findById(KEYS.doctors, rx.doctorId);
    const s = get(KEYS.settings, {});
    const win = window.open("", "_blank", "width=760,height=640");
    win.document.write(`<!DOCTYPE html><html><head><title>Prescription ${escapeHtml(rx.id)}</title>
      <style>body{font-family:Inter,sans-serif;padding:32px;color:#0f172a;} .head{border-bottom:2px solid #0d9488;padding-bottom:12px;margin-bottom:16px;display:flex;justify-content:space-between;} .rx-box{border:1px solid #cbd5e1;border-radius:8px;padding:14px;margin-top:16px;}</style>
      </head><body><div class="head"><div><h2 style="margin:0;">${escapeHtml(s.clinicName || "MedCore Clinic")}</h2><div style="font-size:12px;color:#475569;">${escapeHtml(s.address || "")}</div></div>
      <div style="text-align:right;font-size:12px;"><strong>${escapeHtml(d?.fullName || "")}</strong><br>${escapeHtml(d?.qualification || "")}<br>${escapeHtml(formatDate(rx.date))}</div></div>
      <div style="font-size:13px;"><strong>Patient:</strong> ${escapeHtml(p?.fullName || rx.patientId)} (${p?.age || "—"}/${(p?.gender || "—")[0]}) &nbsp; | &nbsp; <strong>Rx ID:</strong> ${escapeHtml(rx.id)}</div>
      <div class="rx-box"><h3 style="margin:0 0 6px;color:#0d9488;">℞ ${escapeHtml(rx.medicine)}</h3>
      <div style="font-size:13px;"><strong>Dosage:</strong> ${escapeHtml(rx.dosage)} &nbsp;|&nbsp; <strong>Frequency:</strong> ${escapeHtml(rx.frequency)} &nbsp;|&nbsp; <strong>Duration:</strong> ${escapeHtml(rx.duration)}</div>
      <p style="font-size:12.5px;color:#334155;margin-top:10px;"><strong>Advice:</strong> ${escapeHtml(rx.instructions || "Follow up if symptoms persist.")}</p></div>
      <div style="margin-top:48px;text-align:right;font-size:12px;">Authorized Signature<br><strong>${escapeHtml(d?.fullName || "")}</strong></div>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }

  /* ---------- New Walk-in Modal (Phone Search + Validation + Slot Block) ---------- */
  function openNewWalkinModal(onCreated) {
    const doctors = getAll(KEYS.doctors);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const today = getDateISO(0);

    const overlay = openModal({
      title: "New Walk-in Registration",
      bodyHtml: `
        <div id="walkin-err" class="form-error hidden"></div>
        <div style="margin-bottom:10px;">
          <label class="form-label" for="w-phone-search">Search Existing Patient by Phone</label>
          <div style="display:flex;gap:6px;">
            <input id="w-phone-search" class="form-control" placeholder="Enter 10-digit phone number..." maxlength="10" />
            <button type="button" class="btn btn-secondary" id="w-lookup-btn">Lookup</button>
          </div>
          <div id="w-lookup-status" style="font-size:11px;color:var(--text-muted);margin-top:4px;"></div>
        </div>
        <div class="form-grid">
          <div>
            <label class="form-label" for="w-name">Patient Name *</label>
            <input id="w-name" class="form-control" placeholder="e.g. Rohan Sharma" />
          </div>
          <div>
            <label class="form-label" for="w-phone">Mobile Number *</label>
            <input id="w-phone" class="form-control" placeholder="10-digit mobile" maxlength="10" />
          </div>
          <div>
            <label class="form-label" for="w-age">Age *</label>
            <input id="w-age" type="number" min="0" max="120" class="form-control" placeholder="e.g. 32" />
          </div>
          <div>
            <label class="form-label" for="w-gender">Gender *</label>
            <select id="w-gender" class="form-select">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label class="form-label" for="w-doctor">Assign Doctor *</label>
            <select id="w-doctor" class="form-select">
              ${doctors.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.fullName)} (${escapeHtml(formatCurrency(d.fee))})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" for="w-time">Slot Time *</label>
            <input id="w-time" type="time" class="form-control" value="${nowTime}" />
          </div>
        </div>
        <div style="margin-top:10px;">
          <label class="form-label" for="w-reason">Chief Complaint / Reason *</label>
          <input id="w-reason" class="form-control" placeholder="e.g. Fever, throat pain, follow-up..." />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="w-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="w-submit">Register &amp; Print Token</button>
      `
    });

    let matchedPatientId = null;
    const errBox = overlay.querySelector("#walkin-err");
    const statusEl = overlay.querySelector("#w-lookup-status");
    const showErr = (msg) => { errBox.textContent = msg; errBox.classList.remove("hidden"); };

    overlay.querySelector("#w-lookup-btn").addEventListener("click", () => {
      const q = overlay.querySelector("#w-phone-search").value.trim();
      if (q.length < 4) { statusEl.textContent = "Enter at least 4 digits to search."; return; }
      const match = getAll(KEYS.patients).find((p) => String(p.phone || "").includes(q));
      if (match) {
        matchedPatientId = match.id;
        overlay.querySelector("#w-name").value = match.fullName;
        overlay.querySelector("#w-phone").value = match.phone;
        overlay.querySelector("#w-age").value = match.age || 30;
        overlay.querySelector("#w-gender").value = match.gender || "Male";
        statusEl.textContent = `Found existing patient: ${match.fullName} (${match.id})`;
        statusEl.style.color = "#0f766e";
      } else {
        matchedPatientId = null;
        overlay.querySelector("#w-phone").value = q;
        statusEl.textContent = "No existing record found — fill details to register new patient.";
        statusEl.style.color = "#92400e";
      }
    });

    overlay.querySelector("#w-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#w-submit").addEventListener("click", () => {
      errBox.classList.add("hidden");
      const name = overlay.querySelector("#w-name").value.trim();
      const phone = overlay.querySelector("#w-phone").value.trim();
      const age = Number(overlay.querySelector("#w-age").value);
      const gender = overlay.querySelector("#w-gender").value;
      const doctorId = overlay.querySelector("#w-doctor").value;
      const time = overlay.querySelector("#w-time").value;
      const reason = overlay.querySelector("#w-reason").value.trim();

      if (!name || !/^\d{10}$/.test(phone)) return showErr("Enter a valid patient name and 10-digit mobile number.");
      if (Number.isNaN(age) || age < 0 || age > 120) return showErr("Enter a valid age between 0 and 120.");
      if (!reason || !time) return showErr("Reason for visit and slot time are required.");
      if (hasSlotConflict(doctorId, today, time)) {
        const doc = findById(KEYS.doctors, doctorId);
        return showErr(`${doc?.fullName || "Selected doctor"} is already booked at ${time} today. Please pick another time slot.`);
      }

      let patientId = matchedPatientId;
      if (!patientId) {
        patientId = generateId(KEYS.patients, "PAT", 1001);
        const patients = getAll(KEYS.patients);
        patients.unshift({ id: patientId, fullName: name, age, gender, phone, bloodGroup: "Unknown", address: "Pune", history: reason, registeredDate: today });
        set(KEYS.patients, patients);
      }

      const doctor = findById(KEYS.doctors, doctorId);
      const token = nextToken();
      const apptId = generateId(KEYS.appointments, "APT", 2001);
      const appts = getAll(KEYS.appointments);
      appts.unshift({
        id: apptId, token, patientId, doctorId, date: today, time, type: "Walk-in",
        reason, fee: doctor?.fee || 500, status: "Scheduled", queueStage: "waiting", waitMins: 0,
        journey: { registration: nowTimeLabel(), consultation: "", lab: "", prescription: "", payment: "" }
      });
      set(KEYS.appointments, appts);
      logActivity(`Walk-in ${name} (${token}) assigned to ${doctor?.fullName || doctorId}.`, "user-plus");
      syncSidebarBadges();
      closeModal();
      toast(`${name} added to Waiting (${token}).`);
      if (typeof onCreated === "function") onCreated(apptId);
      global.dispatchEvent(new CustomEvent("medcore:queuechange"));
    });
  }

  /* ---------- Render Shared Shell ---------- */
  function renderShell() {
    const activePage = document.body.dataset.page || "dashboard";
    const basePath = document.body.dataset.basePath || ".";
    const PAGE_TITLES = {
  dashboard: "Today's Queue",
  patients: "Patients",
  doctors: "Doctors",
  appointments: "Appointments",
  laboratory: "Laboratory",
  prescriptions: "Prescriptions",
  billing: "Billing",
  reports: "Reports",
  settings: "Settings"
};
const pageTitle = document.body.dataset.pageTitle || PAGE_TITLES[activePage] || "MedCore";
    const settings = get(KEYS.settings, {});
    const isCollapsed = Boolean(get(KEYS.sidebarCollapsed, false));
    if (isCollapsed) document.body.classList.add("sidebar-collapsed");

    const sidebarEl = document.getElementById("app-sidebar");
    if (sidebarEl) {
      sidebarEl.outerHTML = `
        <aside class="sidebar" id="app-sidebar">
          <div class="sidebar-brand">
            <a href="${basePath}/index.html" class="brand-mark"><i data-lucide="activity"></i></a>
            <div class="brand-meta">
              <span class="brand-name">MedCore</span>
              <span class="brand-sub">Clinic &amp; Diagnostics</span>
            </div>
          </div>
          <div class="sidebar-profile">
            <span class="avatar avatar-sm">${escapeHtml(getInitials(settings.adminName))}</span>
            <div class="sidebar-profile-meta">
              <div class="sidebar-profile-name">${escapeHtml(settings.adminName || "Adesh Gadekar")}</div>
              <div class="sidebar-profile-role">${escapeHtml(settings.adminRole || "Clinic Administrator")}</div>
            </div>
          </div>
          <nav class="sidebar-nav">
            ${NAV_GROUPS.map((g) => `
              <div class="nav-label">${escapeHtml(g.label)}</div>
              ${g.items.map((item) => {
                const badge = getBadgeCount(item.id);
                return `<a href="${basePath}/${item.href}" class="nav-link${item.id === activePage ? " active" : ""}">
                  <i data-lucide="${item.icon}"></i>
                  <span class="nav-text">${escapeHtml(item.label)}</span>
                  ${badge !== null ? `<span class="nav-badge" data-badge-for="${item.id}">${badge}</span>` : ""}
                </a>`;
              }).join("")}
            `).join("")}
          </nav>
          <div class="sidebar-footer">
            <button type="button" class="nav-link" id="sidebar-collapse-btn" title="Collapse sidebar">
              <i data-lucide="${isCollapsed ? "panel-left-open" : "panel-left-close"}"></i>
              <span class="nav-text">Collapse</span>
            </button>
            <button type="button" class="nav-link nav-link-danger" id="sidebar-logout-btn" title="Logout">
              <i data-lucide="log-out"></i>
              <span class="nav-text">Logout</span>
            </button>
          </div>
        </aside>
      `;
    }

    const topbarEl = document.getElementById("app-topbar");
    if (topbarEl) {
      topbarEl.outerHTML = `
        <header class="topbar" id="app-topbar">
          <div class="topbar-left">
            <h1 class="topbar-title">${escapeHtml(pageTitle)}</h1>
            <div class="search-box">
              <i data-lucide="search"></i>
              <input type="search" id="global-search" placeholder="Search patient, phone, token..." autocomplete="off" />
              <kbd class="search-kbd">Ctrl+K</kbd>
              <div class="search-results hidden" id="global-search-results"></div>
            </div>
          </div>
          <div class="topbar-right">
            <button type="button" class="btn btn-primary" id="new-walkin-btn"><i data-lucide="plus"></i> New Walk-in</button>
          </div>
        </header>
      `;
    }
  }

  function bindShellEvents() {
    const basePath = document.body.dataset.basePath || ".";

    document.getElementById("sidebar-collapse-btn")?.addEventListener("click", (e) => {
      const next = !document.body.classList.contains("sidebar-collapsed");
      document.body.classList.toggle("sidebar-collapsed", next);
      set(KEYS.sidebarCollapsed, next);
      e.currentTarget.querySelector("i")?.setAttribute("data-lucide", next ? "panel-left-open" : "panel-left-close");
      refreshIcons(e.currentTarget);
    });

    document.getElementById("sidebar-logout-btn")?.addEventListener("click", () => {
      toast("Session locked. Refresh or click any menu item to continue.");
    });

    document.getElementById("new-walkin-btn")?.addEventListener("click", () => openNewWalkinModal());

    const input = document.getElementById("global-search");
    const box = document.getElementById("global-search-results");
    if (input && box) {
      document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          input.focus();
          input.select();
        } else if (e.key === "Escape") {
          box.classList.add("hidden");
          closeModal();
        }
      });

      input.addEventListener("input", () => {
        const q = input.value.trim().toLowerCase();
        if (!q) { box.classList.add("hidden"); return; }
        const matches = [];
        getAll(KEYS.patients).forEach((p) => {
          if (p.fullName.toLowerCase().includes(q) || String(p.phone || "").includes(q) || p.id.toLowerCase().includes(q)) {
            matches.push({ title: p.fullName, sub: `${p.id} · ${p.phone}`, href: `${basePath}/pages/patients.html` });
          }
        });
        getAll(KEYS.appointments).forEach((a) => {
          if (String(a.token || "").toLowerCase().includes(q)) {
            const p = findById(KEYS.patients, a.patientId);
            matches.push({ title: `${a.token} — ${p?.fullName || a.patientId}`, sub: `Queue · ${a.queueStage}`, href: `${basePath}/index.html` });
          }
        });
        box.innerHTML = matches.length
          ? matches.slice(0, 7).map((m) => `<a class="search-result-item" href="${m.href}"><strong>${escapeHtml(m.title)}</strong><span style="color:var(--text-muted);">${escapeHtml(m.sub)}</span></a>`).join("")
          : `<div class="search-result-item"><span>No matches found.</span></div>`;
        box.classList.remove("hidden");
      });

      document.addEventListener("click", (e) => {
        if (!box.contains(e.target) && e.target !== input) box.classList.add("hidden");
      });
    }
  }

  global.UI = {
    escapeHtml, getInitials, debounce, refreshIcons, getStatusBadgeClass,
    renderEmptyState, syncSidebarBadges, toast, openModal, closeModal,
    confirmDialog, openNewWalkinModal, printTokenSlip, printPrescription
  };

  document.addEventListener("DOMContentLoaded", () => {
    renderShell();
    bindShellEvents();
    refreshIcons();
  });
})(window);