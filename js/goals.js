const Goals = (() => {
  function mount() {
    const root = U.$("#view");
    root.innerHTML = "";
    root.appendChild(U.el("div", { class: "page-head" }, [U.el("div", {}, [U.el("h1", { text: "Goals" }), U.el("p", { text: "Savings, vacations, emergency funds. Coming soon." })])]));
    root.appendChild(U.el("div", { class: "empty" }, [U.el("i", { class: "fa-solid fa-bullseye" }), U.el("h3", { text: "Goals will arrive in Phase 2" }), U.el("p", { text: "Track targets, milestones and contributions with animated progress." })]));
  }
  function unmount() {}
  return { mount, unmount };
})();
window.Goals = Goals;
