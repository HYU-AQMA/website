(() => {
  const root = document.documentElement;
  const key = "aqma-theme";
  const meta = document.querySelector('meta[name="theme-color"]');
  const moon = '<path d="M20.2 14A8.4 8.4 0 0 1 10 3.8 8.6 8.6 0 1 0 20.2 14Z"/>';
  const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>';
  let preference = null;

  function readPreference() {
    try {
      const stored = localStorage.getItem(key);
      return stored === "light" || stored === "dark" ? stored : null;
    } catch {
      return null;
    }
  }

  function updateButton() {
    const button = document.querySelector("button.theme-toggle");
    if (!button) return;
    const dark = root.dataset.theme === "dark";
    const ko = root.lang !== "en";
    button.setAttribute("aria-label", ko ? "다크 모드" : "Dark mode");
    button.setAttribute("aria-pressed", String(dark));
    button.title = dark
      ? (ko ? "라이트 모드로 전환" : "Switch to light mode")
      : (ko ? "다크 모드로 전환" : "Switch to dark mode");
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      (dark ? sun : moon) + '</svg>';
  }

  function apply() {
    const theme = preference ?? "dark";
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    meta.content = theme === "dark" ? "#101014" : "#ffffff";
    updateButton();
    window.dispatchEvent(new Event("aqma-themechange"));
  }

  preference = readPreference();
  apply();
  window.AQMA_THEME = { updateButton };
  document.addEventListener("click", event => {
    if (!event.target.closest?.("button.theme-toggle")) return;
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(key, preference); } catch { /* Use this tab's choice. */ }
    apply();
  });
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    preference = readPreference();
    apply();
  });
})();
