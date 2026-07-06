const Dashboard = (() => {
  let unsub = null;

  const CAT_ICON = {
    Salary: "briefcase", Freelance: "laptop-code", Refund: "rotate-left",
    Food: "utensils", Coffee: "mug-hot", Shopping: "bag-shopping", Rent: "house",
    Transport: "car", Subscriptions: "repeat", Groceries: "basket-shopping",
    Health: "heart-pulse", Entertainment: "film", Utilities: "bolt",
    Other: "tag",
  };

  function calc(state) {
    const tx = state.transactions;
    const income = tx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expense = tx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const balance = income - expense;
    const savings = Math.max(income - expense, 0);
    const savingsRate = income > 0 ? savings / income : 0;

    const now = new Date();
    const thisMonth = now.toISOString().slice(0, 7);
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);
    const m = (mk) => tx.filter((t) => t.date.startsWith(mk));
    const monthInc = m(thisMonth).filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const monthExp = m(thisMonth).filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const prevInc = m(prev).filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const prevExp = m(prev).filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const growth = (prevInc + prevExp) > 0 ? ((monthInc - monthExp) - (prevInc - prevExp)) / Math.max(1, prevInc + prevExp) : 0;

    const budgetTotal = state.budgets.reduce((s, b) => s + b.limit, 0);
    const budgetSpent = state.budgets.reduce((s, b) => {
      return s + tx.filter((t) => t.type === "expense" && t.category === b.category && t.date.startsWith(thisMonth)).reduce((a, t) => a + t.amount, 0);
    }, 0);
    const budgetUsed = budgetTotal > 0 ? budgetSpent / budgetTotal : 0;

    // Health score: savings rate (50) + budget discipline (30) + activity (20)
    const score = Math.round(Math.min(100,
      savingsRate * 50 +
      (1 - Math.min(1, budgetUsed)) * 30 +
      Math.min(1, tx.length / 20) * 20
    ));

    // 6 month cash flow
    const flow = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mk = d.toISOString().slice(0, 7);
      const ms = m(mk);
      flow.push({
        label: d.toLocaleDateString(undefined, { month: "short" }),
        inc: ms.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
        exp: ms.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
      });
    }

    // Category breakdown (expenses, this month)
    const catMap = new Map();
    m(thisMonth).filter((t) => t.type === "expense").forEach((t) => catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount));
    const catEntries = [...catMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

    return { income, expense, balance, savings, savingsRate, monthInc, monthExp, growth, budgetUsed, budgetSpent, budgetTotal, score, flow, catEntries };
  }

  function kpi(cls, ic, label, value, deltaTxt, isUp) {
    return U.el("div", { class: `kpi ${cls}` }, [
      U.el("div", { class: "ic", html: `<i class="fa-solid fa-${ic}"></i>` }),
      U.el("h4", { text: label }),
      U.el("div", { class: "val num", "data-target": value }, [document.createTextNode(Currency.format(0))]),
      U.el("div", { class: "meta" }, [
        U.el("span", { class: `delta ${isUp ? "up" : "down"}`, html: `<i class="fa-solid fa-arrow-${isUp ? "up" : "down"}"></i> ${deltaTxt}` }),
        U.el("span", { text: "vs last month" }),
      ]),
      U.el("canvas", { id: `spark-${cls}-${U.uid()}`, class: "spark", width: 110, height: 38 }),
    ]);
  }

  function render() {
    const state = Store.get();
    const k = calc(state);
    const root = U.$("#view");
    root.innerHTML = "";

    root.appendChild(U.el("div", { class: "page-head" }, [
      U.el("div", {}, [
        U.el("h1", { text: "Overview" }),
        U.el("p", { text: "Your money at a glance. Track, learn, and plan ahead." }),
      ]),
      U.el("button", { class: "btn primary ripple", onClick: (e) => { U.ripple(e); Transactions.openModal(); }, html: `<i class="fa-solid fa-plus"></i> Add transaction` }),
    ]));

    const kpis = U.el("div", { class: "kpis" }, [
      kpi("", "wallet", "Balance", k.balance, `${(k.growth * 100).toFixed(1)}%`, k.growth >= 0),
      kpi("green", "arrow-trend-up", "Income (mo)", k.monthInc, `${k.income > 0 ? ((k.monthInc / k.income) * 100).toFixed(0) : 0}% of total`, true),
      kpi("red", "arrow-trend-down", "Expense (mo)", k.monthExp, `${k.expense > 0 ? ((k.monthExp / k.expense) * 100).toFixed(0) : 0}% of total`, false),
      kpi("yellow", "piggy-bank", "Savings", k.savings, `${(k.savingsRate * 100).toFixed(0)}% rate`, k.savingsRate > 0.2),
    ]);
    root.appendChild(kpis);

    // Animate numbers + sparklines
    requestAnimationFrame(() => {
      U.$$(".kpi .val", root).forEach((node) => {
        const target = Number(node.dataset.target || 0);
        U.countUp(node, target, { format: (v) => Currency.format(v) });
      });
      U.$$(".kpi .spark", root).forEach((cv, idx) => {
        const data = k.flow.map((f) => idx === 1 ? f.inc : idx === 2 ? f.exp : (f.inc - f.exp));
        const color = ["#3b82f6", "#22c55e", "#ef4444", "#f59e0b"][idx];
        Charts.spark(cv, data.length ? data : [0, 1, 2, 1, 3, 2], color);
      });
    });

    // Dashboard grid
    const flowCanvasId = "ch-flow";
    const cat = k.catEntries.length ? k.catEntries : [["No spend yet", 1]];
    const dash = U.el("div", { class: "dash-grid" }, [
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Cash flow — last 6 months" }), U.el("span", { class: "chip purple", text: "Income vs Expense" })]),
        U.el("div", { class: "chart-wrap" }, [U.el("canvas", { id: flowCanvasId })]),
      ]),
      U.el("section", { class: "chart-card" }, [
        U.el("header", {}, [U.el("h3", { text: "Where it goes" }), U.el("span", { class: "chip", text: "This month" })]),
        U.el("div", { class: "chart-wrap sm" }, [U.el("canvas", { id: "ch-cat" })]),
      ]),
    ]);
    root.appendChild(dash);

    requestAnimationFrame(() => {
      Charts.lineCashFlow(document.getElementById(flowCanvasId), k.flow);
      Charts.doughnutCategory(document.getElementById("ch-cat"), cat);
    });

    // Recent activity + insights
    const recent = state.transactions.slice(0, 6);
    const activity = U.el("section", { class: "activity" }, [
      U.el("header", {}, [U.el("h3", { text: "Recent activity" }), U.el("a", { href: "#/transactions", class: "chip", text: "View all" })]),
      U.el("ul", {}, recent.length ? recent.map((t) => U.el("li", {}, [
        U.el("div", { class: `ic ${t.type === "income" ? "inc" : "exp"}`, html: `<i class="fa-solid fa-${CAT_ICON[t.category] || "tag"}"></i>` }),
        U.el("div", {}, [
          U.el("div", { class: "title", text: t.description || t.category }),
          U.el("div", { class: "sub", text: `${t.category} · ${t.method || "—"} · ${U.fmtDateShort(t.date)}` }),
        ]),
        U.el("div", { class: `amt ${t.type === "income" ? "inc" : "exp"}`, text: `${t.type === "income" ? "+" : "−"} ${Currency.format(t.amount)}` }),
      ])) : [U.el("li", {}, [U.el("div", { class: "ic", html: `<i class="fa-solid fa-inbox"></i>` }), U.el("div", { class: "title", text: "No transactions yet — add your first one." }), U.el("div", {})])]),
    ]);
    root.appendChild(activity);

    const insights = U.el("section", { class: "insights" }, [
      U.el("div", { class: "insight" }, [
        U.el("div", { class: "lbl", text: "Financial health" }),
        U.el("div", { class: "val num", style: { fontSize: "26px", fontWeight: 800 }, text: `${k.score} / 100` }),
        U.el("div", { class: "bar" }, [U.el("span", { style: { width: k.score + "%" } })]),
        U.el("div", { class: "tip", text: k.score >= 75 ? "Excellent — you're building real momentum." : k.score >= 50 ? "Solid base. Trim one recurring expense to push higher." : "Focus on growing your savings rate above 20%." }),
      ]),
      U.el("div", { class: "insight" }, [
        U.el("div", { class: "lbl", text: "Budget usage" }),
        U.el("div", { class: "val num", style: { fontSize: "26px", fontWeight: 800 }, text: `${Math.round(k.budgetUsed * 100)}%` }),
        U.el("div", { class: "bar" }, [U.el("span", { style: { width: Math.min(100, k.budgetUsed * 100) + "%", background: k.budgetUsed > 0.9 ? "var(--grad-red)" : k.budgetUsed > 0.75 ? "var(--grad-yellow)" : "var(--grad-primary)" } })]),
        U.el("div", { class: "tip", text: `${Currency.format(k.budgetSpent)} of ${Currency.format(k.budgetTotal)} this month.` }),
      ]),
      U.el("div", { class: "insight" }, [
        U.el("div", { class: "lbl", text: "Smart tip" }),
        U.el("div", { class: "tip", style: { fontSize: "14px", color: "var(--text)" }, text: smartTip(k) }),
        U.el("div", { class: "tip", text: "Tips refresh as your data changes. Static suggestions, private to your browser." }),
      ]),
    ]);
    root.appendChild(insights);

    // Sidebar score
    const sbScore = document.getElementById("sb-score");
    const sbBar = document.getElementById("sb-score-bar");
    if (sbScore) sbScore.textContent = `${k.score}`;
    if (sbBar) sbBar.style.width = k.score + "%";
  }

  function smartTip(k) {
    if (k.expense === 0) return "Add a few transactions to unlock personalized insights.";
    if (k.savingsRate < 0.1) return "Try a 50/30/20 split — savings under 10% leaves little room for surprises.";
    if (k.budgetUsed > 0.9) return "Budget nearly hit — pause non-essential spending for the rest of the month.";
    const top = k.catEntries[0];
    if (top) return `${top[0]} is your largest category this month at ${Currency.format(top[1])}. Worth a quick review?`;
    return "You're on track. Set a savings goal to keep momentum.";
  }

  function mount() {
    render();
    unsub = Store.subscribe(render);
    window.addEventListener("theme:changed", render);
    window.addEventListener("currency:changed", render);
  }
  function unmount() {
    unsub?.();
    window.removeEventListener("theme:changed", render);
    window.removeEventListener("currency:changed", render);
    Charts.destroyAll();
  }
  return { mount, unmount };
})();
window.Dashboard = Dashboard;
