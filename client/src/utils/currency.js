// Every amount in the app is stored in US dollars, because that is what the crypto
// prices and the existing rows already are. The chosen currency only changes how a
// figure is shown and typed, so nothing on the server or in the database moves.

const SAVED_KEY = "aether-currency";

// The active display currency. Kept at module scope so the plain formatting
// helpers can read it without every call site passing it down. The provider
// updates it on each render, before any child formats a figure.
let active = { code: "USD", symbol: "$", rate: 1 };

// A stored code is untrusted: it survives in localStorage across releases and can
// be edited by hand. Intl throws a RangeError on a code it does not recognise
// (empty, numeric, wrong length), and one throw blanks the whole app, so every
// code is validated against the same list the formatter accepts.
const CODE_PATTERN = /^[A-Za-z]{3}$/;

export function isValidCode(code) {
  if (typeof code !== "string" || !CODE_PATTERN.test(code)) return false;
  try {
    new Intl.NumberFormat("en-US", { style: "currency", currency: code });
    return true;
  } catch {
    return false;
  }
}

export function setActiveCurrency(next) {
  active =
    next && isValidCode(next.code) ? next : { code: "USD", symbol: "$", rate: 1 };
}

export function getActiveCurrency() {
  return active;
}

// USD (stored) -> the currency on screen.
export function toDisplay(usd) {
  return (Number(usd) || 0) * active.rate;
}

// A clean value for a form field: two decimals, so an edited figure does not
// arrive as 58521.64999999.
export function toDisplayValue(usd) {
  return Math.round(toDisplay(usd) * 100) / 100;
}

// The currency on screen -> USD (stored). The full precision is kept: rounding
// to cents here would drift a large local amount by a few units on the way back.
export function toStored(local) {
  if (!active.rate) return Number(local) || 0;
  return (Number(local) || 0) / active.rate;
}

export function currencySymbol(code) {
  try {
    const parts = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).formatToParts(0);
    return parts.find((part) => part.type === "currency")?.value || code;
  } catch {
    return code;
  }
}

export function currencyName(code) {
  try {
    return new Intl.DisplayNames(["en"], { type: "currency" }).of(code) || code;
  } catch {
    return code;
  }
}

export function readSavedCode() {
  try {
    const saved = localStorage.getItem(SAVED_KEY);
    return isValidCode(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveCode(code) {
  try {
    // Only ever remember a code the formatter accepts, so a bad value can never
    // be the reason a later visit fails to load.
    if (isValidCode(code)) localStorage.setItem(SAVED_KEY, code);
  } catch {
    // A blocked store just means the choice is not remembered; not worth failing.
  }
}

// A sensible first guess from the browser's region, so most people never open the
// picker. Anything not listed stays on US dollars.
const REGION_CURRENCY = {
  US: "USD", GB: "GBP", EU: "EUR", NG: "NGN", GH: "GHS", KE: "KES", ZA: "ZAR",
  CA: "CAD", AU: "AUD", NZ: "NZD", IN: "INR", PK: "PKR", JP: "JPY", CN: "CNY",
  BR: "BRL", MX: "MXN", CH: "CHF", SE: "SEK", NO: "NOK", AE: "AED", SA: "SAR",
};

export function detectCode() {
  try {
    const region = new Intl.Locale(navigator.language).region;
    return REGION_CURRENCY[region] || null;
  } catch {
    return null;
  }
}
