const Transactions = (() => {
  let unsub = null;
  let filters = { type: "all", search: "", category: "all", method: "all", sort: "newest", range: "all", min: "", max: "" };

  const CATS = ["Salary", "Freelance", "Refund", "Food", "Coffee", "Shopping", "Rent", "Transport", "Subscriptions", "Groceries", "Health", "Entertainment", "Utilities", "Other"];
  const METHODS = ["Cash", "UPI", "Credit Card", "Debit Card", "Bank Transfer", "Wallet"];
  const CAT_ICON = { Salary: "briefcase", Freelance: "laptop-code", Refund: "rotate-left", Food: "utensils", Coffee: "mug-hot", Shopping: "bag-shopping", Rent: "house", Transport: "car", Subscriptions: "repeat", Groceries: "basket-shopping", Health: "heart-pulse", Entertainment: "film", Utilities: "bolt", Other: "tag" };

  function applyFilters(list) {
    const q = filters.search.trim().toLowerCase();
    let out = list.filter((t) => {
      if (t.archived) return false;
      if (filters.type !== "all" && t.type !== filters.type) return false;
      if (filters.category !== "all" && t.category !== filters.category) return false;
      if (filters.method !== "all" && t.method !== filters.method) return false;
      if (filters.min && t.amount < Number(filters.min)) return false;
      if (filters.max && t.amount > Number(filters.max)) return false;
      if (filters.range !== "all") {
        const d = new Date(t.date);
        const now = new Date();
        if (filters.range === "week") {
          const w = new Date(now); w.setDate(w.getDate() - 7);
          if (d < w) return false;
        } else if (filters.range === "month") {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
        } else if (filters.range === "year") {
          if (d.getFullYear() !== now.getFullYear()) return false;
        }
      }
      if (q) {
        const hay = [t.description, t.category, t.method, String(t.amount), (t.tags || []).join(" ")].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    switch (filters.sort) {
      case "oldest": out.sort((a, b) => a.date.localeCompare(b.date)); break;
      case "highest": out.sort((a, b) => b.amount - a.amount); break;
      case "lowest": out.sort((a, b) => a.amount - b.amount); break;
      default: out.sort((a, b) => b.date.localeCompare(a.date));
    }
    return out;
  }

  function rowEl(t, q) {
    const ic = CAT_ICON[t.category] || "tag";
    const row = U.el("div", { class: `tx-row ${t.type}` }, [
      U.el("div", { class: "ic", html: `<i class="fa-solid fa-${ic}"></i>` }),
      U.el("div", {}, [
        U.el("div", { class: "title", html: U.highlight(t.description || t.category, q) }),
        U.el("div", { class: "meta" }, [
          U.el("span", { class: "chip", text: t.category }),
          U.el("span", { text: t.method || "—" }),
          U.el("span", { text: U.fmtDate(t.date) }),
          ...(t.tags || []).map((tg) => U.el("span", { class: "chip purple", text: "#" + tg })),
        ]),
      ]),
      U.el("div", { class: "amt", text: `${t.type === "income" ? "+" : "−"} ${Currency.format(t.amount)}` }),
      U.el("div", { class: "actions" }, [
        U.el("button", { class: `fav ${t.favorite ? "on" : ""}`, "aria-label": "Favorite", title: "Favorite", onClick: () => Store.toggleFav(t.id), html: `<i class="fa-solid fa-star"></i>` }),
        U.el("button", { "aria-label": "Edit", title: "Edit", onClick: () => openModal(t), html: `<i class="fa-solid fa-pen"></i>` }),
        U.el("button", { "aria-label": "Duplicate", title: "Duplicate", onClick: () => { Store.duplicateTx(t.id); Notify.success("Duplicated"); }, html: `<i class="fa-solid fa-copy"></i>` }),
        U.el("button", { "aria-label": "Delete", title: "Delete", onClick: () => {
          const r = Store.removeTx(t.id);
          if (!r) return;
          Notify.warn("Transaction deleted", { action: { label: "Undo", onClick: () => Store.restoreTx(r.removed, r.index) } });
        }, html: `<i class="fa-solid fa-trash"></i>` }),
      ]),
    ]);
    return row;
  }

  function render() {
    const state = Store.get();
    const root = U.$("#view");
    root.innerHTML = "";

    root.appendChild(U.el("div", { class: "page-head" }, [
      U.el("div", {}, [
        U.el("h1", { text: "Transactions" }),
        U.el("p", { text: "Search, filter, edit. Everything stays in your browser." }),
      ]),
      U.el("button", { class: "btn primary ripple", onClick: (e) => { U.ripple(e); openModal(); }, html: `<i class="fa-solid fa-plus"></i> Add transaction` }),
    ]));

    // Toolbar (segmented type + sort)
    const seg = U.el("div", { class: "seg" }, ["all", "income", "expense"].map((k) =>
      U.el("button", { class: filters.type === k ? "active" : "", text: k[0].toUpperCase() + k.slice(1), onClick: () => { filters.type = k; render(); } })
    ));
    const sortSel = U.el("select", { class: "select", onChange: (e) => { filters.sort = e.target.value; render(); } },
      [["newest", "Newest"], ["oldest", "Oldest"], ["highest", "Highest"], ["lowest", "Lowest"]].map(([v, l]) =>
        U.el("option", { value: v, selected: filters.sort === v, text: l })
      )
    );
    root.appendChild(U.el("div", { class: "tx-toolbar" }, [seg, sortSel]));

    // Filters
    const filtersRow = U.el("div", { class: "tx-filters" }, [
      U.el("label", { text: "Range" }),
      U.el("select", { class: "select", onChange: (e) => { filters.range = e.target.value; render(); } },
        [["all", "All time"], ["week", "Last 7 days"], ["month", "This month"], ["year", "This year"]].map(([v, l]) =>
          U.el("option", { value: v, selected: filters.range === v, text: l }))),
      U.el("label", { text: "Category" }),
      U.el("select", { class: "select", onChange: (e) => { filters.category = e.target.value; render(); } },
        [U.el("option", { value: "all", text: "All" }), ...CATS.map((c) => U.el("option", { value: c, selected: filters.category === c, text: c }))]),
      U.el("label", { text: "Method" }),
      U.el("select", { class: "select", onChange: (e) => { filters.method = e.target.value; render(); } },
        [U.el("option", { value: "all", text: "All" }), ...METHODS.map((c) => U.el("option", { value: c, selected: filters.method === c, text: c }))]),
      U.el("label", { text: "Amount" }),
      U.el("input", { class: "input", placeholder: "Min", type: "number", value: filters.min, oninput: U.debounce((e) => { filters.min = e.target.value; render(); }, 200) }),
      U.el("input", { class: "input", placeholder: "Max", type: "number", value: filters.max, oninput: U.debounce((e) => { filters.max = e.target.value; render(); }, 200) }),
      U.el("div", { style: { marginLeft: "auto" } }, [
        U.el("button", { class: "btn sm ghost", onClick: () => { filters = { type: "all", search: "", category: "all", method: "all", sort: "newest", range: "all", min: "", max: "" }; const inp = U.$("#globalSearch"); if (inp) inp.value = ""; render(); }, html: `<i class="fa-solid fa-rotate-left"></i> Reset` }),
      ]),
    ]);
    root.appendChild(filtersRow);

    const list = applyFilters(state.transactions);
    if (!list.length) {
      root.appendChild(U.el("div", { class: "empty" }, [
        U.el("i", { class: "fa-solid fa-receipt" }),
        U.el("h3", { text: "No transactions match" }),
        U.el("p", { text: "Try clearing filters or add your first transaction." }),
      ]));
      return;
    }
    const wrap = U.el("div", { class: "tx-list" }, list.map((t) => rowEl(t, filters.search)));
    root.appendChild(wrap);
  }

  function setSearch(q) { filters.search = q || ""; render(); }

  // Modal
  function openModal(existing) {
    const isEdit = !!existing;
    const initial = existing || { type: "expense", amount: "", category: "Food", description: "", method: "UPI", date: U.todayISO(), tags: [], notes: "", recurring: false };
    const modalRoot = U.$("#modalRoot");
    modalRoot.innerHTML = "";

    const formNode = U.el("form", { class: "body", onsubmit: (e) => { e.preventDefault(); submit(); } }, []);

    const segType = U.el("div", { class: "seg", role: "tablist", "aria-label": "Type" },
      [["expense", "Expense"], ["income", "Income"]].map(([v, l]) =>
        U.el("button", { type: "button", class: initial.type === v ? "active" : "", text: l, onClick: (e) => {
          U.$$(".seg button", e.currentTarget.parentNode).forEach((b) => b.classList.remove("active"));
          e.currentTarget.classList.add("active");
          formNode.dataset.type = v;
        } })
      )
    );
    formNode.dataset.type = initial.type;

    formNode.appendChild(U.el("div", { class: "field" }, [U.el("label", { text: "Type" }), segType]));

    formNode.appendChild(U.el("div", { class: "field-row" }, [
      U.el("div", { class: "field" }, [
        U.el("label", { text: "Amount" }),
        U.el("input", { class: "input", name: "amount", type: "number", step: "0.01", min: "0", required: true, value: initial.amount, autofocus: true }),
      ]),
      U.el("div", { class: "field" }, [
        U.el("label", { text: "Date" }),
        U.el("input", { class: "input", name: "date", type: "date", required: true, value: initial.date }),
      ]),
    ]));

    formNode.appendChild(U.el("div", { class: "field-row" }, [
      U.el("div", { class: "field" }, [
        U.el("label", { text: "Category" }),
        U.el("select", { class: "select-full", name: "category" }, CATS.map((c) => U.el("option", { value: c, selected: c === initial.category, text: c }))),
      ]),
      U.el("div", { class: "field" }, [
        U.el("label", { text: "Payment method" }),
        U.el("select", { class: "select-full", name: "method" }, METHODS.map((c) => U.el("option", { value: c, selected: c === initial.method, text: c }))),
      ]),
    ]));

    formNode.appendChild(U.el("div", { class: "field" }, [
      U.el("label", { text: "Description" }),
      U.el("input", { class: "input", name: "description", placeholder: "What was this for?", value: initial.description }),
    ]));

    formNode.appendChild(U.el("div", { class: "field" }, [
      U.el("label", { text: "Tags (comma separated)" }),
      U.el("input", { class: "input", name: "tags", placeholder: "work, dining", value: (initial.tags || []).join(", ") }),
    ]));

    formNode.appendChild(U.el("div", { class: "field" }, [
      U.el("label", { text: "Notes" }),
      U.el("textarea", { class: "textarea", name: "notes", placeholder: "Optional notes", text: initial.notes || "" }),
    ]));

    const recWrap = U.el("label", { class: "row", style: { cursor: "pointer", userSelect: "none" } }, [
      U.el("span", { class: "switch" }, [
        U.el("input", { type: "checkbox", name: "recurring", checked: !!initial.recurring }),
        U.el("span", { class: "track" }),
        U.el("span", { class: "thumb" }),
      ]),
      U.el("span", { style: { fontSize: "13px", color: "var(--muted)" }, text: "Mark as recurring" }),
    ]);
    formNode.appendChild(recWrap);

    const modal = U.el("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "modalTitle" }, [
      U.el("header", {}, [
        U.el("h3", { id: "modalTitle", text: isEdit ? "Edit transaction" : "New transaction" }),
        U.el("button", { class: "icon-btn", "aria-label": "Close", onClick: close, html: `<i class="fa-solid fa-xmark"></i>` }),
      ]),
      formNode,
      U.el("footer", {}, [
        U.el("button", { class: "btn ghost", type: "button", onClick: close, text: "Cancel" }),
        U.el("button", { class: "btn primary ripple", type: "button", onClick: (e) => { U.ripple(e); submit(); }, html: `<i class="fa-solid fa-${isEdit ? "check" : "plus"}"></i> ${isEdit ? "Save" : "Add"}` }),
      ]),
    ]);
    const backdrop = U.el("div", { class: "modal-backdrop", onClick: close });
    modalRoot.appendChild(backdrop);
    modalRoot.appendChild(modal);
    modalRoot.setAttribute("aria-hidden", "false");
    setTimeout(() => formNode.querySelector("[autofocus]")?.focus(), 50);

    function close() {
      modalRoot.setAttribute("aria-hidden", "true");
      setTimeout(() => (modalRoot.innerHTML = ""), 240);
      document.removeEventListener("keydown", onKey);
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);

    function submit() {
      const f = formNode;
      const data = {
        type: f.dataset.type,
        amount: Math.abs(Number(f.amount.value || 0)),
        date: f.date.value,
        category: f.category.value,
        method: f.method.value,
        description: f.description.value.trim(),
        tags: f.tags.value.split(",").map((s) => s.trim()).filter(Boolean),
        notes: f.notes.value.trim(),
        recurring: f.recurring.checked,
      };
      if (!data.amount || data.amount <= 0) return Notify.error("Enter an amount greater than 0");
      if (!data.date) return Notify.error("Pick a date");
      if (isEdit) { Store.updateTx(existing.id, data); Notify.success("Transaction updated"); }
      else { Store.addTx(data); Notify.success("Transaction added"); }
      close();
    }
  }

  function mount() {
    render();
    unsub = Store.subscribe(render);
    window.addEventListener("currency:changed", render);
  }
  function unmount() {
    unsub?.();
    window.removeEventListener("currency:changed", render);
  }
  return { mount, unmount, openModal, setSearch };
})();
window.Transactions = Transactions;
