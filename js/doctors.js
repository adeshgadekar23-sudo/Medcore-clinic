/**
 * Smart Clinic & Diagnostic Management System — Doctor Management Module
 * Full CRUD, search, specialization/status filtering, pagination, profile view & CSV export.
 */
(function () {
  "use strict";

  const { KEYS, getAll, set, findById, generateId, getDateISO, logActivity, formatCurrency, formatDate, exportCSV } = window.StorageService;
  const { escapeHtml, getInitials, debounce, getStatusBadgeClass, refreshIcons, toast, openModal, closeModal, confirmDialog, renderEmptyState, syncSidebarBadges } = window.UI;

  const PAGE_SIZE = 6;
  const STATUSES = ["Available", "In Consultation", "On Leave"];

  const state = {
    search: "",
    specialization: "All",
    status: "All",
    page: 1
  };

  function populateSpecializationFilter() {
    const select = document.getElementById("doctor-spec-filter");
    if (!select) return;
    const current = state.specialization;
    const specs = [...new Set(getAll(KEYS.doctors).map((d) => d.specialization))].sort();
    select.innerHTML = `<option value="All">All Specializations</option>` +
      specs.map((s) => `<option value="${escapeHtml(s)}" ${s === current ? "selected" : ""}>${escapeHtml(s)}</option>`).join("");
  }

  function getFilteredDoctors() {
    const q = state.search.trim().toLowerCase();
    return getAll(KEYS.doctors).filter((d) => {
      const matchesSearch =
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        String(d.qualification || "").toLowerCase().includes(q);
      const matchesSpec = state.specialization === "All" || d.specialization === state.specialization;
      const matchesStatus = state.status === "All" || d.status === state.status;
      return matchesSearch && matchesSpec && matchesStatus;
    });
  }

  function renderTable() {
    const tbody = document.getElementById("doctors-table-body");
    const badge = document.getElementById("doctor-count-badge");
    const info = document.getElementById("doctors-page-info");
    const pagEl = document.getElementById("doctors-pagination");
    if (!tbody) return;

    const filtered = getFilteredDoctors();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);

    if (badge) badge.textContent = `${filtered.length} Doctor${filtered.length === 1 ? "" : "s"}`;

    if (!pageItems.length) {
      tbody.innerHTML = `<tr><td colspan="7">${renderEmptyState({
        icon: "stethoscope",
        title: "No doctors found",
        text: "Try adjusting your filters or click Add Doctor to add a specialist."
      })}</td></tr>`;
      if (info) info.textContent = "Showing 0 of 0 doctors";
      if (pagEl) pagEl.innerHTML = "";
      refreshIcons(tbody);
      return;
    }

    tbody.innerHTML = pageItems.map((d) => `
      <tr>
        <td class="tabular-nums fw-600">${escapeHtml(d.id)}</td>
        <td>
          <div class="cell-user">
            <span class="avatar avatar-sm avatar-navy">${escapeHtml(getInitials(d.fullName))}</span>
            <div>
              <div class="cell-title">${escapeHtml(d.fullName)}</div>
              <div class="cell-sub">${escapeHtml(d.qualification)}</div>
            </div>
          </div>
        </td>
        <td>${escapeHtml(d.specialization)}</td>
        <td class="tabular-nums fw-600">${escapeHtml(formatCurrency(d.fee))}</td>
        <td class="tabular-nums">${escapeHtml(d.timings)}</td>
        <td><span class="badge ${getStatusBadgeClass(d.status)}">${escapeHtml(d.status)}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-action="view" data-id="${escapeHtml(d.id)}" title="View Profile">
              <i data-lucide="eye"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${escapeHtml(d.id)}" title="Edit Doctor">
              <i data-lucide="pencil"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="delete" data-id="${escapeHtml(d.id)}" title="Delete Doctor" style="color:var(--danger);">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    if (info) {
      info.textContent = `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} doctors`;
    }

    renderPagination(pagEl, totalPages);
    refreshIcons(tbody);

    tbody.querySelectorAll("[data-action]").forEach((btn) => {
      const id = btn.dataset.id;
      btn.addEventListener("click", () => {
        if (btn.dataset.action === "view") openDoctorProfile(id);
        if (btn.dataset.action === "edit") openDoctorForm(findById(KEYS.doctors, id));
        if (btn.dataset.action === "delete") deleteDoctor(id);
      });
    });
  }

  function renderPagination(container, totalPages) {
    if (!container) return;
    if (totalPages <= 1) {
      container.innerHTML = "";
      return;
    }

    let html = `<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>Prev</button>`;
    for (let i = 1; i <= totalPages; i++) {
      html += `<button type="button" class="page-btn ${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    html += `<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page === totalPages ? "disabled" : ""}>Next</button>`;
    container.innerHTML = html;

    container.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextPage = Number(btn.dataset.page);
        if (nextPage >= 1 && nextPage <= totalPages) {
          state.page = nextPage;
          renderTable();
        }
      });
    });
  }

  function openDoctorForm(existing = null) {
    const isEdit = Boolean(existing);
    const doctorId = isEdit ? existing.id : generateId(KEYS.doctors, "DOC", 101);

    const overlay = openModal({
      title: isEdit ? `Edit Doctor — ${existing.id}` : "Add New Doctor",
      size: "lg",
      bodyHtml: `
        <form id="doctor-form" novalidate>
          <div class="detail-grid">
            <div>
              <label class="form-label" for="d-id">Doctor ID (Auto-generated)</label>
              <input id="d-id" class="form-control" value="${escapeHtml(doctorId)}" readonly />
            </div>
            <div>
              <label class="form-label" for="d-name">Full Name *</label>
              <input id="d-name" class="form-control" required value="${escapeHtml(existing?.fullName || "")}" placeholder="e.g. Dr. Anjali Kulkarni" />
            </div>
            <div>
              <label class="form-label" for="d-spec">Specialization *</label>
              <input id="d-spec" class="form-control" required value="${escapeHtml(existing?.specialization || "")}" placeholder="e.g. Orthopedics" />
            </div>
            <div>
              <label class="form-label" for="d-qual">Qualification *</label>
              <input id="d-qual" class="form-control" required value="${escapeHtml(existing?.qualification || "")}" placeholder="e.g. MBBS, MS" />
            </div>
            <div>
              <label class="form-label" for="d-fee">Consultation Fee (₹) *</label>
              <input id="d-fee" type="number" min="0" class="form-control" required value="${escapeHtml(existing?.fee ?? "")}" placeholder="e.g. 800" />
            </div>
            <div>
              <label class="form-label" for="d-timings">Available Timings *</label>
              <input id="d-timings" class="form-control" required value="${escapeHtml(existing?.timings || "")}" placeholder="e.g. 09:00 AM – 01:00 PM" />
            </div>
            <div>
              <label class="form-label" for="d-phone">Phone Number *</label>
              <input id="d-phone" class="form-control" required value="${escapeHtml(existing?.phone || "")}" placeholder="10-digit number" />
            </div>
            <div>
              <label class="form-label" for="d-email">Email Address</label>
              <input id="d-email" type="email" class="form-control" value="${escapeHtml(existing?.email || "")}" placeholder="doctor.demo@example.com" />
            </div>
            <div style="grid-column:1 / -1;">
              <label class="form-label" for="d-status">Availability Status</label>
              <select id="d-status" class="form-select">
                ${STATUSES.map((s) => `<option value="${s}" ${existing?.status === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="doctor-cancel-btn">Cancel</button>
        <button type="button" class="btn btn-primary" id="doctor-save-btn">
          <i data-lucide="save"></i> ${isEdit ? "Save Changes" : "Add Doctor"}
        </button>
      `
    });

    overlay.querySelector("#doctor-cancel-btn").addEventListener("click", closeModal);
    overlay.querySelector("#doctor-save-btn").addEventListener("click", () => {
      const fullName = overlay.querySelector("#d-name").value.trim();
      const specialization = overlay.querySelector("#d-spec").value.trim();
      const qualification = overlay.querySelector("#d-qual").value.trim();
      const fee = Number(overlay.querySelector("#d-fee").value);
      const timings = overlay.querySelector("#d-timings").value.trim();
      const phone = overlay.querySelector("#d-phone").value.trim();
      const email = overlay.querySelector("#d-email").value.trim();
      const status = overlay.querySelector("#d-status").value;

      if (!fullName || !specialization || !qualification || !timings || !phone || Number.isNaN(fee) || fee < 0) {
        toast("Please fill in all required (*) fields with a valid fee.", "warning", "Validation Error");
        return;
      }

      const list = getAll(KEYS.doctors);
      const record = { id: doctorId, fullName, specialization, qualification, fee, timings, phone, email, status };

      if (isEdit) {
        const idx = list.findIndex((d) => d.id === existing.id);
        if (idx !== -1) list[idx] = record;
        logActivity(`Updated doctor profile for ${fullName} (${doctorId}).`, "pencil", "info");
        toast(`Updated ${fullName} successfully.`, "success", "Doctor Updated");
      } else {
        list.unshift(record);
        logActivity(`Added ${fullName} (${specialization}) to medical staff.`, "stethoscope", "teal");
        toast(`Added ${fullName} (${doctorId}).`, "success", "Doctor Added");
        state.page = 1;
      }

      set(KEYS.doctors, list);
      closeModal();
      populateSpecializationFilter();
      syncSidebarBadges();
      renderTable();
    });
  }

  function openDoctorProfile(id) {
    const d = findById(KEYS.doctors, id);
    if (!d) return;

    const appts = getAll(KEYS.appointments).filter((a) => a.doctorId === id);
    const apptsHtml = appts.length
      ? appts.map((a) => {
          const patient = findById(KEYS.patients, a.patientId);
          return `
            <div class="upcoming-item">
              <div class="upcoming-info">
                <div class="upcoming-patient">${escapeHtml(patient?.fullName || a.patientId)} · ${escapeHtml(a.type)}</div>
                <div class="upcoming-meta">${escapeHtml(formatDate(a.date))} at ${escapeHtml(a.time)} · ${escapeHtml(a.id)}</div>
              </div>
              <span class="badge ${getStatusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
            </div>`;
        }).join("")
      : `<p class="cell-sub" style="padding:8px 0;">No appointments currently assigned.</p>`;

    const overlay = openModal({
      title: `Doctor Profile — ${d.fullName}`,
      size: "lg",
      bodyHtml: `
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
          <span class="avatar avatar-lg avatar-navy">${escapeHtml(getInitials(d.fullName))}</span>
          <div>
            <div style="font-size:1.1rem;font-weight:700;">${escapeHtml(d.fullName)}</div>
            <div class="cell-sub">${escapeHtml(d.id)} · ${escapeHtml(d.specialization)} · ${escapeHtml(d.qualification)}</div>
          </div>
          <span class="badge ${getStatusBadgeClass(d.status)}" style="margin-left:auto;">${escapeHtml(d.status)}</span>
        </div>
        <div class="detail-grid">
          <div class="detail-item"><div class="detail-label">Consultation Fee</div><div class="detail-value tabular-nums">${escapeHtml(formatCurrency(d.fee))}</div></div>
          <div class="detail-item"><div class="detail-label">Available Timings</div><div class="detail-value tabular-nums">${escapeHtml(d.timings)}</div></div>
          <div class="detail-item"><div class="detail-label">Phone</div><div class="detail-value tabular-nums">${escapeHtml(d.phone)}</div></div>
          <div class="detail-item"><div class="detail-label">Email</div><div class="detail-value">${escapeHtml(d.email || "—")}</div></div>
        </div>
        <div style="margin-top:20px;">
          <h4 style="font-size:0.9rem;margin-bottom:8px;">Assigned Appointments (${appts.length})</h4>
          <div class="upcoming-list">${apptsHtml}</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="doc-close-btn">Close</button>
        <button type="button" class="btn btn-primary" id="doc-edit-btn"><i data-lucide="pencil"></i> Edit Doctor</button>
      `
    });

    overlay.querySelector("#doc-close-btn").addEventListener("click", closeModal);
    overlay.querySelector("#doc-edit-btn").addEventListener("click", () => {
      closeModal();
      openDoctorForm(d);
    });
  }

  function deleteDoctor(id) {
    const d = findById(KEYS.doctors, id);
    if (!d) return;
    confirmDialog({
      title: `Delete ${d.fullName}?`,
      message: `Are you sure you want to remove ${d.fullName} (${d.id}) from the demo directory?`,
      confirmText: "Delete Doctor",
      variant: "danger",
      onConfirm: () => {
        const updated = getAll(KEYS.doctors).filter((item) => item.id !== id);
        set(KEYS.doctors, updated);
        logActivity(`Removed doctor ${d.fullName} (${d.id}).`, "trash-2", "warning");
        toast(`Removed ${d.fullName} from directory.`, "info", "Doctor Deleted");
        populateSpecializationFilter();
        syncSidebarBadges();
        renderTable();
      }
    });
  }

  function bindEvents() {
    document.getElementById("add-doctor-btn")?.addEventListener("click", () => openDoctorForm(null));

    const searchInput = document.getElementById("doctor-search-input");
    if (searchInput) {
      const debounced = debounce((val) => {
        state.search = val;
        state.page = 1;
        renderTable();
      }, 150);
      searchInput.addEventListener("input", (e) => debounced(e.target.value));
    }

    document.getElementById("doctor-spec-filter")?.addEventListener("change", (e) => {
      state.specialization = e.target.value;
      state.page = 1;
      renderTable();
    });

    document.getElementById("doctor-status-filter")?.addEventListener("change", (e) => {
      state.status = e.target.value;
      state.page = 1;
      renderTable();
    });

    document.getElementById("export-doctors-csv")?.addEventListener("click", () => {
      const rows = getFilteredDoctors().map((d) => [
        d.id, d.fullName, d.specialization, d.qualification, d.fee, d.timings, d.phone, d.email, d.status
      ]);
      exportCSV(
        `medcore-doctors-demo-${getDateISO(0)}.csv`,
        ["Doctor ID", "Full Name", "Specialization", "Qualification", "Fee (INR)", "Timings", "Phone", "Email", "Status"],
        rows
      );
      toast("Exported doctors CSV from LocalStorage.", "success", "CSV Exported");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateSpecializationFilter();
    renderTable();
    bindEvents();
  });
})();