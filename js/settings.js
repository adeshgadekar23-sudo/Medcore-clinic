/**
 * Smart Clinic & Diagnostic Management System — Settings Module
 * Manages clinic details, admin profile, theme preference, notification toggle & demo reset.
 */
(function () {
  "use strict";

  const { KEYS, get, set, resetDemoData } = window.StorageService;
  const { toast, confirmDialog } = window.UI;

  function loadSettings() {
    const s = get(KEYS.settings, {});
    const theme = get(KEYS.theme, document.documentElement.getAttribute("data-theme") || "light");

    document.getElementById("set-clinic-name").value = s.clinicName || "";
    document.getElementById("set-phone").value = s.phone || "";
    document.getElementById("set-email").value = s.email || "";
    document.getElementById("set-currency").value = s.currencySymbol || "₹";
    document.getElementById("set-address").value = s.address || "";
    document.getElementById("set-admin-name").value = s.adminName || "";
    document.getElementById("set-admin-role").value = s.adminRole || "";
    document.getElementById("set-theme").value = theme;
    document.getElementById("set-notifs").checked = s.notificationsEnabled !== false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadSettings();

    document.getElementById("settings-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = {
        ...get(KEYS.settings, {}),
        clinicName: document.getElementById("set-clinic-name").value.trim(),
        phone: document.getElementById("set-phone").value.trim(),
        email: document.getElementById("set-email").value.trim(),
        currencySymbol: document.getElementById("set-currency").value.trim() || "₹",
        address: document.getElementById("set-address").value.trim(),
        adminName: document.getElementById("set-admin-name").value.trim(),
        adminRole: document.getElementById("set-admin-role").value.trim(),
        notificationsEnabled: document.getElementById("set-notifs").checked
      };

      const nextTheme = document.getElementById("set-theme").value;
      set(KEYS.settings, updated);
      set(KEYS.theme, nextTheme);
      document.documentElement.setAttribute("data-theme", nextTheme);
      window.dispatchEvent(new CustomEvent("scms:themechange", { detail: { theme: nextTheme } }));
      toast("Settings saved! Reloading updated profile...", "success", "Settings Saved");
      setTimeout(() => window.location.reload(), 650);
    });

    document.getElementById("settings-reset-demo")?.addEventListener("click", () => {
      confirmDialog({
        title: "Reset All Demo Data?",
        message: "Restores all patients, doctors, appointments, lab orders, prescriptions, invoices, and settings to the default demo dataset.",
        confirmText: "Reset Everything",
        variant: "danger",
        onConfirm: () => {
          resetDemoData();
          loadSettings();
          toast("All demo records reset to default.", "success", "Reset Complete");
        }
      });
    });
  });
})();