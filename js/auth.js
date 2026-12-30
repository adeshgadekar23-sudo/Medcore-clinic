/* MedCore Clinic — Role-Based Demo Auth & Menu Permissions */
(function () {
  "use strict";

  const SESSION_KEY = "mc3d_v1_session";
  const BASE = window.location.pathname.includes("/pages/") ? "../" : "./";

  const ROLE_MENUS = {
    admin: [
      { group: "Operations", key: "queue",        label: "Today's Queue", icon: "activity",       href: "pages/queue.html" },
      { group: "Operations", key: "patients",     label: "Patients",      icon: "users",          href: "pages/patients.html" },
      { group: "Operations", key: "appointments", label: "Appointments",  icon: "calendar",       href: "pages/appointments.html" },
      { group: "Operations", key: "doctors",      label: "Doctors",       icon: "stethoscope",    href: "pages/doctors.html" },
      { group: "Clinical",   key: "consultation", label: "Consultation",  icon: "clipboard-plus", href: "pages/consultation.html" },
      { group: "Clinical",   key: "pharmacy",     label: "Pharmacy",      icon: "pill",           href: "pages/pharmacy.html" },
      { group: "Finance",    key: "billing",      label: "Billing",       icon: "receipt",        href: "pages/billing.html" },
      { group: "Finance",    key: "reports",      label: "Reports",       icon: "bar-chart-3",    href: "pages/reports.html" },
      { group: "System",     key: "settings",     label: "Settings",      icon: "settings",       href: "pages/settings.html" }
    ],
    doctor: [
      { group: "Operations", key: "queue",        label: "Today's Queue", icon: "activity",       href: "pages/queue.html" },
      { group: "Operations", key: "patients",     label: "Patients",      icon: "users",          href: "pages/patients.html" },
      { group: "Operations", key: "appointments", label: "Appointments",  icon: "calendar",       href: "pages/appointments.html" },
      { group: "Operations", key: "doctors",      label: "Doctors",       icon: "stethoscope",    href: "pages/doctors.html" },
      { group: "Clinical",   key: "consultation", label: "Consultation",  icon: "clipboard-plus", href: "pages/consultation.html" },
      { group: "Clinical",   key: "pharmacy",     label: "Pharmacy",      icon: "pill",           href: "pages/pharmacy.html" },
      { group: "System",     key: "settings",     label: "Settings",      icon: "settings",       href: "pages/settings.html" }
    ],
    reception: [
      { group: "Operations", key: "queue",        label: "Today's Queue", icon: "activity",       href: "pages/queue.html" },
      { group: "Operations", key: "patients",     label: "Patients",      icon: "users",          href: "pages/patients.html" },
      { group: "Operations", key: "appointments", label: "Appointments",  icon: "calendar",       href: "pages/appointments.html" },
      { group: "Operations", key: "doctors",      label: "Doctors",       icon: "stethoscope",    href: "pages/doctors.html" },
      { group: "Clinical",   key: "pharmacy",     label: "Pharmacy",      icon: "pill",           href: "pages/pharmacy.html" },
      { group: "Finance",    key: "billing",      label: "Billing",       icon: "receipt",        href: "pages/billing.html" },
      { group: "System",     key: "settings",     label: "Settings",      icon: "settings",       href: "pages/settings.html" }
    ]
  };

  function signInByEmail(email) {
    const list = window.MedCoreStore.getAll("staff");
    const found = list.find(function (s) { return s.email.toLowerCase() === (email || "").toLowerCase(); });
    if (!found) throw new Error("No staff account found for that email. Try admin@medcore.clinic, doctor@medcore.clinic, or reception@medcore.clinic.");
    localStorage.setItem(SESSION_KEY, JSON.stringify(found));
    return found;
  }

  function signInByRole(role) {
    const list = window.MedCoreStore.getAll("staff");
    const found = list.find(function (s) { return s.role === role; }) || list[0];
    localStorage.setItem(SESSION_KEY, JSON.stringify(found));
    return found;
  }

  function getStaffProfile() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch (e) { return null; }
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = BASE + "login.html";
  }

  function requireAuth(allowedRoles) {
    const staff = getStaffProfile();
    if (!staff) {
      window.location.href = BASE + "login.html";
      return null;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(staff.role)) {
      alert("Access restricted for role: " + staff.role);
      window.location.href = BASE + "pages/queue.html";
      return null;
    }
    return staff;
  }

  window.MedCoreAuth = { BASE, ROLE_MENUS, signInByEmail, signInByRole, getStaffProfile, signOut, requireAuth };
})();
