/* Chart.js factory helpers, themed from CSS variables */
const Charts = (() => {
  function readVars() {
    const s = getComputedStyle(document.documentElement);
    return {
      text: s.getPropertyValue("--text").trim() || "#fff",
      muted: s.getPropertyValue("--muted-2").trim() || "#94a3b8",
      grid: getComputedStyle(document.body).color
        ? "rgba(148,163,184,0.18)" : "rgba(148,163,184,0.18)",
      primary: s.getPropertyValue("--primary").trim() || "#3b82f6",
      green: s.getPropertyValue("--green").trim() || "#22c55e",
      red: s.getPropertyValue("--red").trim() || "#ef4444",
      yellow: s.getPropertyValue("--yellow").trim() || "#f59e0b",
      purple: s.getPropertyValue("--purple").trim() || "#8b5cf6",
    };
  }

  const registry = new Map();

  function destroy(id) {
    const c = registry.get(id);
    if (c) { c.destroy(); registry.delete(id); }
  }
  function commonOpts(v) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: v.muted, font: { family: "Inter", size: 11 }, boxWidth: 10, boxHeight: 10 } },
        tooltip: {
          backgroundColor: "rgba(15,23,42,0.95)", borderColor: "rgba(255,255,255,0.12)", borderWidth: 1,
          titleColor: "#fff", bodyColor: "#cbd5e1", padding: 10, cornerRadius: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label || ""}: ${Currency.format(ctx.parsed.y ?? ctx.parsed)}`,
          },
        },
      },
      scales: {
        x: { ticks: { color: v.muted, font: { size: 11 } }, grid: { color: v.grid, drawBorder: false } },
        y: { ticks: { color: v.muted, font: { size: 11 }, callback: (val) => Currency.format(val) }, grid: { color: v.grid, drawBorder: false } },
      },
      animation: { duration: 700, easing: "easeOutCubic" },
    };
  }

  function gradient(ctx, color, alpha = 0.35) {
    const g = ctx.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, color + Math.round(alpha * 255).toString(16).padStart(2, "0"));
    g.addColorStop(1, color + "00");
    return g;
  }

  function lineCashFlow(canvas, points) {
    destroy(canvas.id);
    const v = readVars();
    const ctx = canvas.getContext("2d");
    const c = new Chart(ctx, {
      type: "line",
      data: {
        labels: points.map((p) => p.label),
        datasets: [
          { label: "Income", data: points.map((p) => p.inc), borderColor: v.green, backgroundColor: gradient(ctx, v.green, 0.3), fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2 },
          { label: "Expense", data: points.map((p) => p.exp), borderColor: v.red, backgroundColor: gradient(ctx, v.red, 0.25), fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2 },
        ],
      },
      options: commonOpts(v),
    });
    registry.set(canvas.id, c);
    return c;
  }

  function doughnutCategory(canvas, entries) {
    destroy(canvas.id);
    const v = readVars();
    const colors = [v.primary, v.purple, v.green, v.yellow, v.red, "#06b6d4", "#ec4899", "#84cc16"];
    const c = new Chart(canvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: entries.map((e) => e[0]),
        datasets: [{ data: entries.map((e) => e[1]), backgroundColor: colors, borderColor: "rgba(0,0,0,0)", borderWidth: 0, hoverOffset: 8 }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "68%",
        plugins: {
          legend: { position: "right", labels: { color: v.muted, boxWidth: 10, padding: 12, font: { size: 11 } } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${Currency.format(ctx.parsed)}` } },
        },
        animation: { duration: 700, easing: "easeOutCubic" },
      },
    });
    registry.set(canvas.id, c);
    return c;
  }

  function barIncomeExpense(canvas, labels, inc, exp) {
    destroy(canvas.id);
    const v = readVars();
    const c = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          { label: "Income", data: inc, backgroundColor: v.green, borderRadius: 8, maxBarThickness: 22 },
          { label: "Expense", data: exp, backgroundColor: v.red, borderRadius: 8, maxBarThickness: 22 },
        ],
      },
      options: commonOpts(v),
    });
    registry.set(canvas.id, c);
    return c;
  }

  function lineTrend(canvas, labels, data, color) {
    destroy(canvas.id);
    const v = readVars();
    const ctx = canvas.getContext("2d");
    const c = new Chart(ctx, {
      type: "line",
      data: { labels, datasets: [{ label: "Trend", data, borderColor: color || v.primary, backgroundColor: gradient(ctx, color || v.primary, 0.3), tension: 0.4, fill: true, pointRadius: 0, borderWidth: 2 }] },
      options: commonOpts(v),
    });
    registry.set(canvas.id, c);
    return c;
  }

  function spark(canvas, data, color) {
    destroy(canvas.id);
    const ctx = canvas.getContext("2d");
    const c = new Chart(ctx, {
      type: "line",
      data: { labels: data.map((_, i) => i), datasets: [{ data, borderColor: color, backgroundColor: gradient(ctx, color, 0.5), fill: true, tension: 0.45, pointRadius: 0, borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } }, animation: false, elements: { line: { capBezierPoints: true } } },
    });
    registry.set(canvas.id, c);
    return c;
  }

  function destroyAll() { for (const id of [...registry.keys()]) destroy(id); }

  return { lineCashFlow, doughnutCategory, barIncomeExpense, lineTrend, spark, destroyAll };
})();
window.Charts = Charts;
