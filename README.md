# MedCore Clinic — 3D Clinical Operations Dashboard

Created & Designed by **Adesh Gadekar**  
Live Demo: [medcore-clinic-psi.vercel.app](https://medcore-clinic-psi.vercel.app)

## Features & Design
- **Home Page (`index.html`)**: Clean top bar, cinematic soft-lit clinic hero with two action buttons, and a dark obsidian **Three.js `0.160.0` 3D beating human heart particle & line network** with **GSAP `3.12.5`** animations and a **Reduce Motion** toggle.
- **Login Page (`login.html`)**: Obsidian split-screen sign-in paired with the procedural 3D human heart particle network and role-based access (`admin`, `doctor`, `reception`).
- **Simple, Readable Dashboard (`pages/`)**: Fixed sidebar + top bar, low scrolling, covering **Today's Queue**, **Patients**, **Appointments**, **Doctors**, **Consultation (Printable Rx)**, **Pharmacy (Low-Stock & Expiry Alerts)**, **Billing (Printable Receipts)**, **Reports (Chart.js)**, and **Settings**.

## Tech Stack
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Three.js `0.160.0`, GSAP `3.12.5`, Chart.js, Lucide Icons.
- **Backend**: Node.js + Express (`server/server.js`).
- **Database**: MySQL 8 (`database/schema.sql`, `database/sample-data.sql`) with tables for `users`, `patients`, `doctors`, `appointments`, `visits`, `medicines`, and `bills`.
- **Static Demo Mode**: Browser `localStorage` (`js/store.js`) powers instant live preview on Vercel with dummy patient data.

## Image & Visual Sources (Copyright-Free)
- `assets/images/home-hero.png` — Original AI-generated architectural clinic artwork created specifically for MedCore Clinic.
- `assets/images/3d/*.svg` & `assets/images/bg/*.svg` — Original custom SVG illustrations created for this project.
- 3D Human Heart Particle Network (`js/heart3d.js`) — Procedural WebGL geometry via Three.js `0.160.0` (MIT Licence).

## Running the Express + MySQL Backend Locally
1. Run `database/schema.sql` and `database/sample-data.sql` in MySQL Workbench or CLI.
2. Copy `server/.env.example` to `server/.env` and enter your local MySQL credentials (`.env` is gitignored).
3. Start the server:
   ```bash
   cd server
   npm install
   npm start

pwd
git status -s
git log -1 --oneline
cat <<'EOF' > README.md
# MedCore Clinic Management System

A modern full-stack clinic management web application featuring a cinematic landing page, a procedural 3D beating human heart particle network (Three.js + GSAP), a clean role-based clinical dashboard, and a Node.js + Express + MySQL backend.

## Pages & Features
- **Home (`index.html`)** — Soft-lit architectural hero, interactive 3D human heart particle & line network (`js/heart3d.js`), and quick access to the portal.
- **Login (`login.html`)** — Role-based access (`Admin`, `Doctor`, `Reception`) over the live 3D particle heart backdrop.
- **Dashboard (`pages/`)** — **Today's Queue**, **Patients**, **Appointments**, **Doctors**, **Consultation (Printable Rx)**, **Pharmacy (Low-Stock & Expiry Alerts)**, **Billing (GST & Printable Receipts)**, **Reports (Chart.js)**, and **Settings**.

## Tech Stack
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Three.js `0.160.0`, GSAP `3.12.5`, Chart.js, Lucide Icons.
- **Backend**: Node.js + Express (`server/server.js`) with parameterized SQL queries.
- **Database**: MySQL 8 (`database/schema.sql`, `database/sample-data.sql`) with tables for `users`, `patients`, `doctors`, `appointments`, `visits`, `medicines`, and `bills`.
- **Static Demo Mode**: Browser `localStorage` (`js/store.js`) powers instant live preview on Vercel with dummy patient data.

## Image & Visual Sources (Copyright-Free)
- `assets/images/home-hero.png` — Original AI-generated architectural clinic artwork created specifically for MedCore Clinic.
- `assets/images/3d/*.svg` & `assets/images/bg/*.svg` — Original custom SVG illustrations created for this project.
- 3D Human Heart Particle Network (`js/heart3d.js`) — Procedural WebGL geometry via Three.js `0.160.0` (MIT License).

## Running the Express + MySQL Backend Locally
1. Run `database/schema.sql` and `database/sample-data.sql` in MySQL Workbench or CLI.
2. Copy `server/.env.example` to `server/.env` and enter your local MySQL credentials (`.env` is gitignored — never commit passwords).
3. Start the server:

    cd server
    npm install
    npm start

4. Open `http://localhost:3000` in your browser.
