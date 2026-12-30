(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "patients",
    title: "Patients",
    subtitle: "Add, search, edit & view visit history",
    allowedRoles: ["admin", "doctor", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const tbody = document.getElementById("p-tbody");
  const searchEl = document.getElementById("p-search");
  const modal = document.getElementById("p-modal");
  const histModal = document.getElementById("p-history-modal");

  function render() {
    const q = (searchEl.value || "").toLowerCase();
    const rows = S.getAll("patients").filter(function (p) {
      return (p.name || "").toLowerCase().includes(q) || (p.phone || "").toLowerCase().includes(q);
    });

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">No patients found.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map(function (p) {
      return (
        "<tr>" +
          '<td><span class="mc-badge mc-badge-teal">PAT-' + String(p.id).padStart(4, "0") + "</span></td>" +
          "<td><strong>" + p.name + "</strong></td>" +
          "<td>" + (p.phone || "—") + "</td>" +
          "<td>" + (p.dob || "—") + "</td>" +
          "<td>" + (p.gender || "—") + "</td>" +
          '<td style="display:flex;gap:6px;">' +
            '<button class="mc-btn" data-hist="' + p.id + '">History</button>' +
            '<button class="mc-btn" data-edit="' + p.id + '">Edit</button>' +
            (staff.role === "admin" ? '<button class="mc-btn mc-btn-coral" data-del="' + p.id + '">Delete</button>' : "") +
          "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function openForm(patient) {
    document.getElementById("p-modal-title").textContent = patient ? "Edit Patient" : "Add Patient";
    document.getElementById("p-id").value = patient ? patient.id : "";
    document.getElementById("p-name").value = patient ? patient.name : "";
    document.getElementById("p-phone").value = patient ? (patient.phone || "") : "";
    document.getElementById("p-dob").value = patient ? (patient.dob || "") : "";
    document.getElementById("p-gender").value = patient ? (patient.gender || "Male") : "Male";
    modal.classList.add("open");
  }

  function openHistory(patientId) {
    const p = S.getById("patients", patientId);
    document.getElementById("p-hist-title").textContent = "Visit History — " + (p ? p.name : "");
    const doctors = S.getAll("doctors");
    const visits = S.getAll("visits");
    const canSeeVisits = staff.role === "admin" || staff.role === "doctor";
    const appts = S.getAll("appointments")
      .filter(function (a) { return String(a.patient_id) === String(patientId); })
      .sort(function (a, b) { return b.visit_date.localeCompare(a.visit_date); });

    const body = document.getElementById("p-hist-body");
    if (!appts.length) {
      body.innerHTML = '<div style="color:var(--text-muted);">No past appointments recorded.</div>';
    } else {
      body.innerHTML = appts.map(function (a) {
        const d = doctors.find(function (x) { return String(x.id) === String(a.doctor_id); });
        const v = visits.find(function (x) { return String(x.appointment_id) === String(a.id); });
        return (
          '<div class="mc-glass" style="padding:14px;margin-bottom:10px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + a.visit_date + " • Token #" + a.token + '</strong><span class="mc-status mc-status-' + a.status + '">' + a.status + "</span></div>" +
            '<div style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">' + (d ? d.name : "Doctor") + " • " + (a.visit_time || "") + "</div>" +
            (canSeeVisits && v ? '<div style="margin-top:8px;font-size:0.85rem;"><strong>Diagnosis:</strong> ' + (v.diagnosis || "—") + "<br><strong>Rx:</strong> " + (v.prescription || "—").replace(/\n/g, "<br>") + "</div>" : "") +
          "</div>"
        );
      }).join("");
    }
    histModal.classList.add("open");
  }

  document.getElementById("p-add-btn").addEventListener("click", function () { openForm(null); });
  document.getElementById("p-close").addEventListener("click", function () { modal.classList.remove("open"); });
  document.getElementById("p-hist-close").addEventListener("click", function () { histModal.classList.remove("open"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  histModal.addEventListener("click", function (e) { if (e.target === histModal) histModal.classList.remove("open"); });

  document.getElementById("p-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const id = document.getElementById("p-id").value;
    const payload = {
      name: document.getElementById("p-name").value.trim(),
      phone: document.getElementById("p-phone").value.trim(),
      dob: document.getElementById("p-dob").value || "",
      gender: document.getElementById("p-gender").value
    };
    if (id) S.update("patients", id, payload);
    else S.insert("patients", Object.assign(payload, { created_at: S.todayIST(0) }));
    modal.classList.remove("open");
    window.MedCoreShell.showToast(id ? "Patient updated" : "Patient added");
    render();
  });

  tbody.addEventListener("click", function (e) {
    const editBtn = e.target.closest("button[data-edit]");
    const delBtn = e.target.closest("button[data-del]");
    const histBtn = e.target.closest("button[data-hist]");
    if (editBtn) openForm(S.getById("patients", editBtn.dataset.edit));
    else if (histBtn) openHistory(histBtn.dataset.hist);
    else if (delBtn && confirm("Delete this patient?")) {
      S.remove("patients", delBtn.dataset.del);
      window.MedCoreShell.showToast("Patient removed");
      render();
    }
  });

  searchEl.addEventListener("input", render);
  render();
})();
