/* ==========================================================================
   MEDCORE CLINIC - MOBILE DRAWER TOGGLE
   Link this file on index.html and all sub-pages:
   <script src="js/mobile-drawer.js"></script>
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.querySelector(".sidebar, #app-sidebar, aside");
  const header = document.querySelector("header, .topbar, .header, .page-header");
  if (!sidebar || !header) return;

  // Prevent duplicate buttons if script is loaded twice
  if (document.querySelector(".mobile-menu-btn")) return;

  // Create dark overlay
  const overlay = document.createElement("div");
  overlay.className = "mobile-drawer-overlay";
  document.body.appendChild(overlay);

  // Create hamburger button (☰)
  const menuBtn = document.createElement("button");
  menuBtn.type = "button";
  menuBtn.className = "mobile-menu-btn";
  menuBtn.setAttribute("aria-label", "Open Menu");
  menuBtn.innerHTML = "&#9776;";
  header.prepend(menuBtn);

  const toggleDrawer = (open) => {
    sidebar.classList.toggle("drawer-open", open);
    overlay.classList.toggle("active", open);
  };

  menuBtn.addEventListener("click", () => {
    toggleDrawer(!sidebar.classList.contains("drawer-open"));
  });

  overlay.addEventListener("click", () => toggleDrawer(false));

  // Auto-close drawer when a link is tapped
  sidebar.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => toggleDrawer(false));
  });
});