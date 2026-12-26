/**
 * Smart Clinic & Diagnostic Management System — Reports & Analytics Module
 * Theme-aware Chart.js visualizations with 6M / 12M toggle and CSV report export.
 */
(function () {
  "use strict";

  const { KEYS, get, getAll, findById, getDateISO, formatCurrency, exportCSV } = window.StorageService;
  const { toast } = window.UI;

  let activeRange = 6;
  let charts = {};

  function getPalette() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      text: isDark ? "#94a3b8" : "#64748b",
      grid: isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)",
      tooltipBg: isDark ? "#0f172a" : "#0b1f3a",
      teal: isDark ? "#2dd4bf" : "#0d9488",
      tealFill: isDark ? "rgba(45,212,191,0.18)" : "rgba(13,148,136,0.14)",
      navy: isDark ? "#60a5fa" : "#112c50",
      amber: isDark ? "#fbbf24" : "#d97706",
      danger: isDark ? "#f87171" : "#dc2626",
      purple: isDark ? "#a78bfa" : "#7c3aed"
    };
  }

  function destroyCharts() {
    Object.keys(charts).forEach((k) => { if (charts[k]) { charts[k].destroy(); charts[k] = null; } });
  }

  function renderCharts() {
    if (typeof window.Chart === "undefined") return;
    const analytics = get(KEYS.analytics);
    if (!analytics) return;

    destroyCharts();
    const p = getPalette();
    const start = Math.max(0, analytics.labels.length - activeRange);
    const labels = analytics.labels.slice(start);

    const common = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", align: "end", labels: { color: p.text, usePointStyle: true, boxWidth: 10 } },
        tooltip: { backgroundColor: p.tooltipBg, padding: 10, cornerRadius: 8 }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: p.text }, border: { display: false } },
        y: { beginAtZero: true, grid: { color: p.grid }, ticks: { color: p.text }, border: { display: false } }
      }
    };

    // 1. Patient Registrations
    const patCtx = document.getElementById("repPatientsChart")?.getContext("2d");
    if (patCtx) {
      charts.patients = new window.Chart(patCtx, {
        type: "line",
        data: {
          labels,
          datasets: [{
            label: "Registrations",
            data: analytics.patientRegistrations.slice(start),
            borderColor: p.teal,
            backgroundColor: p.tealFill,
            fill: true,
            tension: 0.36,
            borderWidth: 2.5
          }]
        },
        options: common
      });
    }

    // 2. Lab Orders by Category (Doughnut)
    const labCounts = {};
    getAll(KEYS.labOrders).forEach((o) => {
      const test = findById(KEYS.labTests, o.testId);
      const cat = test?.category || "Other";
      labCounts[cat] = (labCounts[cat] || 0) + 1;
    });
    const labCtx = document.getElementById("repLabChart")?.getContext("2d");
    if (labCtx) {
      charts.lab = new window.Chart(labCtx, {
        type: "doughnut",
        data: {
          labels: Object.keys(labCounts),
          datasets: [{
            data: Object.values(labCounts),
            backgroundColor: [p.teal, p.navy, p.amber, p.purple, p.danger],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: "bottom", labels: { color: p.text, usePointStyle: true, padding: 14 } },
            tooltip: { backgroundColor: p.tooltipBg, padding: 10, cornerRadius: 8 }
          }
        }
      });
    }

    // 3. Revenue
    const revCtx = document.getElementById("repRevenueChart")?.getContext("2d");
    if (revCtx) {
      charts.revenue = new window.Chart(revCtx, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Revenue (INR)",
            data: analytics.revenue.slice(start),
            backgroundColor: p.navy,
            hoverBackgroundColor: p.teal,
            borderRadius: 6
          }]
        },
        options: {
          ...common,
          plugins: {
            ...common.plugins,
            tooltip: {
              ...common.plugins.tooltip,
              callbacks: { label: (ctx) => ` ${formatCurrency(ctx.parsed.y)}` }
            }
          },
          scales: {
            ...common.scales,
            y: { ...common.scales.y, ticks: { color: p.text, callback: (v) => `₹${(v / 1000).toFixed(0)}k` } }
          }
        }
      });
    }

    // 4. Appointment Statuses (Live Pie/Bar)
    const statusMap = { Scheduled: 0, Pending: 0, Completed: 0, Cancelled: 0 };
    getAll(KEYS.appointments).forEach((a) => {
      statusMap[a.status] = (statusMap[a.status] || 0) + 1;
    });
    const apptCtx = document.getElementById("repApptChart")?.getContext("2d");
    if (apptCtx) {
      charts.appts = new window.Chart(apptCtx, {
        type: "bar",
        data: {
          labels: Object.keys(statusMap),
          datasets: [{
            label: "Appointments",
            data: Object.values(statusMap),
            backgroundColor: [p.navy, p.amber, p.teal, p.danger],
            borderRadius: 6
          }]
        },
        options: common
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderCharts();

    document.querySelectorAll("[data-report-range]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRange = Number(btn.dataset.reportRange) || 6;
        document.querySelectorAll("[data-report-range]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderCharts();
      });
    });

    document.getElementById("export-report-csv")?.addEventListener("click", () => {
      const a = get(KEYS.analytics);
      const start = Math.max(0, a.labels.length - activeRange);
      const rows = a.labels.slice(start).map((label, idx) => [
        label,
        a.patientRegistrations[start + idx],
        a.appointmentsCompleted[start + idx],
        a.appointmentsScheduled[start + idx],
        a.appointmentsCancelled[start + idx],
        a.revenue[start + idx]
      ]);
      exportCSV(
        `medcore-analytics-${activeRange}m-${getDateISO(0)}.csv`,
        ["Month", "Patient Registrations", "Completed Appts", "Scheduled Appts", "Cancelled Appts", "Revenue (INR)"],
        rows
      );
      toast(`Exported ${activeRange}-month analytics CSV.`, "success", "Report Exported");
    });

    window.addEventListener("scms:themechange", renderCharts);
  });
})();