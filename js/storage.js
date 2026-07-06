/* Local-storage backed store with autosave + event bus */
const Store = (() => {
  const KEY = "fintrack:v1";
  const VERSION = 1;
  const CLEAN_FLAG = "fintrack:demoCleared:v1";

  const DEFAULT = {
    version: VERSION,
    profile: { name: "Aman", currency: "INR" },
    settings: { theme: "dark", accent: "#3B82F6", currency: "INR", sound: false, autosave: true, notifications: true },
    transactions: [],
    budgets: [],
    goals: [],
    seeded: false,
  };

  let state = load();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT);
      const parsed = JSON.parse(raw);
      const merged = { ...structuredClone(DEFAULT), ...parsed };
      // One-time cleanup: previous builds auto-seeded demo data. Wipe it once
      // so returning users also start empty until they add or import data.
      if (!localStorage.getItem(CLEAN_FLAG) && merged.seeded) {
        merged.transactions = [];
        merged.budgets = [];
        merged.goals = [];
        merged.seeded = false;
        localStorage.setItem(CLEAN_FLAG, "1");
        try { localStorage.setItem(KEY, JSON.stringify(merged)); } catch {}
      } else if (!localStorage.getItem(CLEAN_FLAG)) {
        localStorage.setItem(CLEAN_FLAG, "1");
      }
      return merged;
    } catch (e) {
      console.warn("Store load failed", e);
      return structuredClone(DEFAULT);
    }
  }

  const persist = U.debounce(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn("Store save failed", e); }
  }, 120);

  function emit() {
    listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
  }

  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function get() { return state; }
  function set(patch) { state = { ...state, ...patch }; persist(); emit(); }

  // Transactions
  function addTx(tx) {
    const t = { id: U.uid(), favorite: false, archived: false, createdAt: new Date().toISOString(), ...tx };
    state.transactions.unshift(t);
    persist(); emit();
    return t;
  }
  function updateTx(id, patch) {
    const i = state.transactions.findIndex((t) => t.id === id);
    if (i === -1) return null;
    state.transactions[i] = { ...state.transactions[i], ...patch };
    persist(); emit();
    return state.transactions[i];
  }
  function removeTx(id) {
    const i = state.transactions.findIndex((t) => t.id === id);
    if (i === -1) return null;
    const [removed] = state.transactions.splice(i, 1);
    persist(); emit();
    return { removed, index: i };
  }
  function restoreTx(item, index) {
    state.transactions.splice(Math.min(index, state.transactions.length), 0, item);
    persist(); emit();
  }
  function duplicateTx(id) {
    const t = state.transactions.find((x) => x.id === id);
    if (!t) return null;
    return addTx({ ...t, id: undefined, createdAt: undefined, description: t.description + " (copy)" });
  }
  function toggleFav(id) {
    const t = state.transactions.find((x) => x.id === id);
    if (!t) return;
    t.favorite = !t.favorite;
    persist(); emit();
  }

  function reset() {
    state = structuredClone(DEFAULT);
    persist(); emit();
  }

  function importJSON(json) {
    if (!json || typeof json !== "object" || !Array.isArray(json.transactions)) throw new Error("Invalid file shape");
    state = { ...structuredClone(DEFAULT), ...json, version: VERSION };
    persist(); emit();
  }

  function seedDemoIfEmpty() {
    if (state.seeded || state.transactions.length) return;
    const today = new Date();
    const days = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
    const samples = [
      { type: "income", amount: 85000, category: "Salary", description: "Monthly salary", method: "Bank Transfer", date: days(2), tags: ["work"] },
      { type: "expense", amount: 1899, category: "Food", description: "Sushi w/ team", method: "Credit Card", date: days(1), tags: ["dining"] },
      { type: "expense", amount: 12999, category: "Shopping", description: "Running shoes", method: "UPI", date: days(3), tags: ["fitness"] },
      { type: "expense", amount: 8200, category: "Rent", description: "Co-living rent share", method: "Bank Transfer", date: days(5), tags: ["housing"] },
      { type: "expense", amount: 549, category: "Transport", description: "Cab to airport", method: "UPI", date: days(6) },
      { type: "expense", amount: 1499, category: "Subscriptions", description: "Streaming bundle", method: "Credit Card", date: days(8) },
      { type: "income", amount: 12500, category: "Freelance", description: "Logo project", method: "Wallet", date: days(10), tags: ["design"] },
      { type: "expense", amount: 320, category: "Coffee", description: "Pour over", method: "Cash", date: days(0) },
      { type: "expense", amount: 4200, category: "Groceries", description: "Weekly groceries", method: "Debit Card", date: days(4) },
      { type: "expense", amount: 2100, category: "Health", description: "Pharmacy", method: "UPI", date: days(12) },
      { type: "expense", amount: 690, category: "Entertainment", description: "Movie + popcorn", method: "Credit Card", date: days(14) },
      { type: "income", amount: 4200, category: "Refund", description: "Refund on order", method: "Wallet", date: days(15) },
      { type: "expense", amount: 3300, category: "Utilities", description: "Electricity bill", method: "Bank Transfer", date: days(18) },
      { type: "expense", amount: 2899, category: "Food", description: "Birthday dinner", method: "Credit Card", date: days(21) },
      { type: "expense", amount: 999, category: "Transport", description: "Fuel", method: "Debit Card", date: days(24) },
    ];
    samples.forEach((s) => addTx(s));
    state.budgets = [
      { id: U.uid(), category: "Food", limit: 12000 },
      { id: U.uid(), category: "Shopping", limit: 15000 },
      { id: U.uid(), category: "Transport", limit: 6000 },
    ];
    state.goals = [
      { id: U.uid(), name: "Emergency Fund", target: 200000, current: 86000, kind: "emergency" },
      { id: U.uid(), name: "Vacation - Bali", target: 120000, current: 24000, kind: "vacation" },
    ];
    state.seeded = true;
    persist(); emit();
  }

  return {
    get, set, subscribe,
    addTx, updateTx, removeTx, restoreTx, duplicateTx, toggleFav,
    reset, importJSON, seedDemoIfEmpty,
  };
})();
window.Store = Store;