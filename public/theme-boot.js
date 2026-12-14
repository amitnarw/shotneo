// Theme before first paint: a saved choice wins, otherwise follow the OS.
// Lives in public/ as a separate file because the site's CSP only allows
// same-origin scripts (script-src 'self'); an inline script would be blocked.
// Keep the storage key in sync with src/app/LandingScreen.tsx (THEME_KEY).
(function () {
  var theme = "light";
  try {
    var saved = window.localStorage.getItem("shotneo.ui.theme");
    if (saved === "light" || saved === "dark") {
      theme = saved;
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      theme = "dark";
    }
  } catch (e) {
    /* storage blocked: fall through to the OS preference above */
  }
  document.documentElement.setAttribute("data-theme", theme);
})();
