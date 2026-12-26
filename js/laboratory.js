/**
 * Smart Clinic & Diagnostic Management System — Laboratory Management Module
 * Manages diagnostic test catalog, patient test registrations, sample collection,
 * processing workflow, fictional demo result entry, printable report view & CSV export.
 */
(function () {
  "use strict";

  const { KEYS, get, getAll, set, findById, generateId, getDateISO, logActivity, formatCurrency, formatDate, exportCSV } = window.StorageService;
  const { escapeHtml, getInitials, debounce, getStatusBadgeClass, refreshIcons, toast, openModal, closeModal, confirmDialog, renderEmptyState, syncSidebarBadges } = window.UI;

  const PAGE_SIZE = 7;

  const state = {
    tab: "orders",
    orderSearch: "",
    orderStatus: "All",
    sampleStatus: "All",
    page: 1,
    catalogSearch: "",
    catalogCategory: "All"
  };

  /* ---------- Enriched Orders ---------- */
  function getFilteredOrders() {
    const q = state.orderSearch.trim().toLowerCase();
    return getAll(KEYS.labOrders)
      .map((o) => {
        const patient = findById(KEYS.patients, o.patientId);
        const test = findById(KEYS.labTests, o.testId);
        return {
          ...o,
          patientName: patient?.fullName || "Unknown Patient",
          testName: test?.name || o.testId,
          testCategory: test?.category || "—",
          testPrice: test?.price || 0
        };
      })
      .filter((o) => {
        const matchesSearch =
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.patientName.toLowerCase().includes(q) ||
          o.testName.toLowerCase().includes(q);
        const matchesStatus = state.orderStatus === "All" || o.status === state.orderStatus;
        const matchesSample = state.sampleStatus === "All" || o.sampleStatus === state.sampleStatus;
        return matchesSearch && matchesStatus && matchesSample;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function renderOrders() {
    const tbody = document.getElementById("lab-orders-body");
    const countEl = document.getElementById("lab-order-count");
    const infoEl = document.getElementById("lab-orders-info");
    const pagEl = document.getElementById("lab-orders-pagination");
    if (!tbody) return;

    const filtered = getFilteredOrders();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    const start = (state.page - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE);

    if (countEl) countEl.textContent = `${filtered.length} Order${filtered.length === 1 ? "" : "s"}`;

    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="8">${renderEmptyState({
        icon: "flask-conical",
        title: "No lab orders found",
        text: "Adjust your filters or click Register Test Order to create a new diagnostic order."
      })}</td></tr>`;
      if (infoEl) infoEl.textContent = "Showing 0 of 0 orders";
      if (pagEl) pagEl.innerHTML = "";
      refreshIcons(tbody);
      return;
    }

    tbody.innerHTML = items.map((o) => `
      <tr>
        <td class="tabular-nums fw-600">${escapeHtml(o.id)}</td>
        <td>
          <div class="cell-user">
            <span class="avatar avatar-sm">${escapeHtml(getInitials(o.patientName))}</span>
            <div>
              <div class="cell-title">${escapeHtml(o.patientName)}</div>
              <div class="cell-sub">${escapeHtml(o.patientId)}</div>
            </div>
          </div>
        </td>
        <td>
          <div class="cell-title">${escapeHtml(o.testName)}</div>
          <div class="cell-sub">${escapeHtml(o.testCategory)} · ${escapeHtml(formatCurrency(o.testPrice))}</div>
        </td>
        <td class="tabular-nums">${escapeHtml(formatDate(o.date))}</td>
        <td><span class="badge ${getStatusBadgeClass(o.sampleStatus)}">${escapeHtml(o.sampleStatus)}</span></td>
        <td><span class="badge ${getStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
        <td style="max-width:190px;font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(o.resultSummary || "—")}</td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-order-action="result" data-id="${escapeHtml(o.id)}" title="Update Status / Enter Demo Result">
              <i data-lucide="clipboard-edit"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-order-action="report" data-id="${escapeHtml(o.id)}" title="View / Print Demo Report">
              <i data-lucide="printer"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-order-action="delete" data-id="${escapeHtml(o.id)}" title="Delete Order" style="color:var(--danger);">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    if (infoEl) infoEl.textContent = `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} orders`;
    renderPagination(pagEl, totalPages);
    refreshIcons(tbody);

    tbody.querySelectorAll("[data-order-action]").forEach((btn) => {
      const id = btn.dataset.id;
      btn.addEventListener("click", () => {
        if (btn.dataset.orderAction === "result") openResultModal(id);
        if (btn.dataset.orderAction === "report") openReportModal(id);
        if (btn.dataset.orderAction === "delete") deleteOrder(id);
      });
    });
  }

  function renderPagination(container, totalPages) {
    if (!container) return;
    if (totalPages <= 1) { container.innerHTML = ""; return; }
    let html = `<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>Prev</button>`;
    for (let i = 1; i <= totalPages; i++) {
      html += `<button type="button" class="page-btn ${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    html += `<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page === totalPages ? "disabled" : ""}>Next</button>`;
    container.innerHTML = html;
    container.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = Number(btn.dataset.page);
        if (next >= 1 && next <= totalPages) { state.page = next; renderOrders(); }
      });
    });
  }

  /* ---------- Test Catalog ---------- */
  function populateCategoryFilter() {
    const select = document.getElementById("catalog-category-filter");
    if (!select) return;
    const cats = [...new Set(getAll(KEYS.labTests).map((t) => t.category))].sort();
    select.innerHTML = `<option value="All">All Categories</option>` +
      cats.map((c) => `<option value="${escapeHtml(c)}" ${state.catalogCategory === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("");
  }

  function getFilteredCatalog() {
    const q = state.catalogSearch.trim().toLowerCase();
    return getAll(KEYS.labTests).filter((t) => {
      const matchesSearch = !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
      const matchesCat = state.catalogCategory === "All" || t.category === state.catalogCategory;
      return matchesSearch && matchesCat;
    });
  }

  function renderCatalog() {
    const tbody = document.getElementById("lab-catalog-body");
    const countEl = document.getElementById("catalog-count");
    if (!tbody) return;

    const tests = getFilteredCatalog();
    if (countEl) countEl.textContent = `${tests.length} Test${tests.length === 1 ? "" : "s"}`;

    if (!tests.length) {
      tbody.innerHTML = `<tr><td colspan="7">${renderEmptyState({
        icon: "test-tube-2",
        title: "No diagnostic tests found",
        text: "Click Add Diagnostic Test to expand your lab catalog."
      })}</td></tr>`;
      refreshIcons(tbody);
      return;
    }

    tbody.innerHTML = tests.map((t) => `
      <tr>
        <td class="tabular-nums fw-600">${escapeHtml(t.id)}</td>
        <td class="cell-title">${escapeHtml(t.name)}</td>
        <td><span class="badge badge-info badge-no-dot">${escapeHtml(t.category)}</span></td>
        <td>${escapeHtml(t.sampleType)}</td>
        <td>${escapeHtml(t.turnaround)}</td>
        <td class="tabular-nums fw-600">${escapeHtml(formatCurrency(t.price))}</td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-test-action="edit" data-id="${escapeHtml(t.id)}" title="Edit Test">
              <i data-lucide="pencil"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-test-action="delete" data-id="${escapeHtml(t.id)}" title="Delete Test" style="color:var(--danger);">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    refreshIcons(tbody);
    tbody.querySelectorAll("[data-test-action]").forEach((btn) => {
      const id = btn.dataset.id;
      btn.addEventListener("click", () => {
        if (btn.dataset.testAction === "edit") openTestForm(findById(KEYS.labTests, id));
        if (btn.dataset.testAction === "delete") deleteTest(id);
      });
    });
  }

  /* ---------- Modals: Register Order, Result Entry, Printable Report, Test Form ---------- */
  function openRegisterOrderModal() {
    const patients = getAll(KEYS.patients);
    const tests = getAll(KEYS.labTests);
    if (!patients.length || !tests.length) {
      toast("Ensure at least one patient and one diagnostic test exist first.", "warning", "Missing Data");
      return;
    }

    const orderId = generateId(KEYS.labOrders, "LAB", 3001);
    const overlay = openModal({
      title: `Register Lab Test Order — ${orderId}`,
      bodyHtml: `
        <div style="display:grid;gap:14px;">
          <div>
            <label class="form-label" for="lo-patient">Select Patient *</label>
            <select id="lo-patient" class="form-select">
              ${patients.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.fullName)} (${escapeHtml(p.id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" for="lo-test">Diagnostic Test *</label>
            <select id="lo-test" class="form-select">
              ${tests.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} — ${escapeHtml(formatCurrency(t.price))}</option>`).join("")}
            </select>
          </div>
          <div class="detail-grid">
            <div>
              <label class="form-label" for="lo-date">Order Date *</label>
              <input id="lo-date" type="date" class="form-control" value="${getDateISO(0)}" />
            </div>
            <div>
              <label class="form-label" for="lo-sample">Sample Status</label>
              <select id="lo-sample" class="form-select">
                <option value="Pending">Pending</option>
                <option value="Collected">Collected</option>
              </select>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="lo-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="lo-save"><i data-lucide="save"></i> Register Order</button>
      `
    });

    overlay.querySelector("#lo-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#lo-save").addEventListener("click", () => {
      const patientId = overlay.querySelector("#lo-patient").value;
      const testId = overlay.querySelector("#lo-test").value;
      const date = overlay.querySelector("#lo-date").value;
      const sampleStatus = overlay.querySelector("#lo-sample").value;
      if (!patientId || !testId || !date) {
        toast("Please fill in all required fields.", "warning", "Validation Error");
        return;
      }

      const list = getAll(KEYS.labOrders);
      list.unshift({
        id: orderId,
        patientId,
        testId,
        date,
        sampleStatus,
        status: sampleStatus === "Collected" ? "Processing" : "Pending",
        resultSummary: sampleStatus === "Collected" ? "Analyzer queue (Demo)" : "Awaiting sample (Demo)"
      });
      set(KEYS.labOrders, list);
      const patient = findById(KEYS.patients, patientId);
      const test = findById(KEYS.labTests, testId);
      logActivity(`Registered ${test?.name || testId} (${orderId}) for ${patient?.fullName || patientId}.`, "flask-conical", "teal");
      toast(`Lab order ${orderId} registered.`, "success", "Order Created");
      closeModal();
      syncSidebarBadges();
      renderOrders();
    });
  }

  function openResultModal(id) {
    const o = findById(KEYS.labOrders, id);
    if (!o) return;
    const patient = findById(KEYS.patients, o.patientId);
    const test = findById(KEYS.labTests, o.testId);

    const overlay = openModal({
      title: `Update Lab Order — ${o.id}`,
      bodyHtml: `
        <div class="detail-item" style="margin-bottom:14px;">
          <div class="detail-label">Patient &amp; Test</div>
          <div class="detail-value">${escapeHtml(patient?.fullName || o.patientId)} · ${escapeHtml(test?.name || o.testId)}</div>
        </div>
        <div style="display:grid;gap:14px;">
          <div class="detail-grid">
            <div>
              <label class="form-label" for="lr-sample">Sample Collection</label>
              <select id="lr-sample" class="form-select">
                <option value="Pending" ${o.sampleStatus === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Collected" ${o.sampleStatus === "Collected" ? "selected" : ""}>Collected</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="lr-status">Processing Status</label>
              <select id="lr-status" class="form-select">
                <option value="Pending" ${o.status === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Processing" ${o.status === "Processing" ? "selected" : ""}>Processing</option>
                <option value="Completed" ${o.status === "Completed" ? "selected" : ""}>Completed</option>
              </select>
            </div>
          </div>
          <div>
            <label class="form-label" for="lr-result">Result Summary (Fictional Demo Only)</label>
            <textarea id="lr-result" rows="3" class="form-control" placeholder="e.g. Within demo reference range (Fictional)">${escapeHtml(o.resultSummary || "")}</textarea>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="lr-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="lr-save"><i data-lucide="save"></i> Save Result</button>
      `
    });

    overlay.querySelector("#lr-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#lr-save").addEventListener("click", () => {
      const sampleStatus = overlay.querySelector("#lr-sample").value;
      const status = overlay.querySelector("#lr-status").value;
      const resultSummary = overlay.querySelector("#lr-result").value.trim() || "Pending entry (Demo)";

      const updated = getAll(KEYS.labOrders).map((item) =>
        item.id === id ? { ...item, sampleStatus, status, resultSummary } : item
      );
      set(KEYS.labOrders, updated);
      logActivity(`Updated lab order ${id} status to ${status}.`, "circle-check", status === "Completed" ? "success" : "info");
      toast(`Lab order ${id} updated.`, "success", "Order Updated");
      closeModal();
      syncSidebarBadges();
      renderOrders();
    });
  }

  function openReportModal(id) {
    const o = findById(KEYS.labOrders, id);
    if (!o) return;
    const patient = findById(KEYS.patients, o.patientId);
    const test = findById(KEYS.labTests, o.testId);
    const settings = get(KEYS.settings, {});

    const reportHtml = `
      <div id="printable-lab-report" style="padding:18px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-subtle);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:1px solid var(--border-color);padding-bottom:12px;margin-bottom:14px;">
          <div>
            <h3 style="font-size:1.1rem;">${escapeHtml(settings.clinicName || "MedCore Clinic & Diagnostics")}</h3>
            <p class="cell-sub">${escapeHtml(settings.address || "Demo Address")}</p>
          </div>
          <span class="badge badge-warning badge-no-dot">FICTIONAL DEMO REPORT</span>
        </div>
        <div class="detail-grid" style="margin-bottom:14px;">
          <div class="detail-item"><div class="detail-label">Order ID</div><div class="detail-value tabular-nums">${escapeHtml(o.id)}</div></div>
          <div class="detail-item"><div class="detail-label">Report Date</div><div class="detail-value tabular-nums">${escapeHtml(formatDate(o.date))}</div></div>
          <div class="detail-item"><div class="detail-label">Patient Name</div><div class="detail-value">${escapeHtml(patient?.fullName || o.patientId)} (${escapeHtml(o.patientId)})</div></div>
          <div class="detail-item"><div class="detail-label">Blood Group</div><div class="detail-value">${escapeHtml(patient?.bloodGroup || "—")}</div></div>
        </div>
        <div class="detail-item" style="margin-bottom:14px;">
          <div class="detail-label">Diagnostic Test (${escapeHtml(test?.category || "Lab")})</div>
          <div class="detail-value">${escapeHtml(test?.name || o.testId)} · Sample: ${escapeHtml(test?.sampleType || "—")}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Result Summary (Fictional Demo Data)</div>
          <div class="detail-value" style="margin-top:4px;font-weight:500;">${escapeHtml(o.resultSummary)}</div>
        </div>
        <p class="cell-sub" style="margin-top:14px;text-align:center;">Status: <strong>${escapeHtml(o.status)}</strong> · Generated solely for frontend demonstration. Not a real medical report.</p>
      </div>
    `;

    const overlay = openModal({
      title: `Diagnostic Report — ${o.id}`,
      size: "lg",
      bodyHtml: reportHtml,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rep-close">Close</button>
        <button type="button" class="btn btn-primary" id="rep-print"><i data-lucide="printer"></i> Print Report</button>
      `
    });

    overlay.querySelector("#rep-close").addEventListener("click", closeModal);
    overlay.querySelector("#rep-print").addEventListener("click", () => {
      const content = overlay.querySelector("#printable-lab-report").innerHTML;
      const win = window.open("", "_blank", "width=820,height=650");
      win.document.write(`<!DOCTYPE html><html><head><title>Lab Report ${escapeHtml(o.id)}</title><style>body{font-family:Inter,system-ui,sans-serif;padding:32px;color:#0f172a;} .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0;} .detail-item{padding:10px;border:1px solid #e2e8f0;border-radius:8px;} .detail-label{font-size:11px;text-transform:uppercase;color:#64748b;margin-bottom:4px;} .detail-value{font-size:14px;font-weight:600;} .badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:700;}</style></head><body>${content}</body></html>`);
      win.document.close();
      win.focus();
      win.print();
    });
  }

  function openTestForm(existing = null) {
    const isEdit = Boolean(existing);
    const testId = isEdit ? existing.id : generateId(KEYS.labTests, "TST", 1);

    const overlay = openModal({
      title: isEdit ? `Edit Test — ${existing.id}` : "Add Diagnostic Test",
      bodyHtml: `
        <div style="display:grid;gap:14px;">
          <div class="detail-grid">
            <div>
              <label class="form-label" for="t-id">Test ID</label>
              <input id="t-id" class="form-control" value="${escapeHtml(testId)}" readonly />
            </div>
            <div>
              <label class="form-label" for="t-price">Price (₹) *</label>
              <input id="t-price" type="number" min="0" class="form-control" value="${escapeHtml(existing?.price ?? "")}" placeholder="e.g. 500" />
            </div>
          </div>
          <div>
            <label class="form-label" for="t-name">Test Name *</label>
            <input id="t-name" class="form-control" value="${escapeHtml(existing?.name || "")}" placeholder="e.g. Lipid Profile" />
          </div>
          <div class="detail-grid">
            <div>
              <label class="form-label" for="t-cat">Category *</label>
              <input id="t-cat" class="form-control" value="${escapeHtml(existing?.category || "")}" placeholder="e.g. Biochemistry" />
            </div>
            <div>
              <label class="form-label" for="t-sample">Sample Type *</label>
              <input id="t-sample" class="form-control" value="${escapeHtml(existing?.sampleType || "")}" placeholder="e.g. Serum" />
            </div>
          </div>
          <div>
            <label class="form-label" for="t-turnaround">Turnaround Time *</label>
            <input id="t-turnaround" class="form-control" value="${escapeHtml(existing?.turnaround || "")}" placeholder="e.g. 12 hrs" />
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="t-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="t-save"><i data-lucide="save"></i> ${isEdit ? "Save Changes" : "Add Test"}</button>
      `
    });

    overlay.querySelector("#t-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#t-save").addEventListener("click", () => {
      const name = overlay.querySelector("#t-name").value.trim();
      const category = overlay.querySelector("#t-cat").value.trim();
      const sampleType = overlay.querySelector("#t-sample").value.trim();
      const turnaround = overlay.querySelector("#t-turnaround").value.trim();
      const price = Number(overlay.querySelector("#t-price").value);

      if (!name || !category || !sampleType || !turnaround || Number.isNaN(price) || price < 0) {
        toast("Please complete all required (*) fields with a valid price.", "warning", "Validation Error");
        return;
      }

      const list = getAll(KEYS.labTests);
      const record = { id: testId, name, category, sampleType, turnaround, price };
      if (isEdit) {
        const idx = list.findIndex((t) => t.id === existing.id);
        if (idx !== -1) list[idx] = record;
        toast(`Updated ${name}.`, "success", "Test Updated");
      } else {
        list.push(record);
        toast(`Added ${name} to test catalog.`, "success", "Test Added");
      }
      set(KEYS.labTests, list);
      closeModal();
      populateCategoryFilter();
      renderCatalog();
    });
  }

  function deleteOrder(id) {
    confirmDialog({
      title: `Delete lab order ${id}?`,
      message: "This permanently removes the demo lab order from LocalStorage.",
      confirmText: "Delete Order",
      variant: "danger",
      onConfirm: () => {
        set(KEYS.labOrders, getAll(KEYS.labOrders).filter((o) => o.id !== id));
        toast(`Deleted ${id}.`, "info", "Order Deleted");
        syncSidebarBadges();
        renderOrders();
      }
    });
  }

  function deleteTest(id) {
    const t = findById(KEYS.labTests, id);
    if (!t) return;
    confirmDialog({
      title: `Delete ${t.name}?`,
      message: "Removes this test from the diagnostic catalog. Existing orders will retain their IDs.",
      confirmText: "Delete Test",
      variant: "danger",
      onConfirm: () => {
        set(KEYS.labTests, getAll(KEYS.labTests).filter((item) => item.id !== id));
        toast(`Removed ${t.name} from catalog.`, "info", "Test Deleted");
        populateCategoryFilter();
        renderCatalog();
      }
    });
  }

  function bindEvents() {
    const ordersBtn = document.getElementById("tab-orders-btn");
    const catalogBtn = document.getElementById("tab-catalog-btn");
    const ordersSec = document.getElementById("lab-orders-section");
    const catalogSec = document.getElementById("lab-catalog-section");
    const actionBtn = document.getElementById("new-lab-action-btn");

    ordersBtn?.addEventListener("click", () => {
      state.tab = "orders";
      ordersBtn.classList.add("active");
      catalogBtn.classList.remove("active");
      ordersSec.classList.remove("hidden");
      catalogSec.classList.add("hidden");
      actionBtn.innerHTML = `<i data-lucide="plus"></i> Register Test Order`;
      refreshIcons(actionBtn);
      renderOrders();
    });

    catalogBtn?.addEventListener("click", () => {
      state.tab = "catalog";
      catalogBtn.classList.add("active");
      ordersBtn.classList.remove("active");
      catalogSec.classList.remove("hidden");
      ordersSec.classList.add("hidden");
      actionBtn.innerHTML = `<i data-lucide="plus"></i> Add Diagnostic Test`;
      refreshIcons(actionBtn);
      renderCatalog();
    });

    actionBtn?.addEventListener("click", () => {
      if (state.tab === "orders") openRegisterOrderModal();
      else openTestForm(null);
    });

    const oSearch = document.getElementById("lab-order-search");
    if (oSearch) {
      const deb = debounce((val) => { state.orderSearch = val; state.page = 1; renderOrders(); }, 150);
      oSearch.addEventListener("input", (e) => deb(e.target.value));
    }

    document.getElementById("lab-order-status-filter")?.addEventListener("change", (e) => {
      state.orderStatus = e.target.value; state.page = 1; renderOrders();
    });
    document.getElementById("lab-sample-filter")?.addEventListener("change", (e) => {
      state.sampleStatus = e.target.value; state.page = 1; renderOrders();
    });

    const cSearch = document.getElementById("catalog-search");
    if (cSearch) {
      const deb = debounce((val) => { state.catalogSearch = val; renderCatalog(); }, 150);
      cSearch.addEventListener("input", (e) => deb(e.target.value));
    }
    document.getElementById("catalog-category-filter")?.addEventListener("change", (e) => {
      state.catalogCategory = e.target.value; renderCatalog();
    });

    document.getElementById("export-lab-csv")?.addEventListener("click", () => {
      const rows = getFilteredOrders().map((o) => [
        o.id, o.patientName, o.testName, o.testCategory, o.date, o.sampleStatus, o.status, o.resultSummary
      ]);
      exportCSV(
        `medcore-lab-orders-demo-${getDateISO(0)}.csv`,
        ["Order ID", "Patient", "Test", "Category", "Date", "Sample", "Status", "Result (Demo)"],
        rows
      );
      toast("Exported lab orders CSV.", "success", "CSV Exported");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateCategoryFilter();
    renderOrders();
    renderCatalog();
    bindEvents();
  });
})();