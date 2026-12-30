(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "queue",
    title: "Today's Queue",
    subtitle: "Live token flow • " + window.MedCoreStore.todayIST(0),
    allowedRoles: ["admin", "doctor", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const today = S.todayIST(0);
  const docFilter = document.getElementById("q-doctor-filter");
  const statusFilter = document.getElementById("q-status-filter");
  const tbody = document.getElementById("q-tbody");
  const modal = document.getElementById("q-walkin-modal");

  function loadLookups() {
    const doctors = S.getAll("doctors");
    const patients = S.getAll("patients");
    docFilter.innerHTML = '<option value="">All Doctors</option>' +
      doctors.map(function (d) { return '<option value="' + d.id + '">' + d.name + "</option>"; }).join("");
    document.getElementById("w-doctor").innerHTML =
      doctors.map(function (d) { return '<option value="' + d.id + '">' + d.name + " (" + d.speciality + ")</option>"; }).join("");
    document.getElementById("w-patient").innerHTML =
      patients.map(function (p) { return '<option value="' + p.id + '">' + p.name + " • " + (p.phone || "") + "</option>"; }).join("");
  }

  function render() {
    const doctors = S.getAll("doctors");
    const patients = S.getAll("patients");
    const todayRows = S.getAll("appointments")
      .filter(function (a) { return a.visit_date === today; })
      .sort(function (a, b) { return a.token - b.token; });

    document.getElementById("kpi-total").textContent = todayRows.length;
    document.getElementById("kpi-waiting").textContent = todayRows.filter(function (r) { return r.status === "waiting"; }).length;
    document.getElementById("kpi-consulting").textContent = todayRows.filter(function (r) { return r.status === "consulting"; }).length;
    document.getElementById("kpi-done").textContent = todayRows.filter(function (r) { return r.status === "done"; }).length;

    const dId = docFilter.value;
    const st = statusFilter.value;
    const filtered = todayRows.filter(function (r) {
      if (dId && String(r.doctor_id) !== dId) return false;
      if (st && r.status !== st) return false;
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--text-muted);">No queue tokens match this filter for today.</td></tr>';
      return;
    }

    const canConsult = staff.role === "admin" || staff.role === "doctor";
    tbody.innerHTML = filtered.map(function (r) {
      const pat = patients.find(function (p) { return String(p.id) === String(r.patient_id); });
      const doc = doctors.find(function (d) { return String(d.id) === String(r.doctor_id); });
      const actions = [];
      if (r.status === "waiting") actions.push('<button class="mc-btn mc-btn-primary" data-act="consulting" data-id="' + r.id + '">Start</button>');
      if (r.status === "consulting") actions.push('<button class="mc-btn mc-btn-primary" data-act="done" data-id="' + r.id + '">Mark Done</button>');
      if (canConsult && (r.status === "consulting" || r.status === "done")) actions.push('<a class="mc-btn" href="pages/consultation.html?appointment_id=' + r.id + '">Consult</a>');
      if (r.status === "waiting") actions.push('<button class="mc-btn mc-btn-coral" data-act="cancelled" data-id="' + r.id + '">Cancel</button>');

      return (
        "<tr>" +
          '<td><span class="mc-token-pill">#' + r.token + "</span></td>" +
          '<td><strong>' + (pat ? pat.name : "Unknown") + '</strong><div style="font-size:0.78rem;color:var(--text-muted);">' + (pat ? pat.phone : "—") + "</div></td>" +
          "<td>" + (doc ? doc.name : "Unknown") + "</td>" +
          "<td>" + (r.visit_time || "Walk-in") + "</td>" +
          '<td><span class="mc-status mc-status-' + r.status + '">' + r.status + "</span></td>" +
          '<td style="display:flex;gap:6px;flex-wrap:wrap;">' + actions.join("") + "</td>" +
        "</tr>"
      );
    }).join("");
  }

  tbody.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    S.update("appointments", btn.dataset.id, { status: btn.dataset.act });
    window.MedCoreShell.showToast("Token marked as " + btn.dataset.act);
    render();
  });

  document.getElementById("q-call-next").addEventListener("click", function () {
    const dId = docFilter.value;
    const next = S.getAll("appointments")
      .filter(function (a) { return a.visit_date === today && a.status === "waiting" && (!dId || String(a.doctor_id) === dId); })
      .sort(function (a, b) { return a.token - b.token; })[0];
    if (!next) return window.MedCoreShell.showToast("No waiting tokens in queue.");
    S.update("appointments", next.id, { status: "consulting" });
    window.MedCoreShell.showToast("Calling Token #" + next.token);
    render();
  });

  document.getElementById("q-add-walkin").addEventListener("click", function () { modal.classList.add("open"); });
  document.getElementById("w-close").addEventListener("click", function () { modal.classList.remove("open"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });

  document.getElementById("w-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const patientId = Number(document.getElementById("w-patient").value);
    const doctorId = Number(document.getElementById("w-doctor").value);
    const visitTime = document.getElementById("w-time").value.trim() || "Walk-in";
    const tok = S.getNextToken(doctorId, today);
    S.insert("appointments", { patient_id: patientId, doctor_id: doctorId, visit_date: today, visit_time: visitTime, token: tok, status: "waiting" });
    modal.classList.remove("open");
    window.MedCoreShell.showToast("Issued Token #" + tok);
    render();
  });

  docFilter.addEventListener("change", render);
  statusFilter.addEventListener("change", render);
  loadLookups();
  render();
})();
