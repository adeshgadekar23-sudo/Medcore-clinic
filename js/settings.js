(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "settings",
    title: "Settings",
    subtitle: "Staff roles, clinic theme & motion preferences",
    allowedRoles: ["admin", "doctor", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const isAdmin = staff.role === "admin";
  if (!isAdmin) document.getElementById("s-admin-panel").style.display = "none";

  function renderStaff() {
    document.getElementById("s-staff-tbody").innerHTML = S.getAll("staff").map(function (m) {
      return (
        "<tr>" +
          "<td><strong>" + m.full_name + "</strong></td>" +
          "<td>" + m.email + "</td>" +
          '<td><select class="mc-input" style="width:140px;padding:6px 10px;" data-role-id="' + m.id + '">' +
            ["admin", "doctor", "reception"].map(function (r) { return '<option value="' + r + '"' + (m.role === r ? " selected" : "") + ">" + r + "</option>"; }).join("") +
          "</select></td>" +
        "</tr>"
      );
    }).join("");
  }

  document.getElementById("s-staff-tbody").addEventListener("change", function (e) {
    const sel = e.target.closest("select[data-role-id]");
    if (!sel) return;
    S.update("staff", sel.dataset.roleId, { role: sel.value });
    window.MedCoreShell.showToast("Staff role updated to " + sel.value);
  });

  document.getElementById("s-add-staff-form").addEventListener("submit", function (e) {
    e.preventDefault();
    S.insert("staff", {
      full_name: document.getElementById("s-name").value.trim(),
      email: document.getElementById("s-email").value.trim(),
      role: document.getElementById("s-role").value
    });
    e.target.reset();
    window.MedCoreShell.showToast("Staff member added");
    renderStaff();
  });

  document.getElementById("s-reset-demo").addEventListener("click", function () {
    if (!confirm("Reset all demo clinic data back to defaults?")) return;
    S.resetDemoData();
    window.MedCoreShell.showToast("Demo data restored");
    renderStaff();
  });

  renderStaff();
})();
