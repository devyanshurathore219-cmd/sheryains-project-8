/* Shared utilities */
const U = (() => {
  const uid = () => "id_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const el = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
      else if (k in node && typeof v !== "boolean") {
        try { node[k] = v; } catch { node.setAttribute(k, v); }
      } else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of [].concat(children)) {
      if (c == null || c === false) continue;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return node;
  };

  const debounce = (fn, ms = 200) => {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };

  const fmtDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };
  const fmtDateShort = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const monthKey = (iso) => iso.slice(0, 7);

  const escapeHtml = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const highlight = (text, q) => {
    const safe = escapeHtml(text);
    if (!q) return safe;
    const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    return safe.replace(re, "<mark class='hl'>$1</mark>");
  };

  const countUp = (node, to, opts = {}) => {
    const dur = opts.duration ?? 800;
    const format = opts.format || ((v) => v.toFixed(0));
    const start = performance.now();
    const from = Number(node.dataset.cv || 0);
    node.dataset.cv = to;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = from + (to - from) * eased;
      node.textContent = format(v);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const ripple = (e) => {
    const target = e.currentTarget;
    if (!target.classList.contains("ripple")) target.classList.add("ripple");
    const r = target.getBoundingClientRect();
    const rp = document.createElement("span");
    rp.className = "rp";
    const size = Math.max(r.width, r.height);
    rp.style.width = rp.style.height = size + "px";
    rp.style.left = e.clientX - r.left - size / 2 + "px";
    rp.style.top = e.clientY - r.top - size / 2 + "px";
    target.appendChild(rp);
    setTimeout(() => rp.remove(), 650);
  };

  const greetingText = () => {
    const h = new Date().getHours();
    if (h < 5) return "Working late";
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    if (h < 21) return "Good evening";
    return "Good night";
  };

  const todayLong = () => new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return { uid, $, $$, el, debounce, fmtDate, fmtDateShort, todayISO, monthKey, escapeHtml, highlight, countUp, ripple, greetingText, todayLong };
})();
window.U = U;
