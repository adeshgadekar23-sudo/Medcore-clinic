(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "doctors",
    title: "Doctors",
    subtitle: "Profiles, specialities, consultation fees & schedules",
    allowedRoles: ["admin", "doctor", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const isAdmin = staff.role === "admin";
  if (!isAdmin) document.getElementById("d-add-btn").style.display = "none";

  const grid = document.getElementById("d-grid");
  const modal = document.getElementById("d-modal");

  function render() {
    const today = S.todayIST(0);
    const appts = S.getAll("appointments").filter(function (a) { return a.visit_date === today && a.status !== "cancelled"; });
    grid.innerHTML = S.getAll("doctors").map(function (d) {
      const count = appts.filter(function (a) { return String(a.doctor_id) === String(d.id); }).length;
      return (
        '<article class="mc-glass mc-glass-accent">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">' +
            '<div><h3 style="margin:0 0 6px;">' + d.name + '</h3><span class="mc-badge mc-badge-teal">' + d.speciality + "</span></div>" +
            '<div style="font-size:1.15rem;font-weight:800;color:var(--teal);">₹' + Number(d.fee || 0).toLocaleString("en-IN") + "</div>" +
          "</div>" +
          '<div style="margin-top:14px;font-size:0.84rem;color:var(--text-muted);">Schedule: ' + (d.schedule || "Mon-Sat • 10:00 AM - 6:00 PM") + "</div>" +
          '<div style="margin-top:6px;font-size:0.82rem;color:var(--teal);font-weight:600;">' + count + " patients scheduled today</div>" +
          (isAdmin ? '<div style="margin-top:14px;"><button class="mc-btn" data-edit="' + d.id + '">Edit Profile</button></div>' : "") +
        "</article>"
      );
    }).join("");
  }

  function openForm(doc) {
    document.getElementById("d-modal-title").textContent = doc ? "Edit Doctor" : "Add Doctor";
    document.getElementById("d-id").value = doc ? doc.id : "";
    document.getElementById("d-name").value = doc ? doc.name : "";
    document.getElementById("d-spec").value = doc ? (doc.speciality || "") : "";
    document.getElementById("d-fee").value = doc ? (doc.fee || 0) : 500;
    document.getElementById("d-sched").value = doc ? (doc.schedule || "") : "Mon-Sat • 10:00 AM - 6:00 PM";
    modal.classList.add("open");
  }

  document.getElementById("d-add-btn").addEventListener("click", function () { openForm(null); });
  document.getElementById("d-close").addEventListener("click", function () { modal.classList.remove("open"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  grid.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-edit]");
    if (btn) openForm(S.getById("doctors", btn.dataset.edit));
  });

  document.getElementById("d-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const id = document.getElementById("d-id").value;
    const payload = {
      name: document.getElementById("d-name").value.trim(),
      speciality: document.getElementById("d-spec").value.trim(),
      fee: Number(document.getElementById("d-fee").value || 0),
      schedule: document.getElementById("d-sched").value.trim()
    };
    if (id) S.update("doctors", id, payload);
    else S.insert("doctors", payload);
    modal.classList.remove("open");
    window.MedCoreShell.showToast(id ? "Doctor updated" : "Doctor added");
    render();
  });

  render();
})();
