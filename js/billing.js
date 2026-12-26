/**
 * Smart Clinic & Diagnostic Management System — Billing & Invoices Module
 * Create/edit invoices, auto-calculate totals, track payment statuses, CSV export,
 * and printable/PDF invoice dialog (using browser Print -> Save as PDF).
 */
(function () {
  "use strict";

  const { KEYS, get, getAll, set, findById, generateId, getDateISO, logActivity, formatCurrency, formatDate, exportCSV } = window.StorageService;
  const { escapeHtml, getInitials, debounce, getStatusBadgeClass, refreshIcons, toast, openModal, closeModal, confirmDialog, renderEmptyState } = window.UI;

  const state = { search: "", status: "All" };

  function getFiltered() {
    const q = state.search.trim().toLowerCase();
    return getAll(KEYS.invoices)
      .map((inv) => ({
        ...inv,
        patientName: findById(KEYS.patients, inv.patientId)?.fullName || "Unknown Patient"
      }))
      .filter((inv) => {
        const matchesSearch = !q || inv.id.toLowerCase().includes(q) || inv.patientName.toLowerCase().includes(q);
        const matchesStatus = state.status === "All" || inv.status === state.status;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function renderKPIs() {
    const grid = document.getElementById("billing-kpi-grid");
    if (!grid) return;

    const invoices = getAll(KEYS.invoices);
    const totalBilled = invoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const totalCollected = invoices.reduce((s, i) => s + (Number(i.paidAmount) || 0), 0);
    const pendingDue = Math.max(0, totalBilled - totalCollected);

    const cards = [
      { label: "Total Billed (Demo)", value: formatCurrency(totalBilled), icon: "receipt", tone: "navy", meta: `${invoices.length} invoices` },
      { label: "Total Collected", value: formatCurrency(totalCollected), icon: "circle-check", tone: "success", meta: "Received payments" },
      { label: "Outstanding Balance", value: formatCurrency(pendingDue), icon: "clock", tone: "warning", meta: `${invoices.filter((i) => i.status !== "Paid").length} unpaid / partial` }
    ];

    grid.innerHTML = cards.map((c) => `
      <article class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">${escapeHtml(c.label)}</div>
            <div class="kpi-value tabular-nums">${escapeHtml(c.value)}</div>
          </div>
          <div class="kpi-icon ${c.tone}"><i data-lucide="${c.icon}"></i></div>
        </div>
        <div class="kpi-footer"><span>${escapeHtml(c.meta)}</span></div>
      </article>
    `).join("");

    refreshIcons(grid);
  }

  function renderTable() {
    const tbody = document.getElementById("billing-table-body");
    const badge = document.getElementById("billing-count-badge");
    const info = document.getElementById("billing-footer-info");
    if (!tbody) return;

    const rows = getFiltered();
    if (badge) badge.textContent = `${rows.length} Invoice${rows.length === 1 ? "" : "s"}`;
    if (info) info.textContent = `Showing ${rows.length} invoice${rows.length === 1 ? "" : "s"}`;

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="10">${renderEmptyState({
        icon: "receipt",
        title: "No invoices found",
        text: "Adjust your filters or click Create Invoice to generate a new bill."
      })}</td></tr>`;
      refreshIcons(tbody);
      return;
    }

    tbody.innerHTML = rows.map((inv) => `
      <tr>
        <td class="tabular-nums fw-600">${escapeHtml(inv.id)}</td>
        <td>
          <div class="cell-user">
            <span class="avatar avatar-sm">${escapeHtml(getInitials(inv.patientName))}</span>
            <div>
              <div class="cell-title">${escapeHtml(inv.patientName)}</div>
              <div class="cell-sub">${escapeHtml(inv.patientId)}</div>
            </div>
          </div>
        </td>
        <td class="tabular-nums">${escapeHtml(formatDate(inv.date))}</td>
        <td class="tabular-nums">${escapeHtml(formatCurrency(inv.consultationFee))}</td>
        <td class="tabular-nums">${escapeHtml(formatCurrency(inv.labFee))}</td>
        <td class="tabular-nums">${escapeHtml(formatCurrency(inv.extraFee))}</td>
        <td class="tabular-nums fw-600">${escapeHtml(formatCurrency(inv.total))}</td>
        <td class="tabular-nums">${escapeHtml(formatCurrency(inv.paidAmount))}</td>
        <td><span class="badge ${getStatusBadgeClass(inv.status)}">${escapeHtml(inv.status)}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-inv-action="print" data-id="${escapeHtml(inv.id)}" title="Print / Download PDF">
              <i data-lucide="printer"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-inv-action="edit" data-id="${escapeHtml(inv.id)}" title="Edit / Record Payment">
              <i data-lucide="pencil"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-inv-action="delete" data-id="${escapeHtml(inv.id)}" title="Delete Invoice" style="color:var(--danger);">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    refreshIcons(tbody);
    tbody.querySelectorAll("[data-inv-action]").forEach((btn) => {
      const id = btn.dataset.id;
      btn.addEventListener("click", () => {
        if (btn.dataset.invAction === "print") openPrintInvoice(id);
        if (btn.dataset.invAction === "edit") openInvoiceForm(findById(KEYS.invoices, id));
        if (btn.dataset.invAction === "delete") deleteInvoice(id);
      });
    });
  }

  function openInvoiceForm(existing = null) {
    const isEdit = Boolean(existing);
    const patients = getAll(KEYS.patients);
    if (!patients.length) {
      toast("Add at least one patient before creating an invoice.", "warning", "Missing Patient");
      return;
    }

    const invId = isEdit ? existing.id : generateId(KEYS.invoices, "INV", 5001);
    const overlay = openModal({
      title: isEdit ? `Edit Invoice — ${existing.id}` : `Create Invoice — ${invId}`,
      size: "lg",
      bodyHtml: `
        <div class="detail-grid">
          <div>
            <label class="form-label" for="inv-id">Invoice Number</label>
            <input id="inv-id" class="form-control" value="${escapeHtml(invId)}" readonly />
          </div>
          <div>
            <label class="form-label" for="inv-patient">Patient *</label>
            <select id="inv-patient" class="form-select">
              ${patients.map((p) => `<option value="${escapeHtml(p.id)}" ${existing?.patientId === p.id ? "selected" : ""}>${escapeHtml(p.fullName)} (${escapeHtml(p.id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" for="inv-date">Invoice Date *</label>
            <input id="inv-date" type="date" class="form-control" value="${escapeHtml(existing?.date || getDateISO(0))}" />
          </div>
          <div>
            <label class="form-label" for="inv-status">Payment Status</label>
            <select id="inv-status" class="form-select">
              <option value="Paid" ${existing?.status === "Paid" ? "selected" : ""}>Paid</option>
              <option value="Partially Paid" ${existing?.status === "Partially Paid" ? "selected" : ""}>Partially Paid</option>
              <option value="Unpaid" ${existing?.status === "Unpaid" ? "selected" : ""}>Unpaid</option>
            </select>
          </div>
          <div>
            <label class="form-label" for="inv-consult">Consultation Charges (₹)</label>
            <input id="inv-consult" type="number" min="0" class="form-control" value="${escapeHtml(existing?.consultationFee ?? 600)}" />
          </div>
          <div>
            <label class="form-label" for="inv-lab">Diagnostic Test Charges (₹)</label>
            <input id="inv-lab" type="number" min="0" class="form-control" value="${escapeHtml(existing?.labFee ?? 0)}" />
          </div>
          <div>
            <label class="form-label" for="inv-extra">Additional Charges (₹)</label>
            <input id="inv-extra" type="number" min="0" class="form-control" value="${escapeHtml(existing?.extraFee ?? 0)}" />
          </div>
          <div>
            <label class="form-label" for="inv-paid">Amount Paid (₹)</label>
            <input id="inv-paid" type="number" min="0" class="form-control" value="${escapeHtml(existing?.paidAmount ?? 0)}" />
          </div>
        </div>
        <div class="detail-item" style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;">
          <span class="detail-label" style="margin:0;">Calculated Total</span>
          <span class="detail-value tabular-nums" id="inv-total-preview" style="font-size:1.25rem;color:var(--teal-600);">₹0</span>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="inv-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="inv-save"><i data-lucide="save"></i> ${isEdit ? "Update Invoice" : "Save Invoice"}</button>
      `
    });

    const cEl = overlay.querySelector("#inv-consult");
    const lEl = overlay.querySelector("#inv-lab");
    const eEl = overlay.querySelector("#inv-extra");
    const pEl = overlay.querySelector("#inv-paid");
    const sEl = overlay.querySelector("#inv-status");
    const totalPreview = overlay.querySelector("#inv-total-preview");

    const recalc = () => {
      const total = (Number(cEl.value) || 0) + (Number(lEl.value) || 0) + (Number(eEl.value) || 0);
      totalPreview.textContent = formatCurrency(total);
      return total;
    };

    [cEl, lEl, eEl].forEach((el) => el.addEventListener("input", recalc));
    sEl.addEventListener("change", () => {
      const total = recalc();
      if (sEl.value === "Paid") pEl.value = total;
      if (sEl.value === "Unpaid") pEl.value = 0;
    });
    recalc();

    overlay.querySelector("#inv-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#inv-save").addEventListener("click", () => {
      const patientId = overlay.querySelector("#inv-patient").value;
      const date = overlay.querySelector("#inv-date").value;
      const consultationFee = Math.max(0, Number(cEl.value) || 0);
      const labFee = Math.max(0, Number(lEl.value) || 0);
      const extraFee = Math.max(0, Number(eEl.value) || 0);
      const total = consultationFee + labFee + extraFee;
      const paidAmount = Math.min(total, Math.max(0, Number(pEl.value) || 0));
      let status = sEl.value;
      if (paidAmount >= total && total > 0) status = "Paid";
      else if (paidAmount > 0 && paidAmount < total) status = "Partially Paid";
      else status = "Unpaid";

      const list = getAll(KEYS.invoices);
      const record = { id: invId, patientId, date, consultationFee, labFee, extraFee, total, paidAmount, status };
      if (isEdit) {
        const idx = list.findIndex((i) => i.id === existing.id);
        if (idx !== -1) list[idx] = record;
        toast(`Invoice ${invId} updated (${status}).`, "success", "Invoice Updated");
      } else {
        list.unshift(record);
        logActivity(`Created invoice ${invId} (${formatCurrency(total)}) — ${status}.`, "receipt", "success");
        toast(`Invoice ${invId} created.`, "success", "Invoice Created");
      }

      set(KEYS.invoices, list);
      closeModal();
      renderKPIs();
      renderTable();
    });
  }

  function openPrintInvoice(id) {
    const inv = findById(KEYS.invoices, id);
    if (!inv) return;
    const patient = findById(KEYS.patients, inv.patientId);
    const settings = get(KEYS.settings, {});
    const balance = Math.max(0, inv.total - inv.paidAmount);

    const invoiceHtml = `
      <div id="printable-invoice" style="padding:20px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-subtle);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--border-color);padding-bottom:14px;margin-bottom:16px;">
          <div>
            <h3 style="font-size:1.15rem;">${escapeHtml(settings.clinicName || "MedCore Clinic & Diagnostics")}</h3>
            <p class="cell-sub">${escapeHtml(settings.address || "Demo Address")}</p>
            <p class="cell-sub">${escapeHtml(settings.phone || "")} · ${escapeHtml(settings.email || "")}</p>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700;font-size:1rem;">INVOICE</div>
            <div class="tabular-nums cell-sub">${escapeHtml(inv.id)}</div>
            <div class="cell-sub">${escapeHtml(formatDate(inv.date))}</div>
          </div>
        </div>
        <div class="detail-grid" style="margin-bottom:16px;">
          <div class="detail-item"><div class="detail-label">Billed To</div><div class="detail-value">${escapeHtml(patient?.fullName || inv.patientId)}</div><div class="cell-sub">${escapeHtml(patient?.phone || "")}</div></div>
          <div class="detail-item"><div class="detail-label">Payment Status</div><div class="detail-value">${escapeHtml(inv.status)}</div><div class="cell-sub">Demo Invoice Only</div></div>
        </div>
        <table class="data-table" style="margin-bottom:14px;">
          <thead><tr><th>Description</th><th style="text-align:right;">Amount (INR)</th></tr></thead>
          <tbody>
            <tr><td>Outpatient Consultation Fee</td><td style="text-align:right;" class="tabular-nums">${escapeHtml(formatCurrency(inv.consultationFee))}</td></tr>
            <tr><td>Diagnostic / Laboratory Charges</td><td style="text-align:right;" class="tabular-nums">${escapeHtml(formatCurrency(inv.labFee))}</td></tr>
            <tr><td>Additional Charges</td><td style="text-align:right;" class="tabular-nums">${escapeHtml(formatCurrency(inv.extraFee))}</td></tr>
            <tr><td><strong>Total Amount</strong></td><td style="text-align:right;" class="tabular-nums"><strong>${escapeHtml(formatCurrency(inv.total))}</strong></td></tr>
            <tr><td>Amount Paid</td><td style="text-align:right;" class="tabular-nums">${escapeHtml(formatCurrency(inv.paidAmount))}</td></tr>
            <tr><td><strong>Balance Due</strong></td><td style="text-align:right;" class="tabular-nums"><strong>${escapeHtml(formatCurrency(balance))}</strong></td></tr>
          </tbody>
        </table>
        <p class="cell-sub" style="text-align:center;">Fictional demonstration invoice generated for portfolio review. Use Print → Save as PDF to download.</p>
      </div>
    `;

    const overlay = openModal({
      title: `Invoice Preview — ${inv.id}`,
      size: "lg",
      bodyHtml: invoiceHtml,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="inv-print-close">Close</button>
        <button type="button" class="btn btn-primary" id="inv-print-btn"><i data-lucide="printer"></i> Print / Save as PDF</button>
      `
    });

    overlay.querySelector("#inv-print-close").addEventListener("click", closeModal);
    overlay.querySelector("#inv-print-btn").addEventListener("click", () => {
      const content = overlay.querySelector("#printable-invoice").innerHTML;
      const win = window.open("", "_blank", "width=850,height=700");
      win.document.write(`<!DOCTYPE html><html><head><title>Invoice ${escapeHtml(inv.id)}</title><style>body{font-family:Inter,system-ui,sans-serif;padding:34px;color:#0f172a;} .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0;} .detail-item{padding:10px;border:1px solid #e2e8f0;border-radius:8px;} .detail-label{font-size:11px;text-transform:uppercase;color:#64748b;margin-bottom:4px;} .detail-value{font-size:14px;font-weight:600;} table{width:100%;border-collapse:collapse;margin-top:12px;} th,td{padding:10px;border-bottom:1px solid #e2e8f0;text-align:left;font-size:14px;} .cell-sub{font-size:12px;color:#64748b;margin:2px 0;}</style></head><body>${content}</body></html>`);
      win.document.close();
      win.focus();
      win.print();
    });
  }

  function deleteInvoice(id) {
    confirmDialog({
      title: `Delete invoice ${id}?`,
      message: "This permanently removes the demo invoice from LocalStorage.",
      confirmText: "Delete Invoice",
      variant: "danger",
      onConfirm: () => {
        set(KEYS.invoices, getAll(KEYS.invoices).filter((i) => i.id !== id));
        toast(`Deleted ${id}.`, "info", "Invoice Deleted");
        renderKPIs();
        renderTable();
      }
    });
  }

  function bindEvents() {
    document.getElementById("new-invoice-btn")?.addEventListener("click", () => openInvoiceForm(null));

    const search = document.getElementById("billing-search-input");
    if (search) {
      const deb = debounce((val) => { state.search = val; renderTable(); }, 150);
      search.addEventListener("input", (e) => deb(e.target.value));
    }

    document.getElementById("billing-status-filter")?.addEventListener("change", (e) => {
      state.status = e.target.value;
      renderTable();
    });

    document.getElementById("export-billing-csv")?.addEventListener("click", () => {
      const rows = getFiltered().map((inv) => [
        inv.id, inv.patientName, inv.date, inv.consultationFee, inv.labFee, inv.extraFee, inv.total, inv.paidAmount, inv.status
      ]);
      exportCSV(
        `medcore-invoices-demo-${getDateISO(0)}.csv`,
        ["Invoice ID", "Patient", "Date", "Consultation", "Lab Fee", "Extra", "Total", "Paid", "Status"],
        rows
      );
      toast("Exported invoices CSV.", "success", "CSV Exported");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderKPIs();
    renderTable();
    bindEvents();
  });
})();