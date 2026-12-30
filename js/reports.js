(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "reports",
    title: "Reports",
    subtitle: "Daily patient volume & clinic revenue analytics",
    allowedRoles: ["admin"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const patients = S.getAll("patients");
  const appts = S.getAll("appointments");
  const invs = S.getAll("invoices");

  const paidSum = invs.filter(function (i) { return i.paid; }).reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);
  const unpaidSum = invs.filter(function (i) { return !i.paid; }).reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);

  document.getElementById("r-patients").textContent = patients.length;
  document.getElementById("r-appts").textContent = appts.length;
  document.getElementById("r-paid").textContent = "₹" + paidSum.toLocaleString("en-IN");
  document.getElementById("r-unpaid").textContent = "₹" + unpaidSum.toLocaleString("en-IN");

  // Group appointments by date
  const byDate = {};
  appts.forEach(function (a) { byDate[a.visit_date] = (byDate[a.visit_date] || 0) + 1; });
  const labels = Object.keys(byDate).sort();
  const counts = labels.map(function (k) { return byDate[k]; });

  new Chart(document.getElementById("chart-daily"), {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{ label: "Appointments", data: counts, backgroundColor: "#19C3B1", borderRadius: 8 }]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: "#93B4C4" } } },
      scales: {
        x: { ticks: { color: "#93B4C4" }, grid: { color: "rgba(234,246,246,0.06)" } },
        y: { beginAtZero: true, ticks: { stepSize: 1, color: "#93B4C4" }, grid: { color: "rgba(234,246,246,0.06)" } }
      }
    }
  });

  new Chart(document.getElementById("chart-revenue"), {
    type: "doughnut",
    data: {
      labels: ["Paid Revenue (₹)", "Pending Unpaid (₹)"],
      datasets: [{ data: [paidSum, unpaidSum], backgroundColor: ["#19C3B1", "#FF6B5E"], borderWidth: 0 }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "bottom", labels: { color: "#93B4C4" } } }
    }
  });
})();
