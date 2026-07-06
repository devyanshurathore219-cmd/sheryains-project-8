/* Reports page: report generation + downloads (Phase 1 light version) */
const Reports = (() => {
  function mount() {
    const root = U.$("#view");
    root.innerHTML = "";
    root.appendChild(U.el("div", { class: "page-head" }, [
      U.el("div", {}, [U.el("h1", { text: "Reports" }), U.el("p", { text: "Snapshot of your finances. Export anytime." })]),
      U.el("div", { class: "row", style: { gap: "8px" } }, [
        U.el("button", { class: "btn", onClick: () => window.print(), html: `<i class="fa-solid fa-print"></i> Print` }),
        U.el("button", { class: "btn primary", onClick: () => { location.hash = "#/settings"; }, html: `<i class="fa-solid fa-download"></i> Export options` }),
      ]),
    ]));

    const s = Store.get();
    const inc = s.transactions.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
    const exp = s.transactions.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);

    root.appendChild(U.el("div", { class: "a-grid" }, [
      stat("Total income", Currency.format(inc)),
      stat("Total expense", Currency.format(exp)),
      stat("Net", Currency.format(inc - exp)),
      stat("Transactions", String(s.transactions.length)),
    ]));

    const list = s.transactions.slice(0, 30);
    root.appendChild(U.el("section", { class: "card card-pad", style: { marginTop: "18px" } }, [
      U.el("div", { class: "section-title", text: "Recent transactions" }),
      U.el("table", { style: { width: "100%", borderCollapse: "collapse", marginTop: "8px", fontSize: "13.5px" } }, [
        U.el("thead", {}, [U.el("tr", {}, ["Date","Type","Category","Description","Amount"].map((h) => U.el("th", { style: { textAlign: "left", padding: "8px 6px", color: "var(--muted-2)", fontWeight: 600, borderBottom: "1px solid var(--border)" }, text: h })))]),
        U.el("tbody", {}, list.map((t) => U.el("tr", {}, [
          td(U.fmtDate(t.date)), td(t.type), td(t.category), td(t.description || "—"),
          U.el("td", { style: { padding: "8px 6px", borderBottom: "1px solid var(--border)", color: t.type === "income" ? "var(--green)" : "var(--red)", fontWeight: 700, textAlign: "right" }, text: `${t.type === "income" ? "+" : "−"} ${Currency.format(t.amount)}` }),
        ]))),
      ]),
    ]));
  }
  function td(text) { return U.el("td", { style: { padding: "8px 6px", borderBottom: "1px solid var(--border)" }, text: text }); }
  function stat(lbl, val) { return U.el("div", { class: "a-stat" }, [U.el("div", { class: "lbl", text: lbl }), U.el("div", { class: "val", text: val })]); }
  function unmount() {}
  return { mount, unmount };
})();
window.Reports = Reports;
