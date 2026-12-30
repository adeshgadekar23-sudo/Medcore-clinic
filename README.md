# MedCore Clinic — 3D Clinical Operations Dashboard

Created & Designed by **Adesh Gadekar**  
Live Demo: [medcore-clinic-psi.vercel.app](https://medcore-clinic-psi.vercel.app)

## Overview
A multi-page, role-based clinic administration dashboard built with **HTML5, CSS3, Vanilla JavaScript (ES6+), Three.js `0.160.0`, GSAP `3.12.5`, and Chart.js** — zero frameworks or build tools.

- **Design System:** Deep Navy `#07131F`, Teal `#19C3B1`, Soft White `#EAF6F6`, Coral `#FF6B5E` alerts, glass panels, animated borders, fixed top bar & sidebar, Reduce Motion toggle, Light/Dark mode, and desktop-scaled mobile viewport (`width=1280`).
- **3D Login & Welcome Scene:** Rotating DNA double helix, glowing ECG heartbeat line, floating 3D medical cross & capsules, slow camera drift, and automatic CSS/SVG fallback if WebGL is unavailable.
- **Database Blueprint:** Includes MySQL 8 schema (`database/schema.sql`) and sample seed data (`database/sample-data.sql`). The live static Vercel demo persists state in browser `localStorage` (`js/store.js`) using the same 7-table relational model (`staff`, `patients`, `doctors`, `appointments`, `visits`, `medicines`, `invoices`).

## Pages & Role Access (10 Pages)

| Page | File | Roles | Key Features |
| :--- | :--- | :--- | :--- |
| **Login** | `login.html` | Public | 3D clinic scene, 1-click Admin/Doctor/Reception demo sign-in |
| **Today's Queue** | `index.html` | Admin, Doctor, Reception | Live tokens, Call Next, status transitions, Walk-in modal |
| **Patients** | `pages/patients.html` | Admin, Doctor, Reception | Search, Add/Edit/Delete CRUD, role-filtered visit history |
| **Appointments** | `pages/appointments.html` | Admin, Doctor, Reception | Book, reschedule with auto-token, cancel, List & Calendar views |
| **Doctors** | `pages/doctors.html` | Admin, Doctor, Reception | Specialist profiles, ₹ consultation fees, schedules |
| **Consultation** | `pages/consultation.html` | Admin, Doctor | Diagnosis, clinical notes, printable prescription (Rx) |
| **Pharmacy** | `pages/pharmacy.html` | Admin, Doctor, Reception | Medicine stock, low-stock (<15) & expiry (≤30d) coral alerts |
| **Billing** | `pages/billing.html` | Admin, Reception | Invoices, Paid/Unpaid toggle, printable ₹ receipt |
| **Reports** | `pages/reports.html` | Admin | Daily appointments & revenue Chart.js analytics |
| **Settings** | `pages/settings.html` | All (Admin manages staff) | Staff roles, theme & motion preferences, demo reset |

## Demo Accounts
- **Admin:** `admin@medcore.clinic` (all 9 workspace pages)
- **Doctor:** `doctor@medcore.clinic` (no Billing or Reports)
- **Reception:** `reception@medcore.clinic` (no Consultation or Reports)

> *Note: Client-side role switching and `localStorage` persistence are intended for portfolio demonstration only; connect `database/schema.sql` to a backend API for production use.*
