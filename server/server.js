const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const db = require("./db");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..")));

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ ok: true, database: "MySQL connected" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Staff login lookup (add bcrypt verification for production)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email } = req.body;
    const [rows] = await db.query(
      "SELECT id, full_name, email, role FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if (!rows.length) return res.status(401).json({ error: "Invalid credentials" });
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Patients CRUD
app.get("/api/patients", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM patients ORDER BY id DESC");
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/patients", async (req, res) => {
  try {
    const { name, phone, dob, gender } = req.body;
    const [result] = await db.query(
      "INSERT INTO patients (name, phone, dob, gender) VALUES (?, ?, ?, ?)",
      [name, phone || null, dob || null, gender || null]
    );
    res.status(201).json({ id: result.insertId, name, phone, dob, gender });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/patients/:id", async (req, res) => {
  try {
    const { name, phone, dob, gender } = req.body;
    await db.query(
      "UPDATE patients SET name=?, phone=?, dob=?, gender=? WHERE id=?",
      [name, phone || null, dob || null, gender || null, req.params.id]
    );
    res.json({ updated: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/patients/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM patients WHERE id = ?", [req.params.id]);
    res.json({ deleted: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Doctors
app.get("/api/doctors", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM doctors ORDER BY name");
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/doctors", async (req, res) => {
  try {
    const { name, speciality, fee, schedule } = req.body;
    const [result] = await db.query(
      "INSERT INTO doctors (name, speciality, fee, schedule) VALUES (?, ?, ?, ?)",
      [name, speciality, Number(fee || 0), schedule || "Mon-Sat • 10:00 AM - 6:00 PM"]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Appointments (with automatic token per doctor + visit_date)
app.get("/api/appointments", async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.*, p.name AS patient_name, d.name AS doctor_name
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN doctors d  ON d.id = a.doctor_id
       ORDER BY a.visit_date DESC, a.token ASC`
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/appointments", async (req, res) => {
  try {
    const { patient_id, doctor_id, visit_date, visit_time } = req.body;
    const [[tokRow]] = await db.query(
      "SELECT COALESCE(MAX(token), 0) + 1 AS next_token FROM appointments WHERE doctor_id=? AND visit_date=?",
      [doctor_id, visit_date]
    );
    const [result] = await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, visit_date, visit_time, token, status) VALUES (?, ?, ?, ?, ?, 'waiting')",
      [patient_id, doctor_id, visit_date, visit_time || "10:00 AM", tokRow.next_token]
    );
    res.status(201).json({ id: result.insertId, token: tokRow.next_token });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/appointments/:id", async (req, res) => {
  try {
    const { status, visit_date, visit_time } = req.body;
    await db.query(
      "UPDATE appointments SET status = COALESCE(?, status), visit_date = COALESCE(?, visit_date), visit_time = COALESCE(?, visit_time) WHERE id = ?",
      [status || null, visit_date || null, visit_time || null, req.params.id]
    );
    res.json({ updated: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Visits (Consultation & Prescription)
app.post("/api/visits", async (req, res) => {
  try {
    const { appointment_id, diagnosis, notes, prescription } = req.body;
    await db.query(
      `INSERT INTO visits (appointment_id, diagnosis, notes, prescription)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE diagnosis=VALUES(diagnosis), notes=VALUES(notes), prescription=VALUES(prescription)`,
      [appointment_id, diagnosis, notes, prescription]
    );
    await db.query("UPDATE appointments SET status = 'done' WHERE id = ?", [appointment_id]);
    res.json({ saved: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Medicines (Pharmacy)
app.get("/api/medicines", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM medicines ORDER BY name");
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/medicines", async (req, res) => {
  try {
    const { name, stock, expiry } = req.body;
    const [result] = await db.query(
      "INSERT INTO medicines (name, stock, expiry) VALUES (?, ?, ?)",
      [name, Math.max(0, Number(stock || 0)), expiry || null]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/medicines/:id", async (req, res) => {
  try {
    const { stock } = req.body;
    await db.query("UPDATE medicines SET stock = ? WHERE id = ?", [Math.max(0, Number(stock || 0)), req.params.id]);
    res.json({ updated: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Bills (Invoices)
app.get("/api/bills", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM bills ORDER BY id DESC");
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/bills", async (req, res) => {
  try {
    const { appointment_id, amount, paid } = req.body;
    const [result] = await db.query(
      "INSERT INTO bills (appointment_id, amount, paid) VALUES (?, ?, ?)",
      [appointment_id, Number(amount || 0), Boolean(paid)]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/bills/:id", async (req, res) => {
  try {
    const { paid } = req.body;
    await db.query("UPDATE bills SET paid = ? WHERE id = ?", [Boolean(paid), req.params.id]);
    res.json({ updated: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(PORT, () => {
  console.log("MedCore Clinic server running at http://localhost:" + PORT);
});
