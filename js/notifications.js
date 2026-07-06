const Notify = (() => {
  const root = () => document.getElementById("toasts");

  function push(kind, message, opts = {}) {
    const icons = { success: "check", error: "triangle-exclamation", warn: "circle-exclamation", info: "circle-info" };
    const node = U.el("div", { class: `toast ${kind}`, role: "status" }, [
      U.el("div", { class: "ic", html: `<i class="fa-solid fa-${icons[kind]}"></i>` }),
      U.el("div", {}, [U.el("div", { text: message, style: { fontWeight: 600 } })]),
      opts.action
        ? U.el("button", { onClick: () => { opts.action.onClick(); close(node); }, text: opts.action.label })
        : U.el("button", { onClick: () => close(node), html: `<i class="fa-solid fa-xmark"></i>`, "aria-label": "Dismiss" }),
    ]);
    root().appendChild(node);
    const ttl = opts.duration ?? 4200;
    const timer = setTimeout(() => close(node), ttl);
    node._t = timer;
    return node;
  }
  function close(node) {
    if (!node) return;
    clearTimeout(node._t);
    node.classList.add("out");
    setTimeout(() => node.remove(), 220);
  }
  return {
    success: (m, o) => push("success", m, o),
    error: (m, o) => push("error", m, o),
    warn: (m, o) => push("warn", m, o),
    info: (m, o) => push("info", m, o),
    close,
  };
})();
window.Notify = Notify;
