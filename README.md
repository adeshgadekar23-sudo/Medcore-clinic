# MedCore Clinic Management System

A modern clinic management web application featuring a cinematic landing page, a 3D beating human heart particle network (Three.js + GSAP), a clean role-based clinical dashboard, and a relational MySQL 8 database schema.

## Live Demo
- Deployed on Vercel: https://medcore-clinic-psi.vercel.app

## Pages & Features
- **Home (`index.html`)** — Soft-lit architectural hero, interactive 3D human heart particle & line network (`js/heart3d.js`), and quick access to the clinical portal.
- **Login (`login.html`)** — Role-based access (`Admin`, `Doctor`, `Reception`) over the live 3D particle heart backdrop.
- **Dashboard (`pages/`)** — **Today's Queue**, **Patients**, **Appointments**, **Doctors**, **Consultation (Printable Rx)**, **Pharmacy (Low-Stock & Expiry Alerts)**, **Billing (GST & Printable Receipts)**, **Reports (Chart.js)**, and **Settings**.

## Tech Stack
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Three.js `0.160.0`, GSAP `3.12.5`, Chart.js, Lucide Icons.
- **Storage (Live Demo)**: Browser `localStorage` (`js/store.js`) with dummy patient data for instant use on Vercel.
- **Database Blueprint**: MySQL 8 (`database/schema.sql`, `database/sample-data.sql`) with tables for `users`, `patients`, `doctors`, `appointments`, `visits`, `medicines`, and `bills`.

## Visual Assets & Credits
- `assets/images/home-hero.png` — Custom architectural clinic artwork created exclusively for MedCore Clinic.
- `assets/images/3d/*.svg` & `assets/images/bg/*.svg` — Custom vector illustrations created for this project.
- 3D Human Heart Particle Network (`js/heart3d.js`) — Procedural WebGL geometry built with Three.js `0.160.0` (MIT License).

## Running Locally
1. Open the folder in VS Code and launch `index.html` with **Live Server** (or deploy directly on Vercel).
2. Optional MySQL setup: run `database/schema.sql` and `database/sample-data.sql` in MySQL Workbench to explore the relational tables.
