(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "pharmacy",
    title: "Pharmacy",
    subtitle: "Medicine stock, low-stock & expiry alerts",
    allowedRoles: ["admin", "doctor", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const canEdit = staff.role === "admin" || staff.role === "reception";
  if (!canEdit) document.getElementById("ph-add-btn").style.display = "none";

  const tbody = document.getElementById("ph-tbody");
  const searchEl = document.getElementById("ph-search");
  const filterEl = document.getElementById("ph-filter");
  const modal = document.getElementById("ph-modal");

  function daysUntil(dateStr) {
    if (!dateStr) return 999;
    return Math.ceil((new Date(dateStr) - new Date(S.todayIST(0))) / 86400000);
  }

  function render() {
    const all = S.getAll("medicines");
    const lowCount = all.filter(function (m) { return Number(m.stock) < 15; }).length;
    const expCount = all.filter(function (m) { return daysUntil(m.expiry) <= 30; }).length;

    document.getElementById("ph-kpi-total").textContent = all.length;
    document.getElementById("ph-kpi-low").textContent = lowCount;
    document.getElementById("ph-kpi-exp").textContent = expCount;

    const q = (searchEl.value || "").toLowerCase();
    const f = filterEl.value;
    const filtered = all.filter(function (m) {
      if (q && !(m.name || "").toLowerCase().includes(q)) return false;
      if (f === "low" && Number(m.stock) >= 15) return false;
      if (f === "exp" && daysUntil(m.expiry) > 30) return false;
      return true;
    });

    tbody.innerHTML = filtered.map(function (m) {
      const low = Number(m.stock) < 15;
      const dLeft = daysUntil(m.expiry);
      const expSoon = dLeft <= 30;
      const alerts = [];
      if (low) alerts.push('<span class="mc-badge mc-badge-coral">Low Stock</span>');
      if (expSoon) alerts.push('<span class="mc-badge mc-badge-coral">' + (dLeft <= 0 ? "Expired" : "Expires in " + dLeft + "d") + "</span>");
      if (!alerts.length) alerts.push('<span class="mc-badge mc-badge-teal">Healthy</span>');

      return (
        "<tr>" +
          "<td><strong>" + m.name + "</strong></td>" +
          '<td style="font-weight:700;color:' + (low ? "var(--coral)" : "var(--text-main)") + ';">' + m.stock + " units</td>" +
          "<td>" + (m.expiry || "—") + "</td>" +
          '<td style="display:flex;gap:6px;flex-wrap:wrap;">' + alerts.join("") + "</td>" +
          "<td>" +
            (canEdit
              ? '<div style="display:flex;gap:6px;"><button class="mc-btn" data-delta="10" data-id="' + m.id + '">+10</button><button class="mc-btn mc-btn-coral" data-delta="-1" data-id="' + m.id + '">-1</button></div>'
              : '<span style="color:var(--text-muted);font-size:0.8rem;">View only</span>') +
          "</td>" +
        "</tr>"
      );
    }).join("") || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">No medicines match this filter.</td></tr>';
  }

  tbody.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-delta]");
    if (!btn) return;
    const med = S.getById("medicines", btn.dataset.id);
    if (!med) return;
    const nextStock = Math.max(0, Number(med.stock) + Number(btn.dataset.delta));
    S.update("medicines", med.id, { stock: nextStock });
    render();
  });

  document.getElementById("ph-add-btn").addEventListener("click", function () { modal.classList.add("open"); });
  document.getElementById("ph-close").addEventListener("click", function () { modal.classList.remove("open"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });

  document.getElementById("ph-form").addEventListener("submit", function (e) {
    e.preventDefault();
    S.insert("medicines", {
      name: document.getElementById("ph-name").value.trim(),
      stock: Math.max(0, Number(document.getElementById("ph-stock").value || 0)),
      expiry: document.getElementById("ph-expiry").value
    });
    e.target.reset();
    modal.classList.remove("open");
    window.MedCoreShell.showToast("Medicine added to inventory");
    render();
  });

  searchEl.addEventListener("input", render);
  filterEl.addEventListener("change", render);
  render();
})();
