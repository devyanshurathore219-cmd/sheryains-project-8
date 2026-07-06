/* Phase 2 — placeholder view */
const Budget = (() => {
  function mount() {
    const root = U.$("#view");
    root.innerHTML = "";
    root.appendChild(U.el("div", { class: "page-head" }, [U.el("div", {}, [U.el("h1", { text: "Budgets" }), U.el("p", { text: "Set monthly limits per category. Coming in the next update." })])]));
    root.appendChild(U.el("div", { class: "empty" }, [
      U.el("i", { class: "fa-solid fa-wallet" }),
      U.el("h3", { text: "Budgets are getting a redesign" }),
      U.el("p", { text: "Phase 2 ships full CRUD, threshold warnings, and animated progress bars." }),
    ]));
  }
  function unmount() {}
  return { mount, unmount };
})();
window.Budget = Budget;
