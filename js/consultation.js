(function () {
  "use strict";

  function boot() {
    const staff = window.MedCoreShell.initShell({
      pageKey: "consultation",
      title: "Consultation",
      subtitle: "Diagnosis, clinical notes & printable prescription",
      allowedRoles: ["admin", "doctor"]
    });
    if (!staff) return;

    const S = window.MedCoreStore;
    const selectEl = document.getElementById("c-appt-select");
    const diagEl = document.getElementById("c-diagnosis");
    const notesEl = document.getElementById("c-notes");
    const rxEl = document.getElementById("c-rx");
    const sheetEl = document.getElementById("rx-print-sheet");
    if (!selectEl || !sheetEl) return;

    function loadAppointments() {
      const patients = S.getAll("patients");
      const doctors = S.getAll("doctors");
      const appts = S.getAll("appointments")
        .filter(function (a) { return a.status !== "cancelled"; })
        .sort(function (a, b) { return String(b.visit_date).localeCompare(String(a.visit_date)) || (a.token - b.token); });

      if (!appts.length) {
        selectEl.innerHTML = '<option value="">No active appointments available</option>';
        sheetEl.innerHTML = '<p style="color:var(--text-muted);">Book an appointment first to write a prescription.</p>';
        return;
      }

      selectEl.innerHTML = appts.map(function (a) {
        const p = patients.find(function (x) { return String(x.id) === String(a.patient_id); });
        const d = doctors.find(function (x) { return String(x.id) === String(a.doctor_id); });
        return '<option value="' + a.id + '">' + a.visit_date + " • Token #" + a.token + " — " + (p ? p.name : "Patient") + " (" + (d ? d.name : "Doctor") + ")</option>";
      }).join("");

      const preId = new URLSearchParams(window.location.search).get("appointment_id");
      if (preId && selectEl.querySelector('option[value="' + preId + '"]')) selectEl.value = preId;
      loadVisitForSelected();
    }

    function loadVisitForSelected() {
      const apptId = Number(selectEl.value);
      const visit = S.getAll("visits").find(function (v) { return String(v.appointment_id) === String(apptId); });
      diagEl.value = visit ? (visit.diagnosis || "") : "";
      notesEl.value = visit ? (visit.notes || "") : "";
      rxEl.value = visit ? (visit.prescription || "") : "";
      renderPrintPreview();
    }

    function renderPrintPreview() {
      const appt = S.getById("appointments", selectEl.value);
      if (!appt) return;
      const p = S.getById("patients", appt.patient_id);
      const d = S.getById("doctors", appt.doctor_id);
      sheetEl.innerHTML =
        '<div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--border-subtle);padding-bottom:12px;margin-bottom:14px;">' +
          '<div><strong style="font-size:1.15rem;color:var(--teal);">MEDCORE CLINIC</strong><div style="font-size:0.8rem;color:var(--text-muted);">Official Prescription Sheet</div></div>' +
          '<div style="text-align:right;font-size:0.82rem;"><strong>' + (d ? d.name : "Doctor") + '</strong><div>' + (d ? d.speciality : "") + " • " + appt.visit_date + "</div></div>" +
        "</div>" +
        '<div style="display:flex;justify-content:space-between;margin-bottom:14px;font-size:0.88rem;">' +
          "<div><strong>Patient:</strong> " + (p ? p.name : "—") + " (" + (p ? p.gender : "") + ")</div>" +
          "<div><strong>Token:</strong> #" + appt.token + "</div>" +
        "</div>" +
        '<div style="margin-bottom:12px;"><strong>Diagnosis:</strong> ' + (diagEl.value || "—") + "</div>" +
        '<div style="margin-bottom:12px;"><strong>Clinical Notes:</strong><div style="color:var(--text-muted);margin-top:4px;">' + (notesEl.value || "—") + "</div></div>" +
        '<div style="padding:14px;border-radius:10px;border:1px solid var(--teal-border);background:var(--teal-dim);"><strong>Rx / Prescription</strong><pre style="white-space:pre-wrap;font-family:inherit;margin:8px 0 0;line-height:1.55;">' + (rxEl.value || "No medicines entered yet.") + "</pre></div>";
    }

    document.getElementById("c-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const apptId = Number(selectEl.value);
      if (!apptId) return;
      const existing = S.getAll("visits").find(function (v) { return String(v.appointment_id) === String(apptId); });
      const payload = { appointment_id: apptId, diagnosis: diagEl.value.trim(), notes: notesEl.value.trim(), prescription: rxEl.value.trim() };
      if (existing) S.update("visits", existing.id, payload);
      else S.insert("visits", payload);
      S.update("appointments", apptId, { status: "done" });
      renderPrintPreview();
      window.MedCoreShell.showToast("Consultation saved & appointment marked Done");
    });

    selectEl.addEventListener("change", loadVisitForSelected);
    [diagEl, notesEl, rxEl].forEach(function (el) { el.addEventListener("input", renderPrintPreview); });
    document.getElementById("c-print").addEventListener("click", function () { window.print(); });
    loadAppointments();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
