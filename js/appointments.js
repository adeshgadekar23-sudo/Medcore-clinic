/**
 * Smart Clinic & Diagnostic Management System — Appointment Management Module
 * Booking, rescheduling, cancellation, status updates, duplicate doctor/slot prevention,
 * List View + Monthly Calendar View, search, multi-filter, sorting, pagination & CSV export.
 */
(function () {
  "use strict";

  const { KEYS, getAll, set, findById, generateId, getDateISO, logActivity, formatCurrency, formatDate, exportCSV } = window.StorageService;
  const { escapeHtml, getInitials, debounce, getStatusBadgeClass, refreshIcons, toast, openModal, closeModal, confirmDialog, renderEmptyState, syncSidebarBadges } = window.UI;

  const PAGE_SIZE = 7;
  const APPT_TYPES = ["Consultation", "Follow-up", "Diagnostic", "Lab Review", "Wellness", "Walk-in"];
  const APPT_STATUSES = ["Scheduled", "Pending", "Completed", "Cancelled"];

  const state = {
    view: "list",
    search: "",
    doctorId: "All",
    status: "All",
    date: "",
    sortBy: "date",
    sortDir: "desc",
    page: 1,
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth()
  };

  function populateDoctorFilter() {
    const select = document.getElementById("appt-doctor-filter");
    if (!select) return;
    const current = state.doctorId;
    const doctors = getAll(KEYS.doctors);
    select.innerHTML = `<option value="All">All Doctors</option>` +
      doctors.map((d) => `<option value="${escapeHtml(d.id)}" ${d.id === current ? "selected" : ""}>${escapeHtml(d.fullName)}</option>`).join("");
  }

  function enrichAppointments() {
    return getAll(KEYS.appointments).map((a) => ({
      ...a,
      patientName: findById(KEYS.patients, a.patientId)?.fullName || "Unknown Patient",
      doctorName: findById(KEYS.doctors, a.doctorId)?.fullName || "Unknown Doctor"
    }));
  }

  function getFilteredAppointments() {
    const q = state.search.trim().toLowerCase();
    const list = enrichAppointments().filter((a) => {
      const matchesSearch =
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q);
      const matchesDoc = state.doctorId === "All" || a.doctorId === state.doctorId;
      const matchesStatus = state.status === "All" || a.status === state.status;
      const matchesDate = !state.date || a.date === state.date;
      return matchesSearch && matchesDoc && matchesStatus && matchesDate;
    });

    const dir = state.sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (state.sortBy === "fee") return (a.fee - b.fee) * dir;
      if (state.sortBy === "date") return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`) * dir;
      return String(a[state.sortBy] || "").localeCompare(String(b[state.sortBy] || "")) * dir;
    });
    return list;
  }

  /** Duplicate slot check: prevent same doctor from having 2 active appointments at same date & time */
  function hasSlotConflict(doctorId, date, time, excludeId = null) {
    return getAll(KEYS.appointments).some((a) =>
      a.id !== excludeId &&
      a.doctorId === doctorId &&
      a.date === date &&
      a.time === time &&
      a.status !== "Cancelled"
    );
  }

  function renderCurrentView() {
    const filtered = getFilteredAppointments();
    const badge = document.getElementById("appt-count-badge");
    if (badge) badge.textContent = `${filtered.length} Appointment${filtered.length === 1 ? "" : "s"}`;

    if (state.view === "list") {
      renderListView(filtered);
    } else {
      renderCalendarView(filtered);
    }
  }

  /* ---------- List View ---------- */
  function renderListView(filtered) {
    const tbody = document.getElementById("appointments-table-body");
    const info = document.getElementById("appt-page-info");
    const pagEl = document.getElementById("appt-pagination");
    if (!tbody) return;

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);

    if (!pageItems.length) {
      tbody.innerHTML = `<tr><td colspan="8">${renderEmptyState({
        icon: "calendar-x",
        title: "No appointments found",
        text: "Adjust your filters or click Book Appointment to schedule a visit."
      })}</td></tr>`;
      if (info) info.textContent = "Showing 0 of 0 appointments";
      if (pagEl) pagEl.innerHTML = "";
      refreshIcons(tbody);
      return;
    }

    tbody.innerHTML = pageItems.map((a) => `
      <tr>
        <td class="tabular-nums fw-600">${escapeHtml(a.id)}</td>
        <td>
          <div class="cell-user">
            <span class="avatar avatar-sm">${escapeHtml(getInitials(a.patientName))}</span>
            <div>
              <div class="cell-title">${escapeHtml(a.patientName)}</div>
              <div class="cell-sub">${escapeHtml(a.patientId)}</div>
            </div>
          </div>
        </td>
        <td>${escapeHtml(a.doctorName)}</td>
        <td class="tabular-nums">
          <div class="cell-title">${escapeHtml(formatDate(a.date))}</div>
          <div class="cell-sub">${escapeHtml(a.time)}</div>
        </td>
        <td>${escapeHtml(a.type)}</td>
        <td class="tabular-nums fw-600">${escapeHtml(formatCurrency(a.fee))}</td>
        <td><span class="badge ${getStatusBadgeClass(a.status)}">${escapeHtml(a.status)}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-action="reschedule" data-id="${escapeHtml(a.id)}" title="Edit / Reschedule">
              <i data-lucide="calendar-clock"></i>
            </button>
            ${a.status !== "Cancelled" ? `
              <button type="button" class="btn btn-secondary btn-sm" data-action="cancel" data-id="${escapeHtml(a.id)}" title="Cancel Appointment" style="color:var(--warning);">
                <i data-lucide="ban"></i>
              </button>` : ""}
            <button type="button" class="btn btn-secondary btn-sm" data-action="delete" data-id="${escapeHtml(a.id)}" title="Delete Record" style="color:var(--danger);">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    if (info) {
      info.textContent = `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} appointments`;
    }

    renderPagination(pagEl, totalPages);
    refreshIcons(tbody);

    tbody.querySelectorAll("[data-action]").forEach((btn) => {
      const id = btn.dataset.id;
      btn.addEventListener("click", () => {
        if (btn.dataset.action === "reschedule") openAppointmentForm(findById(KEYS.appointments, id));
        if (btn.dataset.action === "cancel") cancelAppointment(id);
        if (btn.dataset.action === "delete") deleteAppointment(id);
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
          renderCurrentView();
        }
      });
    });
  }

  /* ---------- Calendar View ---------- */
  function renderCalendarView(filtered) {
    const label = document.getElementById("cal-month-label");
    const grid = document.getElementById("cal-grid");
    if (!grid || !label) return;

    const firstDay = new Date(state.calYear, state.calMonth, 1);
    const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
    const startWeekday = firstDay.getDay();
    const todayISO = getDateISO(0);

    label.textContent = firstDay.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

    // Group filtered appointments by YYYY-MM-DD
    const byDate = {};
    filtered.forEach((a) => {
      if (!byDate[a.date]) byDate[a.date] = [];
      byDate[a.date].push(a);
    });

    let cells = "";
    for (let i = 0; i < startWeekday; i++) {
      cells += `<div class="cal-day cal-day-empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const m = String(state.calMonth + 1).padStart(2, "0");
      const d = String(day).padStart(2, "0");
      const iso = `${state.calYear}-${m}-${d}`;
      const dayAppts = (byDate[iso] || []).sort((a, b) => a.time.localeCompare(b.time));
      const isToday = iso === todayISO;

      const chips = dayAppts.slice(0, 3).map((a) => `
        <div class="cal-chip ${getStatusBadgeClass(a.status)}" title="${escapeHtml(`${a.time} — ${a.patientName} (${a.doctorName})`)}">
          ${escapeHtml(a.time)} ${escapeHtml(a.patientName.split(" ")[0])}
        </div>
      `).join("");

      const more = dayAppts.length > 3 ? `<div class="cal-more">+${dayAppts.length - 3} more</div>` : "";

      cells += `
        <button type="button" class="cal-day ${isToday ? "cal-day-today" : ""}" data-cal-date="${iso}">
          <span class="cal-day-num">${day}</span>
          <div class="cal-events">${chips}${more}</div>
        </button>
      `;
    }

    grid.innerHTML = cells;
    grid.querySelectorAll("[data-cal-date]").forEach((btn) => {
      btn.addEventListener("click", () => openDayScheduleModal(btn.dataset.calDate, byDate[btn.dataset.calDate] || []));
    });
  }

  function openDayScheduleModal(isoDate, appts) {
    const bodyHtml = appts.length
      ? `<div class="upcoming-list">${appts.map((a) => `
          <div class="upcoming-item">
            <div class="upcoming-time">
              <div class="upcoming-time-hour">${escapeHtml(a.time)}</div>
              <div class="upcoming-time-date">${escapeHtml(a.type)}</div>
            </div>
            <div class="upcoming-info">
              <div class="upcoming-patient">${escapeHtml(a.patientName)}</div>
              <div class="upcoming-meta">${escapeHtml(a.doctorName)} · ${escapeHtml(a.id)}</div>
            </div>
            <span class="badge ${getStatusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
          </div>`).join("")}</div>`
      : renderEmptyState({ icon: "calendar", title: "No appointments on this date", text: "Click Book Appointment below to add a visit." });

    const overlay = openModal({
      title: `Schedule — ${formatDate(isoDate)}`,
      bodyHtml,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="day-close-btn">Close</button>
        <button type="button" class="btn btn-primary" id="day-book-btn"><i data-lucide="calendar-plus"></i> Book on This Date</button>
      `
    });
    overlay.querySelector("#day-close-btn").addEventListener("click", closeModal);
    overlay.querySelector("#day-book-btn").addEventListener("click", () => {
      closeModal();
      openAppointmentForm(null, isoDate);
    });
  }

  /* ---------- Book / Reschedule Form ---------- */
  function openAppointmentForm(existing = null, defaultDate = "") {
    const isEdit = Boolean(existing);
    const patients = getAll(KEYS.patients);
    const doctors = getAll(KEYS.doctors);

    if (!patients.length || !doctors.length) {
      toast("Add at least one patient and one doctor before booking an appointment.", "warning", "Missing Records");
      return;
    }

    const apptId = isEdit ? existing.id : generateId(KEYS.appointments, "APT", 2001);
    const initialDoc = existing ? findById(KEYS.doctors, existing.doctorId) : doctors[0];

    const overlay = openModal({
      title: isEdit ? `Edit / Reschedule — ${existing.id}` : "Book New Appointment",
      size: "lg",
      bodyHtml: `
        <form id="appt-form" novalidate>
          <div class="detail-grid">
            <div>
              <label class="form-label" for="a-id">Appointment ID (Auto-generated)</label>
              <input id="a-id" class="form-control" value="${escapeHtml(apptId)}" readonly />
            </div>
            <div>
              <label class="form-label" for="a-patient">Select Patient *</label>
              <select id="a-patient" class="form-select" required>
                ${patients.map((p) => `<option value="${escapeHtml(p.id)}" ${existing?.patientId === p.id ? "selected" : ""}>${escapeHtml(p.fullName)} (${escapeHtml(p.id)})</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label" for="a-doctor">Select Doctor *</label>
              <select id="a-doctor" class="form-select" required>
                ${doctors.map((d) => `<option value="${escapeHtml(d.id)}" data-fee="${d.fee}" ${existing?.doctorId === d.id ? "selected" : ""}>${escapeHtml(d.fullName)} — ${escapeHtml(d.specialization)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label" for="a-fee">Consultation Fee (₹) *</label>
              <input id="a-fee" type="number" min="0" class="form-control" value="${escapeHtml(existing?.fee ?? initialDoc?.fee ?? 500)}" required />
            </div>
            <div>
              <label class="form-label" for="a-date">Date *</label>
              <input id="a-date" type="date" class="form-control" value="${escapeHtml(existing?.date || defaultDate || getDateISO(0))}" required />
            </div>
            <div>
              <label class="form-label" for="a-time">Time Slot *</label>
              <input id="a-time" type="time" class="form-control" value="${escapeHtml(existing?.time || "10:00")}" required />
            </div>
            <div>
              <label class="form-label" for="a-type">Appointment Type *</label>
              <select id="a-type" class="form-select">
                ${APPT_TYPES.map((t) => `<option value="${t}" ${existing?.type === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="form-label" for="a-status">Status *</label>
              <select id="a-status" class="form-select">
                ${APPT_STATUSES.map((s) => `<option value="${s}" ${existing?.status === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div style="margin-top:14px;">
            <label class="form-label" for="a-notes">Notes (Fictional Demo)</label>
            <textarea id="a-notes" rows="2" class="form-control" placeholder="Reason for visit or instructions (demo)">${escapeHtml(existing?.notes || "")}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="a-cancel-btn">Cancel</button>
        <button type="button" class="btn btn-primary" id="a-save-btn">
          <i data-lucide="save"></i> ${isEdit ? "Save Changes" : "Book Appointment"}
        </button>
      `
    });

    // Auto-fill fee when doctor changes
    const docSelect = overlay.querySelector("#a-doctor");
    const feeInput = overlay.querySelector("#a-fee");
    docSelect.addEventListener("change", () => {
      const selected = docSelect.options[docSelect.selectedIndex];
      if (selected?.dataset?.fee) feeInput.value = selected.dataset.fee;
    });

    overlay.querySelector("#a-cancel-btn").addEventListener("click", closeModal);
    overlay.querySelector("#a-save-btn").addEventListener("click", () => {
      const patientId = overlay.querySelector("#a-patient").value;
      const doctorId = docSelect.value;
      const date = overlay.querySelector("#a-date").value;
      const time = overlay.querySelector("#a-time").value;
      const type = overlay.querySelector("#a-type").value;
      const status = overlay.querySelector("#a-status").value;
      const fee = Number(feeInput.value);
      const notes = overlay.querySelector("#a-notes").value.trim();

      if (!patientId || !doctorId || !date || !time || Number.isNaN(fee) || fee < 0) {
        toast("Please complete all required (*) fields.", "warning", "Validation Error");
        return;
      }

      if (status !== "Cancelled" && hasSlotConflict(doctorId, date, time, isEdit ? existing.id : null)) {
        const doc = findById(KEYS.doctors, doctorId);
        toast(`${doc?.fullName || "Selected doctor"} already has an appointment on ${formatDate(date)} at ${time}. Please pick another slot.`, "error", "Slot Conflict Detected");
        return;
      }

      const list = getAll(KEYS.appointments);
      const record = { id: apptId, patientId, doctorId, date, time, type, status, fee, notes };
      const patient = findById(KEYS.patients, patientId);

      if (isEdit) {
        const idx = list.findIndex((a) => a.id === existing.id);
        if (idx !== -1) list[idx] = record;
        logActivity(`Updated appointment ${apptId} for ${patient?.fullName || patientId} (${status}).`, "calendar-clock", "info");
        toast(`Appointment ${apptId} updated.`, "success", "Appointment Updated");
      } else {
        list.unshift(record);
        logActivity(`Booked ${apptId} for ${patient?.fullName || patientId} on ${formatDate(date)} at ${time}.`, "calendar-plus", "teal");
        toast(`Appointment ${apptId} booked successfully.`, "success", "Appointment Booked");
        state.page = 1;
      }

      set(KEYS.appointments, list);
      closeModal();
      syncSidebarBadges();
      renderCurrentView();
    });
  }

  function cancelAppointment(id) {
    const a = findById(KEYS.appointments, id);
    if (!a) return;
    confirmDialog({
      title: `Cancel ${a.id}?`,
      message: "This will mark the appointment as Cancelled and free up the doctor's time slot.",
      confirmText: "Cancel Appointment",
      variant: "danger",
      onConfirm: () => {
        const updated = getAll(KEYS.appointments).map((item) =>
          item.id === id ? { ...item, status: "Cancelled" } : item
        );
        set(KEYS.appointments, updated);
        logActivity(`Cancelled appointment ${id}.`, "ban", "warning");
        toast(`Appointment ${id} marked as Cancelled.`, "info", "Appointment Cancelled");
        renderCurrentView();
      }
    });
  }

  function deleteAppointment(id) {
    const a = findById(KEYS.appointments, id);
    if (!a) return;
    confirmDialog({
      title: `Delete ${a.id}?`,
      message: "This permanently removes the demo appointment record from LocalStorage.",
      confirmText: "Delete",
      variant: "danger",
      onConfirm: () => {
        const updated = getAll(KEYS.appointments).filter((item) => item.id !== id);
        set(KEYS.appointments, updated);
        logActivity(`Deleted appointment record ${id}.`, "trash-2", "warning");
        toast(`Deleted ${id}.`, "info", "Record Deleted");
        syncSidebarBadges();
        renderCurrentView();
      }
    });
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    document.getElementById("book-appt-btn")?.addEventListener("click", () => openAppointmentForm(null));

    const listBtn = document.getElementById("view-list-btn");
    const calBtn = document.getElementById("view-calendar-btn");
    const listView = document.getElementById("appt-list-view");
    const calView = document.getElementById("appt-calendar-view");

    listBtn?.addEventListener("click", () => {
      state.view = "list";
      listBtn.classList.add("active");
      calBtn.classList.remove("active");
      listView.classList.remove("hidden");
      calView.classList.add("hidden");
      renderCurrentView();
    });

    calBtn?.addEventListener("click", () => {
      state.view = "calendar";
      calBtn.classList.add("active");
      listBtn.classList.remove("active");
      calView.classList.remove("hidden");
      listView.classList.add("hidden");
      renderCurrentView();
    });

    document.getElementById("cal-prev-btn")?.addEventListener("click", () => {
      state.calMonth--;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
      renderCurrentView();
    });

    document.getElementById("cal-next-btn")?.addEventListener("click", () => {
      state.calMonth++;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
      renderCurrentView();
    });

    document.getElementById("cal-today-btn")?.addEventListener("click", () => {
      const now = new Date();
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth();
      renderCurrentView();
    });

    const searchInput = document.getElementById("appt-search-input");
    if (searchInput) {
      const debounced = debounce((val) => {
        state.search = val;
        state.page = 1;
        renderCurrentView();
      }, 150);
      searchInput.addEventListener("input", (e) => debounced(e.target.value));
    }

    document.getElementById("appt-doctor-filter")?.addEventListener("change", (e) => {
      state.doctorId = e.target.value;
      state.page = 1;
      renderCurrentView();
    });

    document.getElementById("appt-status-filter")?.addEventListener("change", (e) => {
      state.status = e.target.value;
      state.page = 1;
      renderCurrentView();
    });

    document.getElementById("appt-date-filter")?.addEventListener("change", (e) => {
      state.date = e.target.value;
      state.page = 1;
      renderCurrentView();
    });

    document.getElementById("clear-appt-filters")?.addEventListener("click", () => {
      state.search = "";
      state.doctorId = "All";
      state.status = "All";
      state.date = "";
      state.page = 1;
      if (searchInput) searchInput.value = "";
      document.getElementById("appt-doctor-filter").value = "All";
      document.getElementById("appt-status-filter").value = "All";
      document.getElementById("appt-date-filter").value = "";
      renderCurrentView();
    });

    document.querySelectorAll("#appointments-table th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        if (state.sortBy === key) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortBy = key;
          state.sortDir = "asc";
        }
        renderCurrentView();
      });
    });

    document.getElementById("export-appts-csv")?.addEventListener("click", () => {
      const rows = getFilteredAppointments().map((a) => [
        a.id, a.patientName, a.doctorName, a.date, a.time, a.type, a.fee, a.status, a.notes || ""
      ]);
      exportCSV(
        `medcore-appointments-demo-${getDateISO(0)}.csv`,
        ["Appointment ID", "Patient", "Doctor", "Date", "Time", "Type", "Fee (INR)", "Status", "Notes"],
        rows
      );
      toast("Exported appointments CSV from LocalStorage.", "success", "CSV Exported");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateDoctorFilter();
    renderCurrentView();
    bindEvents();
  });
})();