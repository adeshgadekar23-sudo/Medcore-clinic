/**
 * MedCore — Zero-Scroll Patients Page (Same Design, Side Drawer & Pagination)
 */
(function () {
  "use strict";

  const { KEYS, getAll, set, findById, generateId, getDateISO, formatDate, formatCurrency } = window.StorageService;
  const { escapeHtml, refreshIcons, syncSidebarBadges, toast, openModal, closeModal } = window.UI;

  const PAGE_SIZE = 10;
  const state = { search: "", gender: "All", blood: "All", page: 1 };

  function getFiltered() {
    const q = state.search.trim().toLowerCase();
    return getAll(KEYS.patients).filter((p) => {
      const okQ = !q || p.fullName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || String(p.phone || "").includes(q);
      const okG = state.gender === "All" || p.gender === state.gender;
      const okB = state.blood === "All" || p.bloodGroup === state.blood;
      return okQ && okG && okB;
    });
  }

  function renderStats() {
    const strip = document.getElementById("patients-stats-strip");
    if (!strip) return;
    const all = getAll(KEYS.patients);
    strip.innerHTML = `
      <div class="stat-pill"><span class="stat-dot bill"></span>Total Patients <strong>${all.length}</strong></div>
      <div class="stat-pill">Male <strong>${all.filter((p) => p.gender === "Male").length}</strong></div>
      <div class="stat-pill">Female <strong>${all.filter((p) => p.gender === "Female").length}</strong></div>
      <div class="stat-strip-right">Registered today: <strong style="color:var(--text-primary);">${all.filter((p) => p.registeredDate === getDateISO(0)).length}</strong></div>
    `;
  }

  function renderTable() {
    const tbody = document.getElementById("pat-tbody");
    const info = document.getElementById("pat-page-info");
    const pag = document.getElementById("pat-pagination");
    if (!tbody) return;

    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * PAGE_SIZE;
    const slice = list.slice(start, start + PAGE_SIZE);

    tbody.innerHTML = slice.length
      ? slice.map((p) => `
          <tr data-pat-id="${escapeHtml(p.id)}">
            <td class="tabular-nums" style="font-weight:600;">${escapeHtml(p.id)}</td>
            <td style="font-weight:600;color:var(--text-primary);">${escapeHtml(p.fullName)}</td>
            <td>${p.age || "—"} / ${escapeHtml(p.gender)}</td>
            <td><span class="badge st-billing">${escapeHtml(p.bloodGroup || "—")}</span></td>
            <td class="tabular-nums">${escapeHtml(p.phone)}</td>
            <td>${escapeHtml(p.address || "—")}</td>
            <td class="tabular-nums">${escapeHtml(formatDate(p.registeredDate))}</td>
          </tr>`).join("")
      : `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">No matching patients found.</td></tr>`;

    info.textContent = list.length ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, list.length)} of ${list.length}` : "Showing 0 of 0";

    pag.innerHTML = totalPages > 1
      ? `<button type="button" class="page-btn" data-p="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>Prev</button>` +
        Array.from({ length: totalPages }, (_, i) => `<button type="button" class="page-btn ${i + 1 === state.page ? "active" : ""}" data-p="${i + 1}">${i + 1}</button>`).join("") +
        `<button type="button" class="page-btn" data-p="${state.page + 1}" ${state.page === totalPages ? "disabled" : ""}>Next</button>`
      : "";

    tbody.querySelectorAll("[data-pat-id]").forEach((tr) => {
      tr.addEventListener("click", () => openDrawer(tr.dataset.patId));
    });
    pag.querySelectorAll("[data-p]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = Number(btn.dataset.p);
        if (next >= 1 && next <= totalPages) { state.page = next; renderTable(); }
      });
    });
  }

  function openDrawer(patId) {
    const p = findById(KEYS.patients, patId);
    if (!p) return;
    const appts = getAll(KEYS.appointments).filter((a) => a.patientId === patId);
    const invs = getAll(KEYS.invoices).filter((i) => i.patientId === patId);

    const drawer = document.getElementById("patient-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    drawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <span class="token-pill">${escapeHtml(p.id)}</span>
          <h3 style="font-size:15px;font-weight:700;margin-top:4px;">${escapeHtml(p.fullName)}</h3>
          <div style="font-size:11.5px;color:var(--text-muted);">${p.age || "—"} yrs · ${escapeHtml(p.gender)} · ${escapeHtml(p.phone)}</div>
        </div>
        <button type="button" class="btn-icon" id="close-drawer-btn"><i data-lucide="x"></i></button>
      </div>
      <div class="drawer-body">
        <div class="drawer-section">
          <h4>Demographics</h4>
          <div class="kv-grid">
            <div><div class="kv-label">Blood Group</div><div class="kv-val">${escapeHtml(p.bloodGroup || "—")}</div></div>
            <div><div class="kv-label">Registered</div><div class="kv-val">${escapeHtml(formatDate(p.registeredDate))}</div></div>
            <div style="grid-column:1/-1;"><div class="kv-label">Address</div><div class="kv-val">${escapeHtml(p.address || "—")}</div></div>
            <div style="grid-column:1/-1;"><div class="kv-label">Medical History</div><div class="kv-val" style="font-weight:500;">${escapeHtml(p.history || "None recorded")}</div></div>
          </div>
        </div>
        <div class="drawer-section">
          <h4>Visits (${appts.length})</h4>
          ${appts.length ? appts.map((a) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid var(--border);"><span>${escapeHtml(formatDate(a.date))} · ${escapeHtml(a.reason || a.type)}</span><span class="badge st-${escapeHtml(a.queueStage || "waiting")}">${escapeHtml(a.status)}</span></div>`).join("") : `<div style="font-size:12px;color:var(--text-muted);">No visits yet.</div>`}
        </div>
        <div class="drawer-section">
          <h4>Billing (${invs.length})</h4>
          ${invs.length ? invs.map((i) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;"><span>${escapeHtml(i.id)} · ${escapeHtml(formatCurrency(i.total))}</span><span class="badge st-${i.status === "Paid" ? "paid" : "unpaid"}">${escapeHtml(i.status)}</span></div>`).join("") : `<div style="font-size:12px;color:var(--text-muted);">No invoices yet.</div>`}
        </div>
      </div>
    `;
    drawer.classList.remove("hidden");
    backdrop.classList.remove("hidden");
    refreshIcons(drawer);
    drawer.querySelector("#close-drawer-btn").addEventListener("click", closeDrawer);
  }

  function closeDrawer() {
    document.getElementById("patient-drawer")?.classList.add("hidden");
    document.getElementById("drawer-backdrop")?.classList.add("hidden");
  }

  function openAddModal() {
    const overlay = openModal({
      title: "Add New Patient",
      bodyHtml: `
        <div id="p-err" class="form-error hidden"></div>
        <div class="form-grid">
          <div><label class="form-label">Full Name *</label><input id="p-name" class="form-control" /></div>
          <div><label class="form-label">Phone (10 digits) *</label><input id="p-phone" class="form-control" maxlength="10" /></div>
          <div><label class="form-label">Age *</label><input id="p-age" type="number" min="0" max="120" class="form-control" /></div>
          <div><label class="form-label">Gender *</label><select id="p-gender" class="form-select"><option>Male</option><option>Female</option><option>Other</option></select></div>
          <div><label class="form-label">Blood Group</label><select id="p-blood" class="form-select"><option>O+</option><option>O-</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option></select></div>
          <div><label class="form-label">Address</label><input id="p-addr" class="form-control" placeholder="Area, City" /></div>
        </div>
        <div style="margin-top:10px;"><label class="form-label">Medical History</label><input id="p-hist" class="form-control" placeholder="Allergies / conditions" /></div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" id="p-cancel">Cancel</button><button type="button" class="btn btn-primary" id="p-save">Save Patient</button>`
    });
    overlay.querySelector("#p-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#p-save").addEventListener("click", () => {
      const name = overlay.querySelector("#p-name").value.trim();
      const phone = overlay.querySelector("#p-phone").value.trim();
      const age = Number(overlay.querySelector("#p-age").value);
      const err = overlay.querySelector("#p-err");
      if (!name || !/^\d{10}$/.test(phone) || Number.isNaN(age) || age < 0 || age > 120) {
        err.textContent = "Enter a valid name, 10-digit phone number, and age (0–120).";
        err.classList.remove("hidden");
        return;
      }
      const list = getAll(KEYS.patients);
      list.unshift({
        id: generateId(KEYS.patients, "PAT", 1001),
        fullName: name,
        phone,
        age,
        gender: overlay.querySelector("#p-gender").value,
        bloodGroup: overlay.querySelector("#p-blood").value,
        address: overlay.querySelector("#p-addr").value.trim() || "Pune",
        history: overlay.querySelector("#p-hist").value.trim() || "None recorded",
        registeredDate: getDateISO(0)
      });
      set(KEYS.patients, list);
      closeModal();
      syncSidebarBadges();
      renderStats();
      renderTable();
      toast(`Added ${name} to Patients.`);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderStats();
    renderTable();
    document.getElementById("pat-search")?.addEventListener("input", (e) => { state.search = e.target.value; state.page = 1; renderTable(); });
    document.getElementById("pat-gender")?.addEventListener("change", (e) => { state.gender = e.target.value; state.page = 1; renderTable(); });
    document.getElementById("pat-blood")?.addEventListener("change", (e) => { state.blood = e.target.value; state.page = 1; renderTable(); });
    document.getElementById("add-pat-btn")?.addEventListener("click", openAddModal);
    document.getElementById("drawer-backdrop")?.addEventListener("click", closeDrawer);
    window.addEventListener("medcore:queuechange", () => { renderStats(); renderTable(); });
  });
})();