const Settings = (() => {
  function mount() {
    const root = U.$("#view");
    root.innerHTML = "";
    const s = Store.get().settings;

    root.appendChild(U.el("div", { class: "page-head" }, [U.el("div", {}, [U.el("h1", { text: "Settings" }), U.el("p", { text: "Customize FinTrack and manage your data." })])]));

    const grid = U.el("div", { class: "grid", style: { gridTemplateColumns: "1fr 1fr" } }, [
      card("Appearance", [
        rowToggle("Dark mode", s.theme === "dark", (v) => { Store.set({ settings: { ...Store.get().settings, theme: v ? "dark" : "light" } }); Theme.apply(v ? "dark" : "light"); window.dispatchEvent(new Event("theme:changed")); }),
        rowToggle("Animations", s.animations !== false, (v) => Store.set({ settings: { ...Store.get().settings, animations: v } })),
        rowToggle("Notifications", s.notifications !== false, (v) => Store.set({ settings: { ...Store.get().settings, notifications: v } })),
      ]),
      card("Preferences", [
        rowSelect("Currency", s.currency, Currency.list(), (v) => { Store.set({ settings: { ...Store.get().settings, currency: v } }); const sel = U.$("#currencySel"); if (sel) sel.value = v; window.dispatchEvent(new Event("currency:changed")); }),
      ]),
      card("Data", [
        U.el("div", { class: "row", style: { flexWrap: "wrap", gap: "8px" } }, [
          U.el("button", { class: "btn", onClick: exportJSON, html: `<i class="fa-solid fa-download"></i> Export JSON` }),
          U.el("button", { class: "btn", onClick: exportCSV, html: `<i class="fa-solid fa-file-csv"></i> Export CSV` }),
          U.el("label", { class: "btn", style: { cursor: "pointer" } }, [
            U.el("i", { class: "fa-solid fa-upload" }),
            document.createTextNode(" Import JSON"),
            U.el("input", { type: "file", accept: "application/json", style: { display: "none" }, onChange: importJSON }),
          ]),
          U.el("button", { class: "btn danger", onClick: confirmReset, html: `<i class="fa-solid fa-trash"></i> Reset all data` }),
        ]),
      ]),
      card("About", [
        U.el("p", { style: { color: "var(--muted)", fontSize: "13.5px", margin: 0 }, text: "FinTrack Pro is a private, browser-local personal finance tracker. No accounts, no servers — your data never leaves this device." }),
        U.el("p", { style: { color: "var(--muted-2)", fontSize: "12px", marginTop: "8px" }, text: "Version 1.0 · Phase 1" }),
      ]),
    ]);
    root.appendChild(grid);
  }

  function card(title, children) {
    return U.el("section", { class: "card card-pad", style: { display: "grid", gap: "12px" } }, [
      U.el("div", { class: "section-title", text: title }),
      ...children,
    ]);
  }
  function rowToggle(label, checked, onChange) {
    return U.el("div", { class: "spread" }, [
      U.el("span", { text: label, style: { fontSize: "14px" } }),
      U.el("label", { class: "switch" }, [
        U.el("input", { type: "checkbox", checked, onChange: (e) => onChange(e.target.checked) }),
        U.el("span", { class: "track" }),
        U.el("span", { class: "thumb" }),
      ]),
    ]);
  }
  function rowSelect(label, value, options, onChange) {
    return U.el("div", { class: "spread" }, [
      U.el("span", { text: label, style: { fontSize: "14px" } }),
      U.el("select", { class: "select", onChange: (e) => onChange(e.target.value) },
        options.map((o) => U.el("option", { value: o, selected: o === value, text: o }))),
    ]);
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(Store.get(), null, 2)], { type: "application/json" });
    download(blob, "fintrack-export.json");
    Notify.success("Exported JSON");
  }
  function exportCSV() {
    const rows = [["id","type","amount","currency","category","method","date","description","tags","notes","recurring"]];
    for (const t of Store.get().transactions) {
      rows.push([t.id, t.type, t.amount, "INR", t.category, t.method, t.date, (t.description||"").replace(/"/g,'""'), (t.tags||[]).join("|"), (t.notes||"").replace(/"/g,'""'), t.recurring ? "yes" : "no"]);
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "")}"`).join(",")).join("\n");
    download(new Blob([csv], { type: "text/csv" }), "fintrack-transactions.csv");
    Notify.success("Exported CSV");
  }
  function importJSON(e) {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(reader.result);
        Store.importJSON(obj);
        Notify.success("Imported successfully");
      } catch (err) {
        Notify.error("Invalid JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }
  function confirmReset() {
    if (!confirm("Reset all FinTrack data? This cannot be undone.")) return;
    Store.reset();
    Notify.warn("All data cleared");
  }
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function unmount() {}
  return { mount, unmount };
})();
window.Settings = Settings;
