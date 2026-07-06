const Theme = (() => {
  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    const btn = U.$("#themeBtn i");
    if (btn) btn.className = theme === "dark" ? "fa-solid fa-moon" : "fa-solid fa-sun";
  }
  function toggle() {
    const s = Store.get().settings;
    const next = s.theme === "dark" ? "light" : "dark";
    Store.set({ settings: { ...s, theme: next } });
    apply(next);
    Notify.success(`Switched to ${next} mode`);
    window.dispatchEvent(new Event("theme:changed"));
  }
  function init() {
    apply(Store.get().settings.theme || "dark");
    const btn = U.$("#themeBtn");
    btn?.addEventListener("click", toggle);
  }
  return { init, apply, toggle };
})();
window.Theme = Theme;
