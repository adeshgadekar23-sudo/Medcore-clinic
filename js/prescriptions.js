/**
 * Smart Clinic & Diagnostic Management System — Prescription Management Module
 * Fictional doctor-entered demonstration prescription ledger with printable sheet & CSV export.
 */
(function () {
  "use strict";

  const { KEYS, get, getAll, set, findById, generateId, getDateISO, logActivity, formatDate, exportCSV } = window.StorageService;
  const { escapeHtml, getInitials, debounce, refreshIcons, toast, openModal, closeModal, confirmDialog, renderEmptyState } = window.UI;

  const state = { search: "", doctorId: "All" };

  function populateDoctorFilter() {
    const select = document.getElementById("rx-doctor-filter");
    if (!select) return;
    select.innerHTML = `<option value="All">All Doctors</option>` +
      getAll(KEYS.doctors).map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.fullName)}</option>`).join("");
  }

  function getFiltered() {
    const q = state.search.trim().toLowerCase();
    return getAll(KEYS.prescriptions)
      .map((rx) => ({
        ...rx,
        patientName: findById(KEYS.patients, rx.patientId)?.fullName || "Unknown Patient",
        doctorName: findById(KEYS.doctors, rx.doctorId)?.fullName || "Unknown Doctor"
      }))
      .filter((rx) => {
        const matchesSearch =
          !q ||
          rx.id.toLowerCase().includes(q) ||
          rx.patientName.toLowerCase().includes(q) ||
          rx.doctorName.toLowerCase().includes(q) ||
          String(rx.medicine || "").toLowerCase().includes(q);
        const matchesDoc = state.doctorId === "All" || rx.doctorId === state.doctorId;
        return matchesSearch && matchesDoc;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function renderTable() {
    const tbody = document.getElementById("rx-table-body");
    const badge = document.getElementById("rx-count-badge");
    const info = document.getElementById("rx-footer-info");
    if (!tbody) return;

    const rows = getFiltered();
    if (badge) badge.textContent = `${rows.length} Record${rows.length === 1 ? "" : "s"}`;
    if (info) info.textContent = `Showing ${rows.length} prescription record${rows.length === 1 ? "" : "s"}`;

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="8">${renderEmptyState({
        icon: "pill",
        title: "No prescriptions found",
        text: "Click Create Prescription to add a fictional demo entry."
      })}</td></tr>`;
      refreshIcons(tbody);
      return;
    }

    tbody.innerHTML = rows.map((rx) => `
      <tr>
        <td class="tabular-nums fw-600">${escapeHtml(rx.id)}</td>
        <td>
          <div class="cell-user">
            <span class="avatar avatar-sm">${escapeHtml(getInitials(rx.patientName))}</span>
            <div>
              <div class="cell-title">${escapeHtml(rx.patientName)}</div>
              <div class="cell-sub">${escapeHtml(rx.patientId)}</div>
            </div>
          </div>
        </td>
        <td>${escapeHtml(rx.doctorName)}</td>
        <td class="cell-title">${escapeHtml(rx.medicine)}</td>
        <td>${escapeHtml(rx.dosage)} · ${escapeHtml(rx.frequency)}</td>
        <td>${escapeHtml(rx.duration)}</td>
        <td class="tabular-nums">${escapeHtml(formatDate(rx.date))}</td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-rx-action="print" data-id="${escapeHtml(rx.id)}" title="View / Print Prescription">
              <i data-lucide="printer"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-rx-action="delete" data-id="${escapeHtml(rx.id)}" title="Delete Record" style="color:var(--danger);">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    refreshIcons(tbody);
    tbody.querySelectorAll("[data-rx-action]").forEach((btn) => {
      const id = btn.dataset.id;
      btn.addEventListener("click", () => {
        if (btn.dataset.rxAction === "print") openPrintModal(id);
        if (btn.dataset.rxAction === "delete") deleteRx(id);
      });
    });
  }

  function openCreateModal() {
    const patients = getAll(KEYS.patients);
    const doctors = getAll(KEYS.doctors);
    if (!patients.length || !doctors.length) {
      toast("Add at least one patient and one doctor first.", "warning", "Missing Data");
      return;
    }

    const rxId = generateId(KEYS.prescriptions, "RX", 4001);
    const overlay = openModal({
      title: `Create Prescription — ${rxId}`,
      size: "lg",
      bodyHtml: `
        <div class="detail-grid">
          <div>
            <label class="form-label" for="rx-patient">Select Patient *</label>
            <select id="rx-patient" class="form-select">
              ${patients.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.fullName)} (${escapeHtml(p.id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" for="rx-doctor">Select Fictional Doctor *</label>
            <select id="rx-doctor" class="form-select">
              ${doctors.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.fullName)} — ${escapeHtml(d.specialization)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" for="rx-medicine">Medicine / Placeholder Name *</label>
            <input id="rx-medicine" class="form-control" placeholder="e.g. Demo Tab E (Placeholder)" />
          </div>
          <div>
            <label class="form-label" for="rx-dosage">Dosage *</label>
            <input id="rx-dosage" class="form-control" placeholder="e.g. 1 tab / 10 mg" />
          </div>
          <div>
            <label class="form-label" for="rx-frequency">Frequency *</label>
            <input id="rx-frequency" class="form-control" placeholder="e.g. Once daily" />
          </div>
          <div>
            <label class="form-label" for="rx-duration">Duration *</label>
            <input id="rx-duration" class="form-control" placeholder="e.g. 7 days" />
          </div>
        </div>
        <div style="margin-top:14px;">
          <label class="form-label" for="rx-instructions">Doctor Instructions (Demo Note)</label>
          <textarea id="rx-instructions" rows="2" class="form-control" placeholder="Fictional demo record only — not medical advice."></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rx-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="rx-save"><i data-lucide="save"></i> Save Prescription</button>
      `
    });

    overlay.querySelector("#rx-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#rx-save").addEventListener("click", () => {
      const patientId = overlay.querySelector("#rx-patient").value;
      const doctorId = overlay.querySelector("#rx-doctor").value;
      const medicine = overlay.querySelector("#rx-medicine").value.trim();
      const dosage = overlay.querySelector("#rx-dosage").value.trim();
      const frequency = overlay.querySelector("#rx-frequency").value.trim();
      const duration = overlay.querySelector("#rx-duration").value.trim();
      const instructions = overlay.querySelector("#rx-instructions").value.trim() || "Fictional demo record only — not medical advice.";

      if (!medicine || !dosage || !frequency || !duration) {
        toast("Please fill in all required (*) fields.", "warning", "Validation Error");
        return;
      }

      const list = getAll(KEYS.prescriptions);
      list.unshift({ id: rxId, patientId, doctorId, date: getDateISO(0), medicine, dosage, frequency, duration, instructions });
      set(KEYS.prescriptions, list);
      logActivity(`Created demo prescription ${rxId}.`, "pill", "info");
      toast(`Prescription ${rxId} saved.`, "success", "Prescription Added");
      closeModal();
      renderTable();
    });
  }

  function openPrintModal(id) {
    const rx = findById(KEYS.prescriptions, id);
    if (!rx) return;
    const patient = findById(KEYS.patients, rx.patientId);
    const doctor = findById(KEYS.doctors, rx.doctorId);
    const settings = get(KEYS.settings, {});

    const sheetHtml = `
      <div id="printable-rx" style="padding:18px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-subtle);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--border-color);padding-bottom:12px;margin-bottom:14px;">
          <div>
            <h3 style="font-size:1.1rem;">${escapeHtml(settings.clinicName || "MedCore Clinic & Diagnostics")}</h3>
            <p class="cell-sub">${escapeHtml(doctor?.fullName || "Doctor")} · ${escapeHtml(doctor?.qualification || "")}</p>
          </div>
          <span class="badge badge-warning badge-no-dot">DEMO PRESCRIPTION</span>
        </div>
        <div class="detail-grid" style="margin-bottom:14px;">
          <div class="detail-item"><div class="detail-label">Rx ID</div><div class="detail-value tabular-nums">${escapeHtml(rx.id)}</div></div>
          <div class="detail-item"><div class="detail-label">Date</div><div class="detail-value tabular-nums">${escapeHtml(formatDate(rx.date))}</div></div>
          <div class="detail-item"><div class="detail-label">Patient</div><div class="detail-value">${escapeHtml(patient?.fullName || rx.patientId)} (${escapeHtml(rx.patientId)})</div></div>
          <div class="detail-item"><div class="detail-label">Gender / Blood</div><div class="detail-value">${escapeHtml(patient?.gender || "—")} · ${escapeHtml(patient?.bloodGroup || "—")}</div></div>
        </div>
        <div class="detail-item" style="margin-bottom:14px;">
          <div class="detail-label">Rx Entry</div>
          <div class="detail-value" style="font-size:1rem;">${escapeHtml(rx.medicine)}</div>
          <div class="cell-sub" style="margin-top:4px;">Dosage: ${escapeHtml(rx.dosage)} &nbsp;|&nbsp; Frequency: ${escapeHtml(rx.frequency)} &nbsp;|&nbsp; Duration: ${escapeHtml(rx.duration)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Instructions (Demo Only)</div>
          <div class="detail-value" style="font-weight:500;">${escapeHtml(rx.instructions)}</div>
        </div>
      </div>
    `;

    const overlay = openModal({
      title: `Prescription Sheet — ${rx.id}`,
      size: "lg",
      bodyHtml: sheetHtml,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rx-print-close">Close</button>
        <button type="button" class="btn btn-primary" id="rx-print-btn"><i data-lucide="printer"></i> Print Prescription</button>
      `
    });

    overlay.querySelector("#rx-print-close").addEventListener("click", closeModal);
    overlay.querySelector("#rx-print-btn").addEventListener("click", () => {
      const content = overlay.querySelector("#printable-rx").innerHTML;
      const win = window.open("", "_blank", "width=820,height=650");
      win.document.write(`<!DOCTYPE html><html><head><title>Prescription ${escapeHtml(rx.id)}</title><style>body{font-family:Inter,system-ui,sans-serif;padding:32px;color:#0f172a;} .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0;} .detail-item{padding:10px;border:1px solid #e2e8f0;border-radius:8px;} .detail-label{font-size:11px;text-transform:uppercase;color:#64748b;margin-bottom:4px;} .detail-value{font-size:14px;font-weight:600;} .badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:700;}</style></head><body>${content}</body></html>`);
      win.document.close();
      win.focus();
      win.print();
    });
  }

  function deleteRx(id) {
    confirmDialog({
      title: `Delete prescription ${id}?`,
      message: "This permanently removes the demo prescription record from LocalStorage.",
      confirmText: "Delete",
      variant: "danger",
      onConfirm: () => {
        set(KEYS.prescriptions, getAll(KEYS.prescriptions).filter((r) => r.id !== id));
        toast(`Deleted ${id}.`, "info", "Record Deleted");
        renderTable();
      }
    });
  }

  function bindEvents() {
    document.getElementById("new-rx-btn")?.addEventListener("click", openCreateModal);

    const search = document.getElementById("rx-search-input");
    if (search) {
      const deb = debounce((val) => { state.search = val; renderTable(); }, 150);
      search.addEventListener("input", (e) => deb(e.target.value));
    }

    document.getElementById("rx-doctor-filter")?.addEventListener("change", (e) => {
      state.doctorId = e.target.value;
      renderTable();
    });

    document.getElementById("export-rx-csv")?.addEventListener("click", () => {
      const rows = getFiltered().map((rx) => [
        rx.id, rx.patientName, rx.doctorName, rx.medicine, rx.dosage, rx.frequency, rx.duration, rx.date
      ]);
      exportCSV(
        `medcore-prescriptions-demo-${getDateISO(0)}.csv`,
        ["Rx ID", "Patient", "Doctor", "Entry Name", "Dosage", "Frequency", "Duration", "Date"],
        rows
      );
      toast("Exported prescriptions CSV.", "success", "CSV Exported");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateDoctorFilter();
    renderTable();
    bindEvents();
  });
})();