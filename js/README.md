# MedCore — Smart Clinic & Diagnostic Management System

A modern, responsive, multi-page healthcare SaaS administration dashboard built purely with **HTML5, CSS3, Vanilla JavaScript (ES6+), Chart.js, Lucide Icons, and LocalStorage** — zero frameworks, zero backend required.

> **Demo Notice:** All patient profiles, doctor records, appointments, diagnostic test results, prescriptions, and invoices are **strictly fictional demonstration data** stored locally in your browser's `LocalStorage`.

## Features

- **Dashboard (`index.html`)** — 6 live KPI cards, 3 theme-aware Chart.js visualizations (with 6M / 12M toggle), sortable & filterable Recent Appointments table, Upcoming Visits, Recent Activities, CSV export, and Reset Demo Data control.
- **Patient Management (`pages/patients.html`)** — Auto-generated IDs (`PAT-XXXX`), Add/Edit/Delete CRUD with confirmation dialogs, search, gender & blood-group filtering, sorting, pagination, full profile modals with linked appointments & lab history, and CSV export.
- **Doctor Management (`pages/doctors.html`)** — Full CRUD for specialists, specialization & status filtering, consultation fees (₹), available timings, pagination, and profile modals with assigned appointments.
- **Appointment Management (`pages/appointments.html`)** — Book, reschedule, cancel, and delete appointments with **duplicate doctor/time-slot conflict prevention**, plus **List View & Monthly Calendar View** toggle.
- **Laboratory Management (`pages/laboratory.html`)** — Diagnostic test catalog CRUD (CBC, Hemoglobin, Thyroid Profile, LFT, KFT, Blood Sugar, HbA1c, Urine Routine), patient test registration, sample collection & processing workflow, demo result entry, and printable lab reports.
- **Prescription Management (`pages/prescriptions.html`)** — Fictional doctor-entered prescription ledger with dosage, frequency, duration, instructions, printable prescription sheet, and CSV export.
- **Billing & Invoices (`pages/billing.html`)** — Create/edit invoices with automatic total calculation, payment status tracking (`Paid`, `Partially Paid`, `Unpaid`), live summary KPIs, CSV export, and **Print / Save as PDF** invoice view.
- **Reports & Analytics (`pages/reports.html`)** — Interactive Chart.js dashboards for patient registrations, diagnostic test distribution, monthly revenue, and live appointment statuses with CSV export.
- **Settings (`pages/settings.html`)** — Editable clinic details, admin profile, default light/dark theme, notification preferences, and full demo data reset.
- **Core UX** — Collapsible desktop sidebar, mobile off-canvas drawer, light/dark mode toggle, global search (`/` shortcut), notification center, toast notifications, accessible modals, and keyboard (`Esc`) support.

## Tech Stack

- **Frontend:** HTML5, CSS3 (Custom Properties / Grid / Flexbox), Vanilla JavaScript (ES6+)
- **Charts:** [Chart.js](https://www.chartjs.org/)
- **Icons:** [Lucide Icons](https://lucide.dev/)
- **Persistence:** Browser `LocalStorage` (`scms_v1_*` keys)

## Folder Structure

```text
smart-clinic-system/
├── index.html
├── README.md
├── assets/
│   ├── icons/favicon.svg
│   └── images/
├── css/
│   ├── style.css
│   ├── components.css
│   ├── dashboard.css
│   └── responsive.css
├── js/
│   ├── storage.js
│   ├── app.js
│   ├── dashboard.js
│   ├── patients.js
│   ├── doctors.js
│   ├── appointments.js
│   ├── laboratory.js
│   ├── prescriptions.js
│   ├── billing.js
│   ├── reports.js
│   └── settings.js
└── pages/
    ├── patients.html
    ├── doctors.html
    ├── appointments.html
    ├── laboratory.html
    ├── prescriptions.html
    ├── billing.html
    ├── reports.html
    └── settings.htmls