const Analytics = (() => {
  let unsub = null;

  function compute(state) {
    const tx = state.transactions;
    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mk = d.toISOString().slice(0, 7);
      const ms = tx.filter((t) => t.date.startsWith(mk));
      months.push({
        label: d.toLocaleDateString(undefined, { month: "short" }),
        inc: ms.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
        exp: ms.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
      });
    }
    const catMap = new Map();
    tx.filter((t) => t.type === "expense").forEach((t) => catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount));
    const cats = [...catMap.entries()].sort((a, b) => b[1] - a[1]);

    const largest = tx.filter((t) => t.type === "expense").sort((a, b) => b.amount - a.amount)[0];
    const daySet = new Set(tx.filter((t) => t.type === "expense").map((t) => t.date));
    const avgDaily = daySet.size ? tx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0) / daySet.size : 0;
    const topInc = months.slice().sort((a, b) => b.inc - a.inc)[0];

    const savings = months.map((m) => m.inc - m.exp);
    return { months, cats, largest, avgDaily, topInc, savings };
  }

  function statCard(lbl, val) {
    return U.el("div", { class: "a-stat" }, [U.el("div", { class: "lbl", text: lbl }), U.el("div", { class: "val", text: val })]);
  }

  function render() {
    const root = U.$("#view");
    root.innerHTML = "";
    const a = compute(Store.get());

    root.appendChild(U.el("div", { class: "page-head" }, [
      U.el("div", {}, [
        U.el("h1", { text: "Analytics" }),
        U.el("p", { text: "Patterns, trends and where your money flows." }),
      ]),
    ]));

    root.appendChild(U.el("div", { class: "a-grid" }, [
      statCard("Largest expense", a.largest ? `${Currency.format(a.largest.amount)} · ${a.largest.category}` : "—"),
      statCard("Avg daily spend", Currency.format(a.avgDaily)),
      statCard("Top income month", a.topInc && a.topInc.inc ? `${a.topInc.label} · ${Currency.format(a.topInc.inc)}` : "—"),
      statCard("Categories tracked", String(a.cats.length)),
    ]));

    root.appendChild(U.el("div", { class: "a-charts" }, [
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Income vs Expense — 12 months" }), U.el("span", { class: "chip", text: "Monthly" })]),
        U.el("div", { class: "chart-wrap" }, [U.el("canvas", { id: "a-bar" })]),
      ]),
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Category breakdown" }), U.el("span", { class: "chip purple", text: "All time" })]),
        U.el("div", { class: "chart-wrap" }, [U.el("canvas", { id: "a-cat" })]),
      ]),
    ]));

    root.appendChild(U.el("div", { class: "a-charts row2" }, [
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Savings trend" })]),
        U.el("div", { class: "chart-wrap sm" }, [U.el("canvas", { id: "a-sav" })]),
      ]),
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Income trend" })]),
        U.el("div", { class: "chart-wrap sm" }, [U.el("canvas", { id: "a-inc" })]),
      ]),
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Expense trend" })]),
        U.el("div", { class: "chart-wrap sm" }, [U.el("canvas", { id: "a-exp" })]),
      ]),
    ]));

    requestAnimationFrame(() => {
      Charts.barIncomeExpense(document.getElementById("a-bar"), a.months.map((m) => m.label), a.months.map((m) => m.inc), a.months.map((m) => m.exp));
      Charts.doughnutCategory(document.getElementById("a-cat"), a.cats.length ? a.cats : [["No data", 1]]);
      Charts.lineTrend(document.getElementById("a-sav"), a.months.map((m) => m.label), a.savings, "#8b5cf6");
      Charts.lineTrend(document.getElementById("a-inc"), a.months.map((m) => m.label), a.months.map((m) => m.inc), "#22c55e");
      Charts.lineTrend(document.getElementById("a-exp"), a.months.map((m) => m.label), a.months.map((m) => m.exp), "#ef4444");
    });
  }

  function mount() {
    render();
    unsub = Store.subscribe(render);
    window.addEventListener("currency:changed", render);
    window.addEventListener("theme:changed", render);
  }
  function unmount() {
    unsub?.();
    window.removeEventListener("currency:changed", render);
    window.removeEventListener("theme:changed", render);
    Charts.destroyAll();
  }
  return { mount, unmount };
})();
window.Analytics = Analytics;
