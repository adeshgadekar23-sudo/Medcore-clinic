/* ============================================================
   MedCore Clinic — Relational LocalStorage Store (Frontend Demo)
   Mirrors database/schema.sql so switching to MySQL API later is seamless.
   ============================================================ */
(function () {
  "use strict";

  const PREFIX = "mc3d_v1_";

  function todayIST(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(d);
  }

  function defaultData() {
    const t0 = todayIST(0);
    return {
      staff: [
        { id: 1, full_name: "Adesh Gadekar",      email: "admin@medcore.clinic",     role: "admin" },
        { id: 2, full_name: "Dr. Rohan Deshmukh", email: "doctor@medcore.clinic",    role: "doctor" },
        { id: 3, full_name: "Priya Deshpande",    email: "reception@medcore.clinic", role: "reception" }
      ],
      doctors: [
        { id: 1, name: "Dr. Rohan Deshmukh",   speciality: "General Medicine", fee: 500, schedule: "Mon-Sat • 09:30 AM - 02:00 PM" },
        { id: 2, name: "Dr. Snehal Joshi",     speciality: "Cardiology",       fee: 900, schedule: "Mon-Fri • 10:00 AM - 04:00 PM" },
        { id: 3, name: "Dr. Vikram Kulkarni",  speciality: "Orthopedics",      fee: 750, schedule: "Mon-Sat • 11:00 AM - 05:00 PM" },
        { id: 4, name: "Dr. Meera Patwardhan", speciality: "Pediatrics",       fee: 600, schedule: "Mon-Sat • 09:00 AM - 01:30 PM" },
        { id: 5, name: "Dr. Siddharth Naik",   speciality: "Dermatology",      fee: 650, schedule: "Tue-Sat • 02:00 PM - 07:00 PM" }
      ],
      patients: [
        { id: 1, name: "Aarav Sawant",      phone: "+91 90000 00101", dob: "1994-03-14", gender: "Male",   created_at: t0 },
        { id: 2, name: "Ananya Gokhale",    phone: "+91 90000 00102", dob: "1988-07-22", gender: "Female", created_at: t0 },
        { id: 3, name: "Prathamesh Shinde", phone: "+91 90000 00103", dob: "1979-11-05", gender: "Male",   created_at: t0 },
        { id: 4, name: "Kavita Bhosale",    phone: "+91 90000 00104", dob: "1991-01-19", gender: "Female", created_at: t0 },
        { id: 5, name: "Rutuja Pawar",      phone: "+91 90000 00105", dob: "2001-09-08", gender: "Female", created_at: t0 },
        { id: 6, name: "Omkar Jadhav",      phone: "+91 90000 00106", dob: "1985-05-30", gender: "Male",   created_at: t0 },
        { id: 7, name: "Devika More",       phone: "+91 90000 00107", dob: "2016-04-12", gender: "Female", created_at: t0 },
        { id: 8, name: "Saurabh Chavan",    phone: "+91 90000 00108", dob: "1972-12-03", gender: "Male",   created_at: t0 }
      ],
      appointments: [
        { id: 1, patient_id: 1, doctor_id: 1, visit_date: t0,         visit_time: "09:45 AM", token: 1, status: "done" },
        { id: 2, patient_id: 2, doctor_id: 1, visit_date: t0,         visit_time: "10:15 AM", token: 2, status: "consulting" },
        { id: 3, patient_id: 3, doctor_id: 1, visit_date: t0,         visit_time: "10:45 AM", token: 3, status: "waiting" },
        { id: 4, patient_id: 4, doctor_id: 2, visit_date: t0,         visit_time: "10:30 AM", token: 1, status: "done" },
        { id: 5, patient_id: 8, doctor_id: 2, visit_date: t0,         visit_time: "11:15 AM", token: 2, status: "waiting" },
        { id: 6, patient_id: 7, doctor_id: 4, visit_date: t0,         visit_time: "11:00 AM", token: 1, status: "waiting" },
        { id: 7, patient_id: 6, doctor_id: 3, visit_date: todayIST(1),visit_time: "11:30 AM", token: 1, status: "waiting" },
        { id: 8, patient_id: 5, doctor_id: 5, visit_date: todayIST(2),visit_time: "03:00 PM", token: 1, status: "waiting" }
      ],
      visits: [
        { id: 1, appointment_id: 1, diagnosis: "Seasonal Viral Fever", notes: "Mild fever for 2 days, hydration advised.", prescription: "1) Tab Paracetamol 650mg — 1 tab SOS after meals\n2) ORS Sachet — 1L daily" },
        { id: 2, appointment_id: 4, diagnosis: "Borderline Hypertension", notes: "BP 138/86 mmHg. Low-sodium diet advised.", prescription: "1) Tab Amlodipine 5mg — 1 tab once daily morning" }
      ],
      medicines: [
        { id: 1, name: "Paracetamol 650mg (Strip of 15)", stock: 120, expiry: todayIST(240) },
        { id: 2, name: "Amoxicillin 500mg Capsules",       stock: 42,  expiry: todayIST(180) },
        { id: 3, name: "Cetirizine 10mg Tablets",          stock: 8,   expiry: todayIST(150) },
        { id: 4, name: "Pantoprazole 40mg Tablets",        stock: 65,  expiry: todayIST(20)  },
        { id: 5, name: "Amlodipine 5mg Tablets",           stock: 10,  expiry: todayIST(300) },
        { id: 6, name: "Azithromycin 500mg (Strip of 3)",  stock: 6,   expiry: todayIST(14)  },
        { id: 7, name: "ORS Electrolyte Powder Sachet",    stock: 150, expiry: todayIST(320) },
        { id: 8, name: "Ibuprofen 400mg Tablets",          stock: 4,   expiry: todayIST(10)  }
      ],
      invoices: [
        { id: 1, appointment_id: 1, amount: 500, paid: true,  created_at: t0 },
        { id: 2, appointment_id: 4, amount: 900, paid: true,  created_at: t0 },
        { id: 3, appointment_id: 2, amount: 500, paid: false, created_at: t0 },
        { id: 4, appointment_id: 3, amount: 500, paid: false, created_at: t0 },
        { id: 5, appointment_id: 5, amount: 900, paid: false, created_at: t0 }
      ]
    };
  }

  function ensureInit() {
    const defaults = defaultData();
    Object.keys(defaults).forEach(function (table) {
      if (!localStorage.getItem(PREFIX + table)) {
        localStorage.setItem(PREFIX + table, JSON.stringify(defaults[table]));
      }
    });
  }

  function getAll(table) {
    ensureInit();
    try { return JSON.parse(localStorage.getItem(PREFIX + table)) || []; }
    catch (e) { return []; }
  }

  function saveAll(table, rows) {
    localStorage.setItem(PREFIX + table, JSON.stringify(rows));
  }

  function getById(table, id) {
    return getAll(table).find(function (r) { return String(r.id) === String(id); }) || null;
  }

  function insert(table, record) {
    const rows = getAll(table);
    const nextId = rows.reduce(function (m, r) { return Math.max(m, Number(r.id) || 0); }, 0) + 1;
    const item = Object.assign({ id: nextId }, record);
    rows.push(item);
    saveAll(table, rows);
    return item;
  }

  function update(table, id, patch) {
    const rows = getAll(table);
    const idx = rows.findIndex(function (r) { return String(r.id) === String(id); });
    if (idx === -1) return null;
    rows[idx] = Object.assign({}, rows[idx], patch);
    saveAll(table, rows);
    return rows[idx];
  }

  function remove(table, id) {
    const rows = getAll(table).filter(function (r) { return String(r.id) !== String(id); });
    saveAll(table, rows);
  }

  function getNextToken(doctorId, visitDate) {
    const rows = getAll("appointments").filter(function (a) {
      return String(a.doctor_id) === String(doctorId) && a.visit_date === visitDate;
    });
    return rows.reduce(function (m, a) { return Math.max(m, Number(a.token) || 0); }, 0) + 1;
  }

  function resetDemoData() {
    const defaults = defaultData();
    Object.keys(defaults).forEach(function (table) {
      localStorage.setItem(PREFIX + table, JSON.stringify(defaults[table]));
    });
  }

  ensureInit();
  window.MedCoreStore = { todayIST, getAll, saveAll, getById, insert, update, remove, getNextToken, resetDemoData };
})();
