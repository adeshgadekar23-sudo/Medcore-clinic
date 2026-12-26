/**
 * MedCore — Functional Today's Queue (Waiting -> With Doctor -> Lab -> Billing -> Completed)
 * Updates counts, activity log, billing, Patient Journey timeline & supports Undo.
 */
(function () {
  "use strict";

  const { KEYS, getAll, set, findById, generateId, getDateISO, nowTimeLabel, formatCurrency, logActivity } = window.StorageService;
  const { escapeHtml, refreshIcons, syncSidebarBadges, toast, printTokenSlip, printPrescription } = window.UI;

  const COLUMNS = [
    { key: "waiting", title: "Waiting", dot: "wait", next: "doctor", nextLabel: "Call to Doctor →" },
    { key: "doctor", title: "With Doctor", dot: "doc", next: "lab", nextLabel: "Send to Lab →" },
    { key: "lab", title: "Lab", dot: "lab", next: "billing", nextLabel: "Move to Billing →" },
    { key: "billing", title: "Billing", dot: "bill", next: "completed", nextLabel: "Collect & Complete ✓" }
  ];

  let selectedApptId = null;

  function getTodayQueue() {
    const today = getDateISO(0);
    return getAll(KEYS.appointments).filter((a) => a.date === today && a.status !== "Cancelled");
  }

  function renderStats() {
    const strip = document.getElementById("queue-stats-strip");
    if (!strip) return;
    const queue = getTodayQueue();
    const count = (stage) => queue.filter((a) => a.queueStage === stage).length;
    const collected = getAll(KEYS.invoices).reduce((sum, i) => sum + (Number(i.paidAmount) || 0), 0);

    strip.innerHTML = `
      <div class="stat-pill"><span class="stat-dot wait"></span>Waiting <strong>${count("waiting")}</strong></div>
      <div class="stat-pill"><span class="stat-dot doc"></span>With Doctor <strong>${count("doctor")}</strong></div>
      <div class="stat-pill"><span class="stat-dot lab"></span>Lab <strong>${count("lab")}</strong></div>
      <div class="stat-pill"><span class="stat-dot bill"></span>Billing <strong>${count("billing")}</strong></div>
      <div class="stat-pill"><span class="stat-dot done"></span>Completed <strong>${count("completed")}</strong></div>
      <div class="stat-strip-right">
        <span>Collected: <strong style="color:var(--text-primary);">${escapeHtml(formatCurrency(collected))}</strong></span>
      </div>
    `;
  }

  function renderBoard() {
    const board = document.getElementById("queue-board");
    if (!board) return;
    const queue = getTodayQueue();

    board.innerHTML = COLUMNS.map((col) => {
      const items = queue.filter((a) => a.queueStage === col.key);
      const cardsHtml = items.length
        ? items.map((a) => {
            const p = findById(KEYS.patients, a.patientId);
            const d = findById(KEYS.doctors, a.doctorId);
            return `
              <article class="queue-card" data-open-id="${escapeHtml(a.id)}">
                <div class="queue-card-top">
                  <span class="token-pill">${escapeHtml(a.token || a.id)}</span>
                  <span class="wait-time">${a.waitMins || 0}m wait</span>
                </div>
                <div class="qc-name">${escapeHtml(p?.fullName || a.patientId)}</div>
                <div class="qc-meta">${p?.age || "—"}/${(p?.gender || "—")[0]} · ${escapeHtml(d?.fullName || a.doctorId)}</div>
                <div class="qc-reason">${escapeHtml(a.reason || a.type)}</div>
                <button type="button" class="btn btn-primary qc-action-btn" data-move-id="${escapeHtml(a.id)}" data-next-stage="${col.next}">
                  ${col.nextLabel}
                </button>
              </article>`;
          }).join("")
        : `<div style="text-align:center;color:var(--text-muted);padding:24px 8px;font-size:12px;">No patients in ${col.title}</div>`;

      return `
        <section class="queue-col">
          <div class="queue-col-head">
            <span class="queue-col-title"><span class="stat-dot ${col.dot}"></span>${col.title}</span>
            <span class="queue-col-count">${items.length}</span>
          </div>
          <div class="queue-col-body">${cardsHtml}</div>
        </section>`;
    }).join("");

    board.querySelectorAll("[data-move-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        moveStage(btn.dataset.moveId, btn.dataset.nextStage);
      });
    });

    board.querySelectorAll("[data-open-id]").forEach((card) => {
      card.addEventListener("click", () => openDrawer(card.dataset.openId));
    });
  }

  function moveStage(apptId, nextStage) {
    const prevAppts = JSON.parse(JSON.stringify(getAll(KEYS.appointments)));
    const prevInvoices = JSON.parse(JSON.stringify(getAll(KEYS.invoices)));
    const prevLogs = JSON.parse(JSON.stringify(getAll(KEYS.activities)));

    const list = getAll(KEYS.appointments);
    const idx = list.findIndex((a) => a.id === apptId);
    if (idx === -1) return;

    const a = list[idx];
    const p = findById(KEYS.patients, a.patientId);
    const timeStr = nowTimeLabel();
    a.journey = a.journey || {};

    if (nextStage === "doctor") { a.queueStage = "doctor"; a.status = "In Consultation"; a.journey.consultation = timeStr; }
    if (nextStage === "lab") { a.queueStage = "lab"; a.status = "Processing"; a.journey.lab = timeStr; }
    if (nextStage === "billing") {
      a.queueStage = "billing";
      a.status = "Billing";
      if (!a.journey.prescription) a.journey.prescription = timeStr;
      const invoices = getAll(KEYS.invoices);
      if (!invoices.some((i) => i.patientId === a.patientId && i.date === a.date)) {
        invoices.unshift({
          id: generateId(KEYS.invoices, "INV", 5001),
          patientId: a.patientId,
          date: a.date,
          consultationFee: Number(a.fee) || 500,
          labFee: 350,
          extraFee: 0,
          total: (Number(a.fee) || 500) + 350,
          paidAmount: 0,
          status: "Unpaid"
        });
        set(KEYS.invoices, invoices);
      }
    }
    if (nextStage === "completed") {
      a.queueStage = "completed";
      a.status = "Completed";
      a.journey.payment = timeStr;
      const invoices = getAll(KEYS.invoices);
      const inv = invoices.find((i) => i.patientId === a.patientId && i.date === a.date);
      if (inv) { inv.paidAmount = inv.total; inv.status = "Paid"; set(KEYS.invoices, invoices); }
    }

    set(KEYS.appointments, list);
    logActivity(`${p?.fullName || a.patientId} (${a.token || a.id}) moved to ${nextStage}.`);
    syncSidebarBadges();
    renderStats();
    renderBoard();
    if (selectedApptId === apptId) openDrawer(apptId);

    toast(`Moved ${p?.fullName || a.patientId} to ${nextStage}.`, {
      onUndo: () => {
        set(KEYS.appointments, prevAppts);
        set(KEYS.invoices, prevInvoices);
        set(KEYS.activities, prevLogs);
        syncSidebarBadges();
        renderStats();
        renderBoard();
        if (selectedApptId === apptId) openDrawer(apptId);
      }
    });
  }

  function openDrawer(apptId) {
    selectedApptId = apptId;
    const a = findById(KEYS.appointments, apptId);
    if (!a) return;
    const p = findById(KEYS.patients, a.patientId) || {};
    const d = findById(KEYS.doctors, a.doctorId) || {};
    const rx = getAll(KEYS.prescriptions).find((r) => r.patientId === a.patientId);
    const inv = getAll(KEYS.invoices).find((i) => i.patientId === a.patientId && i.date === a.date)
      || getAll(KEYS.invoices).find((i) => i.patientId === a.patientId);
    const j = a.journey || {};

    const drawer = document.getElementById("patient-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    drawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
            <span class="token-pill">${escapeHtml(a.token || a.id)}</span>
            <span class="badge st-${escapeHtml(a.queueStage)}">${escapeHtml(a.queueStage.toUpperCase())}</span>
          </div>
          <h3 style="font-size:15px;font-weight:700;">${escapeHtml(p.fullName || a.patientId)}</h3>
          <div style="font-size:11.5px;color:var(--text-muted);">${p.age || "—"} yrs · ${escapeHtml(p.gender || "—")} · ${escapeHtml(p.phone || "")}</div>
        </div>
        <button type="button" class="btn-icon" id="close-drawer-btn" aria-label="Close"><i data-lucide="x"></i></button>
      </div>
      <div class="drawer-body">
        <div class="drawer-section">
          <h4>Patient Details &amp; History</h4>
          <div class="kv-grid">
            <div><div class="kv-label">Patient ID</div><div class="kv-val">${escapeHtml(p.id || a.patientId)}</div></div>
            <div><div class="kv-label">Blood Group</div><div class="kv-val">${escapeHtml(p.bloodGroup || "—")}</div></div>
            <div><div class="kv-label">Doctor</div><div class="kv-val">${escapeHtml(d.fullName || "—")}</div></div>
            <div><div class="kv-label">Reason</div><div class="kv-val">${escapeHtml(a.reason || a.type)}</div></div>
          </div>
          <div style="margin-top:8px;font-size:12px;color:var(--text-secondary);"><strong>History:</strong> ${escapeHtml(p.history || "No prior history")}</div>
        </div>

        <div class="drawer-section">
          <h4>Patient Journey Timeline</h4>
          <div class="timeline">
            ${[
              ["Registration", j.registration],
              ["Consultation", j.consultation],
              ["Lab", j.lab],
              ["Prescription", j.prescription],
              ["Payment", j.payment]
            ].map(([label, time]) => `
              <div class="tl-item ${time ? "done" : ""}">
                <span class="tl-dot"></span>
                <div>
                  <div class="tl-title">${label}</div>
                  <div class="tl-time">${time ? escapeHtml(time) : "Pending"}</div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="drawer-section">
          <h4>Prescription</h4>
          ${rx ? `<div style="font-size:12px;"><strong>${escapeHtml(rx.medicine)}</strong> — ${escapeHtml(rx.dosage)}, ${escapeHtml(rx.frequency)} (${escapeHtml(rx.duration)})</div>`
            : `<div style="font-size:12px;color:var(--text-muted);">No prescription recorded yet.</div>`}
        </div>

        <div class="drawer-section">
          <h4>Billing</h4>
          ${inv ? `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;">
              <span>${escapeHtml(inv.id)} · <strong>${escapeHtml(formatCurrency(inv.total))}</strong></span>
              <span class="badge st-${inv.status === "Paid" ? "paid" : "unpaid"}">${escapeHtml(inv.status)}</span>
            </div>`
            : `<div style="font-size:12px;color:var(--text-muted);">Consultation Fee: ${escapeHtml(formatCurrency(a.fee || 500))} (not invoiced yet)</div>`}
        </div>
      </div>
      <div class="drawer-foot">
        <button type="button" class="btn btn-secondary btn-sm" id="print-token-btn"><i data-lucide="printer"></i> Token Slip</button>
        ${rx ? `<button type="button" class="btn btn-secondary btn-sm" id="print-rx-btn"><i data-lucide="file-text"></i> Print Rx</button>` : ""}
      </div>
    `;

    drawer.classList.remove("hidden");
    backdrop.classList.remove("hidden");
    refreshIcons(drawer);

    drawer.querySelector("#close-drawer-btn").addEventListener("click", closeDrawer);
    drawer.querySelector("#print-token-btn").addEventListener("click", () => printTokenSlip(a.id));
    drawer.querySelector("#print-rx-btn")?.addEventListener("click", () => printPrescription(rx.id));
  }

  function closeDrawer() {
    selectedApptId = null;
    document.getElementById("patient-drawer")?.classList.add("hidden");
    document.getElementById("drawer-backdrop")?.classList.add("hidden");
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderStats();
    renderBoard();
    document.getElementById("drawer-backdrop")?.addEventListener("click", closeDrawer);
    window.addEventListener("medcore:queuechange", () => { renderStats(); renderBoard(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
  });
})();