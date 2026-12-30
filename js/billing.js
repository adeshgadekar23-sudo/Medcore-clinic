(function () {
  "use strict";

  const staff = window.MedCoreShell.initShell({
    pageKey: "billing",
    title: "Billing",
    subtitle: "Invoices, paid/unpaid status & printable receipts",
    allowedRoles: ["admin", "reception"]
  });
  if (!staff) return;

  const S = window.MedCoreStore;
  const tbody = document.getElementById("b-tbody");
  const modal = document.getElementById("b-modal");
  const receiptModal = document.getElementById("b-receipt-modal");

  function fmtINR(v) { return "₹" + Number(v || 0).toLocaleString("en-IN"); }

  function loadAppts() {
    const patients = S.getAll("patients");
    const doctors = S.getAll("doctors");
    const sel = document.getElementById("b-appt");
    sel.innerHTML = S.getAll("appointments").map(function (a) {
      const p = patients.find(function (x) { return String(x.id) === String(a.patient_id); });
      const d = doctors.find(function (x) { return String(x.id) === String(a.doctor_id); });
      return '<option value="' + a.id + '" data-fee="' + (d ? d.fee : 500) + '">' + a.visit_date + " • #" + a.token + " " + (p ? p.name : "") + " (" + (d ? d.name : "") + ")</option>";
    }).join("");
    const opt = sel.selectedOptions[0];
    if (opt) document.getElementById("b-amount").value = opt.dataset.fee || 500;
  }

  function render() {
    const invs = S.getAll("invoices").slice().reverse();
    const appts = S.getAll("appointments");
    const patients = S.getAll("patients");
    const doctors = S.getAll("doctors");

    const total = invs.reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);
    const paid = invs.filter(function (i) { return i.paid; }).reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);
    document.getElementById("b-kpi-total").textContent = fmtINR(total);
    document.getElementById("b-kpi-paid").textContent = fmtINR(paid);
    document.getElementById("b-kpi-unpaid").textContent = fmtINR(total - paid);

    tbody.innerHTML = invs.map(function (inv) {
      const a = appts.find(function (x) { return String(x.id) === String(inv.appointment_id); });
      const p = a ? patients.find(function (x) { return String(x.id) === String(a.patient_id); }) : null;
      const d = a ? doctors.find(function (x) { return String(x.id) === String(a.doctor_id); }) : null;
      return (
        "<tr>" +
          '<td><span class="mc-badge mc-badge-teal">INV-' + String(inv.id).padStart(4, "0") + "</span></td>" +
          "<td><strong>" + (p ? p.name : "—") + "</strong><div style='font-size:0.78rem;color:var(--text-muted);'>" + (d ? d.name : "") + "</div></td>" +
          "<td>" + (a ? a.visit_date : (inv.created_at || "—")) + "</td>" +
          '<td style="font-weight:700;">' + fmtINR(inv.amount) + "</td>" +
          '<td><span class="mc-badge ' + (inv.paid ? "mc-badge-teal" : "mc-badge-coral") + '">' + (inv.paid ? "Paid" : "Unpaid") + "</span></td>" +
          '<td style="display:flex;gap:6px;">' +
            '<button class="mc-btn ' + (inv.paid ? "" : "mc-btn-primary") + '" data-toggle="' + inv.id + '">' + (inv.paid ? "Mark Unpaid" : "Mark Paid") + "</button>" +
            '<button class="mc-btn" data-receipt="' + inv.id + '">Receipt</button>' +
          "</td>" +
        "</tr>"
      );
    }).join("");
  }

  tbody.addEventListener("click", function (e) {
    const tBtn = e.target.closest("button[data-toggle]");
    const rBtn = e.target.closest("button[data-receipt]");
    if (tBtn) {
      const inv = S.getById("invoices", tBtn.dataset.toggle);
      S.update("invoices", inv.id, { paid: !inv.paid });
      window.MedCoreShell.showToast("Invoice marked as " + (!inv.paid ? "Paid" : "Unpaid"));
      render();
    } else if (rBtn) {
      const inv = S.getById("invoices", rBtn.dataset.receipt);
      const a = S.getById("appointments", inv.appointment_id);
      const p = a ? S.getById("patients", a.patient_id) : null;
      const d = a ? S.getById("doctors", a.doctor_id) : null;
      document.getElementById("b-receipt-body").innerHTML =
        '<div style="border-bottom:1px solid var(--border-subtle);padding-bottom:10px;margin-bottom:12px;">' +
          '<strong style="font-size:1.15rem;color:var(--teal);">MEDCORE CLINIC RECEIPT</strong>' +
          '<div style="font-size:0.82rem;color:var(--text-muted);">INV-' + String(inv.id).padStart(4, "0") + " • " + (a ? a.visit_date : S.todayIST(0)) + "</div>" +
        "</div>" +
        "<p><strong>Patient:</strong> " + (p ? p.name : "—") + "</p>" +
        "<p><strong>Doctor:</strong> " + (d ? d.name : "—") + "</p>" +
        "<p><strong>Amount:</strong> " + fmtINR(inv.amount) + "</p>" +
        "<p><strong>Status:</strong> " + (inv.paid ? "PAID" : "UNPAID") + "</p>";
      receiptModal.classList.add("open");
    }
  });

  document.getElementById("b-appt").addEventListener("change", function () {
    const opt = this.selectedOptions[0];
    if (opt) document.getElementById("b-amount").value = opt.dataset.fee || 500;
  });
  document.getElementById("b-add-btn").addEventListener("click", function () { loadAppts(); modal.classList.add("open"); });
  document.getElementById("b-close").addEventListener("click", function () { modal.classList.remove("open"); });
  document.getElementById("b-receipt-close").addEventListener("click", function () { receiptModal.classList.remove("open"); });
  document.getElementById("b-receipt-print").addEventListener("click", function () { window.print(); });
  document.getElementById("b-form").addEventListener("submit", function (e) {
    e.preventDefault();
    S.insert("invoices", {
      appointment_id: Number(document.getElementById("b-appt").value),
      amount: Number(document.getElementById("b-amount").value || 0),
      paid: document.getElementById("b-paid").value === "true",
      created_at: S.todayIST(0)
    });
    modal.classList.remove("open");
    window.MedCoreShell.showToast("Invoice created");
    render();
  });

  render();
})();
