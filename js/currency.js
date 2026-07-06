/* Static currency rates relative to INR (1 INR = X) */
const Currency = (() => {
  // Approximate, static rates. Update if needed; used for display conversion.
  const RATES = {
    INR: 1,
    USD: 0.012,
    EUR: 0.011,
    GBP: 0.0095,
    JPY: 1.83,
    AED: 0.044,
    CAD: 0.016,
    AUD: 0.018,
  };
  const SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£", JPY: "¥", AED: "د.إ ", CAD: "$", AUD: "$" };

  const pref = () => Store.get().settings.currency || "INR";

  function convertFromINR(amountInr, to = pref()) {
    return amountInr * (RATES[to] ?? 1);
  }

  function format(amountInr, opts = {}) {
    const code = opts.currency || pref();
    const symbol = SYMBOLS[code] || "";
    const value = convertFromINR(amountInr, code);
    const max = code === "JPY" ? 0 : 2;
    const num = value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: max });
    return `${symbol}${num}`;
  }

  function symbol(code = pref()) { return SYMBOLS[code] || ""; }
  function list() { return Object.keys(RATES); }

  return { format, symbol, list, convertFromINR };
})();
window.Currency = Currency;
