/* Hash router, boot, keyboard shortcuts */
const App = (() => {
  const routes = {
    dashboard: Dashboard,
    transactions: Transactions,
    analytics: Analytics,
    budgets: Budget,
    goals: Goals,
    reports: Reports,
    settings: Settings,
    profile: Profile,
  };
  let current = null;

  function parse() {
    const hash = location.hash || "#/dashboard";
    const key = hash.replace(/^#\/?/, "").split("/")[0] || "dashboard";
    return routes[key] ? key : "dashboard";
  }

  function go() {
    const key = parse();
    current?.unmount?.();
    Charts.destroyAll();
    document.querySelectorAll("[data-route]").forEach((a) => a.classList.toggle("active", a.dataset.route === key));
    const view = U.$("#view");
    view.classList.remove("fade-in");
    void view.offsetWidth;
    view.classList.add("fade-in");
    routes[key].mount();
    current = routes[key];
    view.focus({ preventScroll: true });
    U.$("#sidebar")?.classList.remove("open");
  }

  function requireAuth() {
    const SESSION_KEY = "fintrack:session";
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) { location.replace("./auth.html"); return null; }
    try { return JSON.parse(raw); } catch { location.replace("./auth.html"); return null; }
  }

  function logout() {
    localStorage.removeItem("fintrack:session");
    sessionStorage.removeItem("fintrack:session");
    location.replace("./auth.html");
  }

  function boot() {
    const session = requireAuth();
    if (!session) return;

    // Sync session name into profile (without seeding demo data)
    const s = Store.get();
    if (session.name && s.profile.name !== session.name) {
      Store.set({ profile: { ...s.profile, name: session.name, email: session.email } });
    }

    Theme.init();

    // Top-bar setup
    U.$("#greeting").textContent = `${U.greetingText()}, ${Store.get().profile.name || "there"} 👋`;
    U.$("#today").textContent = U.todayLong();

    const sel = U.$("#currencySel");
    sel.value = Store.get().settings.currency || "INR";
    sel.addEventListener("change", () => {
      const s = Store.get().settings;
      Store.set({ settings: { ...s, currency: sel.value } });
      window.dispatchEvent(new Event("currency:changed"));
    });

    U.$("#fab")?.addEventListener("click", (e) => { U.ripple(e); Transactions.openModal(); });
    U.$("#fabMobile")?.addEventListener("click", () => Transactions.openModal());
    U.$("#menuBtn")?.addEventListener("click", () => U.$("#sidebar").classList.toggle("open"));
    U.$("#bellBtn")?.addEventListener("click", () => Notify.info("You're all caught up — no new alerts."));

    // Avatar → logout
    const avatar = document.querySelector(".avatar");
    if (avatar) {
      const initial = (Store.get().profile.name || "U").trim().charAt(0).toUpperCase();
      avatar.textContent = initial;
      avatar.title = `Signed in as ${Store.get().profile.name || "User"} — click to sign out`;
      avatar.style.cursor = "pointer";
      avatar.addEventListener("click", () => {
        if (confirm("Sign out of FinTrack Pro?")) logout();
      });
    }

    // Global search
    const search = U.$("#globalSearch");
    search?.addEventListener("input", U.debounce(() => {
      if (parse() !== "transactions") location.hash = "#/transactions";
      Transactions.setSearch(search.value);
    }, 180));

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      const inField = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
      if (inField) return;
      if (e.key === "/") { e.preventDefault(); search?.focus(); }
      else if (e.key.toLowerCase() === "n") { e.preventDefault(); Transactions.openModal(); }
      else if (e.key.toLowerCase() === "d") location.hash = "#/dashboard";
      else if (e.key.toLowerCase() === "t") location.hash = "#/transactions";
      else if (e.key.toLowerCase() === "a") location.hash = "#/analytics";
    });

    window.addEventListener("hashchange", go);
    if (!location.hash) location.hash = "#/dashboard";
    go();

    // Friendly first-load toast
    setTimeout(() => Notify.info("Tip: press / to search, N to add a transaction."), 800);
  }

  document.addEventListener("DOMContentLoaded", boot);
  return { go };
})();
window.App = App;
