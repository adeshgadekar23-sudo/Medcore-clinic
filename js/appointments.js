(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "appointments",
    title: "Appointments",
    subtitle: "Book, reschedule, cancel & calendar view",
    allowedRoles: ["admin", "doctor", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const tbody = document.getElementById("a-tbody");
  const listWrap = document.getElementById("a-list-wrap");
  const calWrap = document.getElementById("a-cal-wrap");
  const modal = document.getElementById("a-modal");

  function loadLookups() {
    document.getElementById("a-patient").innerHTML = S.getAll("patients").map(function (p) { return '<option value="' + p.id + '">' + p.name + "</option>"; }).join("");
    document.getElementById("a-doctor").innerHTML = S.getAll("doctors").map(function (d) { return '<option value="' + d.id + '">' + d.name + " (" + d.speciality + ")</option>"; }).join("");
  }

  function render() {
    const patients = S.getAll("patients");
    const doctors = S.getAll("doctors");
    const rows = S.getAll("appointments").sort(function (a, b) {
      return b.visit_date.localeCompare(a.visit_date) || a.token - b.token;
    });

    tbody.innerHTML = rows.map(function (a) {
      const p = patients.find(function (x) { return String(x.id) === String(a.patient_id); });
      const d = doctors.find(function (x) { return String(x.id) === String(a.doctor_id); });
      return (
        "<tr>" +
          "<td><strong>" + a.visit_date + "</strong><div style='font-size:0.78rem;color:var(--text-muted);'>" + (a.visit_time || "") + "</div></td>" +
          '<td><span class="mc-token-pill">#' + a.token + "</span></td>" +
          "<td>" + (p ? p.name : "—") + "</td>" +
          "<td>" + (d ? d.name : "—") + "</td>" +
          '<td><span class="mc-status mc-status-' + a.status + '">' + a.status + "</span></td>" +
          '<td style="display:flex;gap:6px;">' +
            (a.status !== "done" ? '<button class="mc-btn" data-resched="' + a.id + '">Reschedule</button>' : "") +
            (a.status === "waiting" ? '<button class="mc-btn mc-btn-coral" data-cancel="' + a.id + '">Cancel</button>' : "") +
          "</td>" +
        "</tr>"
      );
    }).join("") || '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">No appointments yet.</td></tr>';

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayStr = S.todayIST(0);

    let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (d) { return '<div class="mc-cal-head">' + d + "</div>"; }).join("");
    for (let i = 0; i < firstDay; i++) html += "<div></div>";
    for (let day = 1; day <= daysInMonth; day++) {
      const ds = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const dayRows = rows.filter(function (r) { return r.visit_date === ds && r.status !== "cancelled"; });
      html +=
        '<div class="mc-cal-cell' + (ds === todayStr ? " is-today" : "") + '">' +
          '<div style="font-size:0.8rem;font-weight:700;">' + day + "</div>" +
          dayRows.slice(0, 3).map(function (r) {
            const p = patients.find(function (x) { return String(x.id) === String(r.patient_id); });
            return '<div class="mc-cal-chip">#' + r.token + " " + (p ? p.name : "") + "</div>";
          }).join("") +
          (dayRows.length > 3 ? '<div style="font-size:0.7rem;color:var(--teal);margin-top:2px;">+' + (dayRows.length - 3) + " more</div>" : "") +
        "</div>";
    }
    document.getElementById("a-cal-grid").innerHTML = html;
  }

  function openForm(appt) {
    document.getElementById("a-modal-title").textContent = appt ? "Reschedule Appointment" : "Book Appointment";
    document.getElementById("a-id").value = appt ? appt.id : "";
    document.getElementById("a-orig-doc").value = appt ? appt.doctor_id : "";
    document.getElementById("a-orig-date").value = appt ? appt.visit_date : "";
    if (appt) {
      document.getElementById("a-patient").value = appt.patient_id;
      document.getElementById("a-doctor").value = appt.doctor_id;
      document.getElementById("a-date").value = appt.visit_date;
      document.getElementById("a-time").value = appt.visit_time || "10:00 AM";
    } else {
      document.getElementById("a-date").value = S.todayIST(0);
      document.getElementById("a-time").value = "10:30 AM";
    }
    modal.classList.add("open");
  }

  document.getElementById("a-book-btn").addEventListener("click", function () { openForm(null); });
  document.getElementById("a-close").addEventListener("click", function () { modal.classList.remove("open"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  document.getElementById("a-view-list").addEventListener("click", function () { listWrap.style.display = "block"; calWrap.style.display = "none"; });
  document.getElementById("a-view-cal").addEventListener("click", function () { listWrap.style.display = "none"; calWrap.style.display = "block"; });

  document.getElementById("a-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const id = document.getElementById("a-id").value;
    const patientId = Number(document.getElementById("a-patient").value);
    const doctorId = Number(document.getElementById("a-doctor").value);
    const visitDate = document.getElementById("a-date").value;
    const visitTime = document.getElementById("a-time").value.trim();

    const needNewToken = !id || String(doctorId) !== document.getElementById("a-orig-doc").value || visitDate !== document.getElementById("a-orig-date").value;
    const payload = { patient_id: patientId, doctor_id: doctorId, visit_date: visitDate, visit_time: visitTime };
    if (needNewToken) payload.token = S.getNextToken(doctorId, visitDate);

    if (id) S.update("appointments", id, payload);
    else S.insert("appointments", Object.assign(payload, { status: "waiting" }));

    modal.classList.remove("open");
    window.MedCoreShell.showToast(id ? "Appointment rescheduled" : "Appointment booked");
    render();
  });

  tbody.addEventListener("click", function (e) {
    const rBtn = e.target.closest("button[data-resched]");
    const cBtn = e.target.closest("button[data-cancel]");
    if (rBtn) openForm(S.getById("appointments", rBtn.dataset.resched));
    else if (cBtn && confirm("Cancel this appointment?")) {
      S.update("appointments", cBtn.dataset.cancel, { status: "cancelled" });
      window.MedCoreShell.showToast("Appointment cancelled");
      render();
    }
  });

  loadLookups();
  render();
})();
