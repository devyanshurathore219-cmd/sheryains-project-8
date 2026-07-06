const Profile = (() => {
  function mount() {
    const root = U.$("#view");
    root.innerHTML = "";
    root.appendChild(U.el("div", { class: "page-head" }, [U.el("div", {}, [U.el("h1", { text: "Profile" }), U.el("p", { text: "Phase 2 will include avatar, country, timezone and goals." })])]));
    root.appendChild(U.el("div", { class: "empty" }, [U.el("i", { class: "fa-solid fa-user" }), U.el("h3", { text: "Profile coming soon" }), U.el("p", { text: "For now, update display name and currency in Settings." })]));
  }
  function unmount() {}
  return { mount, unmount };
})();
window.Profile = Profile;
