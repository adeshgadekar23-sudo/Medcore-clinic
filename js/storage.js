/**
 * MedCore — LocalStorage Data Layer, Realistic Indian Sample Data & Helpers
 * Fully compatible with Today's Queue, Patients & all Stage 2–5 modules.
 */
(function (global) {
  "use strict";

  const KEYS = {
    patients: "scms_v2_patients",
    doctors: "scms_v2_doctors",
    appointments: "scms_v2_appointments",
    labTests: "scms_v2_lab_tests",
    labOrders: "scms_v2_lab_orders",
    prescriptions: "scms_v2_prescriptions",
    invoices: "scms_v2_invoices",
    activities: "scms_v2_activities",
    settings: "scms_v2_settings",
    analytics: "scms_v2_analytics",
    theme: "scms_v2_theme",
    sidebarCollapsed: "scms_v2_sidebar_collapsed",
    queueCounter: "scms_v2_token_counter"
  };

  function getDateISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function nowTimeLabel() {
    return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatCurrency(val) {
    return "₹" + (Number(val) || 0).toLocaleString("en-IN");
  }

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getAll(key) {
    const data = get(key, []);
    return Array.isArray(data) ? data : [];
  }

  function findById(key, id) {
    return getAll(key).find((item) => item.id === id) || null;
  }

  function generateId(key, prefix, startNum = 1001) {
    const nums = getAll(key)
      .map((item) => Number(String(item.id || "").replace(/\D/g, "")))
      .filter((n) => !Number.isNaN(n) && n >= startNum);
    const next = nums.length ? Math.max(...nums) + 1 : startNum;
    return `${prefix}-${next}`;
  }

  function nextToken() {
    const current = Number(get(KEYS.queueCounter, 104));
    const next = current + 1;
    set(KEYS.queueCounter, next);
    return `T-${next}`;
  }

  function hasSlotConflict(doctorId, date, time, excludeApptId = null) {
    return getAll(KEYS.appointments).some(
      (a) =>
        a.id !== excludeApptId &&
        a.doctorId === doctorId &&
        a.date === date &&
        a.time === time &&
        a.status !== "Cancelled"
    );
  }

  function logActivity(text, icon = "activity") {
    const logs = getAll(KEYS.activities);
    logs.unshift({ id: "ACT-" + Date.now(), text, icon, time: nowTimeLabel() });
    set(KEYS.activities, logs.slice(0, 30));
  }

  /* Backwards-compatible CSV Exporter for doctors/appointments/lab/billing/reports */
  function exportCSV(filename, rows, headers) {
    if (!rows || !rows.length) return;
    const cols = headers || Object.keys(rows[0]);
    const escapeCell = (val) => {
      const s = String(val ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [
      cols.map(escapeCell).join(","),
      ...rows.map((r) => cols.map((c) => escapeCell(r[c])).join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function buildSeedData() {
    const today = getDateISO(0);
    return {
      settings: {
        clinicName: "MedCore Clinic & Diagnostics",
        address: "Near Station Road, Pune, Maharashtra 411001",
        phone: "020-2553-8810",
        email: "desk@medcoreclinic.in",
        adminName: "Adesh Gadekar",
        adminRole: "Clinic Administrator",
        currencySymbol: "₹"
      },
      doctors: [
        { id: "DOC-101", fullName: "Dr. Vikram Kulkarni", specialization: "General Physician", qualification: "MBBS, MD", fee: 500, timings: "09:00 AM – 02:00 PM", phone: "9822011201", status: "Available" },
        { id: "DOC-102", fullName: "Dr. Sneha Nair", specialization: "Pediatrics", qualification: "MBBS, DCH", fee: 600, timings: "10:00 AM – 03:00 PM", phone: "9822011202", status: "In Consultation" },
        { id: "DOC-103", fullName: "Dr. Rajesh Joshi", specialization: "Orthopedics", qualification: "MBBS, MS Ortho", fee: 750, timings: "11:00 AM – 05:00 PM", phone: "9822011203", status: "Available" },
        { id: "DOC-104", fullName: "Dr. Ananya Deshpande", specialization: "Gynecology", qualification: "MBBS, DGO", fee: 700, timings: "09:30 AM – 01:30 PM", phone: "9822011204", status: "Available" }
      ],
      patients: [
        { id: "PAT-1001", fullName: "Aarav Patil", age: 34, gender: "Male", phone: "9823012341", bloodGroup: "B+", address: "Kothrud, Pune", history: "Mild seasonal asthma", registeredDate: getDateISO(-12) },
        { id: "PAT-1002", fullName: "Priya Sharma", age: 28, gender: "Female", phone: "9823012342", bloodGroup: "O+", address: "Baner, Pune", history: "Migraine episodes", registeredDate: getDateISO(-10) },
        { id: "PAT-1003", fullName: "Rohan Kamble", age: 42, gender: "Male", phone: "9823012343", bloodGroup: "A+", address: "Wakad, Pune", history: "Hypertension (borderline)", registeredDate: getDateISO(-8) },
        { id: "PAT-1004", fullName: "Meera Deshmukh", age: 51, gender: "Female", phone: "9823012344", bloodGroup: "AB+", address: "Aundh, Pune", history: "Type 2 Diabetes (controlled)", registeredDate: getDateISO(-7) },
        { id: "PAT-1005", fullName: "Siddharth More", age: 25, gender: "Male", phone: "9823012345", bloodGroup: "O-", address: "Hadapsar, Pune", history: "No known allergies", registeredDate: getDateISO(-4) },
        { id: "PAT-1006", fullName: "Kavita Pawar", age: 37, gender: "Female", phone: "9823012346", bloodGroup: "A-", address: "Pimpri, Pune", history: "Vitamin D deficiency", registeredDate: getDateISO(-3) },
        { id: "PAT-1007", fullName: "Omkar Jadhav", age: 19, gender: "Male", phone: "9823012347", bloodGroup: "B+", address: "Talegaon, Pune", history: "Sports knee sprain", registeredDate: getDateISO(-2) },
        { id: "PAT-1008", fullName: "Sunita Kulkarni", age: 60, gender: "Female", phone: "9823012348", bloodGroup: "O+", address: "Shivajinagar, Pune", history: "Hypothyroidism", registeredDate: getDateISO(-1) },
        { id: "PAT-1009", fullName: "Nikhil Bhosale", age: 31, gender: "Male", phone: "9823012349", bloodGroup: "B-", address: "Chinchwad, Pune", history: "No prior history", registeredDate: today },
        { id: "PAT-1010", fullName: "Anjali Gokhale", age: 45, gender: "Female", phone: "9823012350", bloodGroup: "A+", address: "Deccan, Pune", history: "Cervical spondylosis", registeredDate: today }
      ],
      labTests: [
        { id: "TST-1", name: "Complete Blood Count (CBC)", category: "Hematology", sampleType: "Whole Blood", turnaround: "4 hrs", price: 350 },
        { id: "TST-2", name: "HbA1c Glycated Hemoglobin", category: "Biochemistry", sampleType: "Whole Blood", turnaround: "6 hrs", price: 550 },
        { id: "TST-3", name: "Thyroid Profile (T3/T4/TSH)", category: "Endocrinology", sampleType: "Serum", turnaround: "12 hrs", price: 650 },
        { id: "TST-4", name: "Lipid Profile", category: "Biochemistry", sampleType: "Serum", turnaround: "8 hrs", price: 700 }
      ],
      appointments: [
        {
          id: "APT-2001", token: "T-098", patientId: "PAT-1001", doctorId: "DOC-101", date: today, time: "09:30", type: "Walk-in", reason: "Fever & body ache", fee: 500, status: "Scheduled", queueStage: "waiting", waitMins: 14,
          journey: { registration: "09:16 AM", consultation: "", lab: "", prescription: "", payment: "" }
        },
        {
          id: "APT-2002", token: "T-099", patientId: "PAT-1005", doctorId: "DOC-101", date: today, time: "09:45", type: "Consultation", reason: "Persistent cough", fee: 500, status: "Scheduled", queueStage: "waiting", waitMins: 10,
          journey: { registration: "09:35 AM", consultation: "", lab: "", prescription: "", payment: "" }
        },
        {
          id: "APT-2003", token: "T-100", patientId: "PAT-1007", doctorId: "DOC-103", date: today, time: "10:00", type: "Follow-up", reason: "Right knee follow-up", fee: 750, status: "Scheduled", queueStage: "waiting", waitMins: 7,
          journey: { registration: "09:53 AM", consultation: "", lab: "", prescription: "", payment: "" }
        },
        {
          id: "APT-2004", token: "T-101", patientId: "PAT-1002", doctorId: "DOC-102", date: today, time: "09:15", type: "Consultation", reason: "Recurring migraine", fee: 600, status: "In Consultation", queueStage: "doctor", waitMins: 9,
          journey: { registration: "09:04 AM", consultation: "09:18 AM", lab: "", prescription: "", payment: "" }
        },
        {
          id: "APT-2005", token: "T-102", patientId: "PAT-1003", doctorId: "DOC-101", date: today, time: "09:00", type: "Lab Review", reason: "BP & CBC check", fee: 500, status: "Processing", queueStage: "lab", waitMins: 18,
          journey: { registration: "08:48 AM", consultation: "09:02 AM", lab: "09:14 AM", prescription: "", payment: "" }
        },
        {
          id: "APT-2006", token: "T-103", patientId: "PAT-1008", doctorId: "DOC-104", date: today, time: "08:45", type: "Diagnostic", reason: "Thyroid profile", fee: 700, status: "Processing", queueStage: "lab", waitMins: 22,
          journey: { registration: "08:30 AM", consultation: "08:47 AM", lab: "09:01 AM", prescription: "", payment: "" }
        },
        {
          id: "APT-2007", token: "T-104", patientId: "PAT-1004", doctorId: "DOC-101", date: today, time: "08:30", type: "Follow-up", reason: "HbA1c review", fee: 500, status: "Billing", queueStage: "billing", waitMins: 5,
          journey: { registration: "08:15 AM", consultation: "08:32 AM", lab: "08:44 AM", prescription: "08:55 AM", payment: "" }
        }
      ],
      labOrders: [
        { id: "LAB-3001", patientId: "PAT-1003", testId: "TST-1", date: today, sampleStatus: "Collected", status: "Processing", resultSummary: "In analyzer queue" },
        { id: "LAB-3002", patientId: "PAT-1008", testId: "TST-3", date: today, sampleStatus: "Collected", status: "Processing", resultSummary: "Awaiting TSH value" },
        { id: "LAB-3003", patientId: "PAT-1004", testId: "TST-2", date: today, sampleStatus: "Collected", status: "Completed", resultSummary: "HbA1c: 6.4% (controlled)" }
      ],
      prescriptions: [
        { id: "RX-4001", patientId: "PAT-1004", doctorId: "DOC-101", date: today, medicine: "Metformin 500mg", dosage: "1 tablet", frequency: "After dinner", duration: "30 days", instructions: "Continue low-sugar diet and morning walk." },
        { id: "RX-4002", patientId: "PAT-1002", doctorId: "DOC-102", date: today, medicine: "Sumatriptan 50mg (SOS)", dosage: "1 tablet", frequency: "As needed", duration: "10 days", instructions: "Maintain hydration and regular sleep." }
      ],
      invoices: [
        { id: "INV-5001", patientId: "PAT-1004", date: today, consultationFee: 500, labFee: 550, extraFee: 0, total: 1050, paidAmount: 0, status: "Unpaid" },
        { id: "INV-5002", patientId: "PAT-1006", date: getDateISO(-1), consultationFee: 600, labFee: 0, extraFee: 0, total: 600, paidAmount: 600, status: "Paid" },
        { id: "INV-5003", patientId: "PAT-1009", date: getDateISO(-1), consultationFee: 500, labFee: 350, extraFee: 0, total: 850, paidAmount: 850, status: "Paid" }
      ],
      activities: [
        { id: "ACT-1", text: "Meera Deshmukh (T-104) moved to Billing.", icon: "receipt", time: "08:55 AM" },
        { id: "ACT-2", text: "Sunita Kulkarni (T-103) sample sent to Lab.", icon: "flask-conical", time: "09:01 AM" },
        { id: "ACT-3", text: "Aarav Patil (T-098) registered at reception.", icon: "user-plus", time: "09:16 AM" }
      ],
      analytics: {
        months: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        revenue: [42000, 48500, 51200, 47800, 55400, 61200],
        visits: [185, 204, 218, 196, 232, 248],
        departments: ["General Physician", "Pediatrics", "Orthopedics", "Gynecology"],
        departmentCounts: [112, 54, 46, 36]
      }
    };
  }

  function seedIfEmpty() {
    if (!get(KEYS.settings)) {
      const seed = buildSeedData();
      Object.entries(seed).forEach(([k, v]) => set(KEYS[k], v));
      set(KEYS.queueCounter, 104);
      set(KEYS.theme, "light");
    }
  }

  function resetDemoData() {
    const seed = buildSeedData();
    Object.entries(seed).forEach(([k, v]) => set(KEYS[k], v));
    set(KEYS.queueCounter, 104);
  }

  seedIfEmpty();

  global.StorageService = {
    KEYS, get, set, getAll, findById, generateId, nextToken,
    hasSlotConflict, getDateISO, nowTimeLabel, formatDate, formatCurrency,
    logActivity, exportCSV, resetDemoData
  };
})(window);