import { getActiveCurrency } from "./currency";

// Money is read in columns, so every figure in the app is tabular.
// Big numbers drop cents; small ones keep them. Both are deliberate.
// The figure arrives in USD (what is stored) and leaves in the chosen currency.
// `raw` skips the conversion for a value already in the display currency (a chart
// series scaled once), so it is never multiplied twice.
export function formatCurrency(value, { cents = null, raw = false } = {}) {
  const { code, rate } = getActiveCurrency();
  const amount = raw ? Number(value) || 0 : (Number(value) || 0) * rate;
  const showCents = cents === null ? Math.abs(amount) < 1000 && amount % 1 !== 0 : cents;

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: showCents ? 2 : 0,
      maximumFractionDigits: showCents ? 2 : 0,
    }).format(amount);
  } catch {
    // An unresolvable code still yields a readable figure, in grouped digits.
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: showCents ? 2 : 0,
      maximumFractionDigits: showCents ? 2 : 0,
    }).format(amount);
  }
}

// The huge net-worth figure is split so the cents (and the currency mark) can be
// set smaller than the dollars — a typographic detail, not a second component.
export function splitCurrency(value) {
  const { code, rate } = getActiveCurrency();
  const amount = (Number(value) || 0) * rate;
  const [whole, fraction] = Math.abs(amount).toFixed(2).split(".");

  // Group the digits by hand and take the symbol from Intl, so the split layout
  // keeps working in a currency whose mark is not a lone "$".
  const grouped = new Intl.NumberFormat("en-US").format(Number(whole));
  let symbol = "";
  try {
    symbol =
      new Intl.NumberFormat("en-US", { style: "currency", currency: code })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value || "";
  } catch {
    symbol = "";
  }

  return {
    sign: amount < 0 ? "−" : "",
    whole: `${symbol}${grouped}`,
    fraction,
  };
}

export function formatPercent(value) {
  const number = Number(value) || 0;
  const sign = number > 0 ? "+" : number < 0 ? "−" : "";
  return `${sign}${Math.abs(number).toFixed(2)}%`;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

// Full date for the ledger rows, where the year matters when filtering by month.
export function formatFullDate(value) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// Human label for a month input value, e.g. "2026-11" becomes "November 2026".
export function monthLabel(value) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}