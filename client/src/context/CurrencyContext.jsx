import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  currencyName,
  currencySymbol,
  detectCode,
  isValidCode,
  readSavedCode,
  saveCode,
  setActiveCurrency,
} from "../utils/currency";

// A short, curated list read at a glance. The rate API carries 160+ currencies,
// but a wall of them is worse than a dozen — anyone not here can pick Other.
export const CURRENCY_LABELS = {
  USD: "US dollar",
  EUR: "Euro",
  GBP: "British pound",
  NGN: "Nigerian naira",
  GHS: "Ghanaian cedi",
  KES: "Kenyan shilling",
  ZAR: "South African rand",
  INR: "Indian rupee",
  PKR: "Pakistani rupee",
  JPY: "Japanese yen",
  CNY: "Chinese yuan",
  BRL: "Brazilian real",
  CAD: "Canadian dollar",
  AUD: "Australian dollar",
  AED: "UAE dirham",
};

// The picker only lists these; anything else is reachable by typing a code.
export const CURRENCY_CODES = Object.keys(CURRENCY_LABELS);

const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const CACHE_MS = 6 * 60 * 60 * 1000; // a working day is long enough; rates move slowly.
const CACHE_KEY = "aether-rates";

const CurrencyContext = createContext(null);

// The brief holds everything except the rate: the units are known the moment the
// user picks, so figures can render without waiting on the network. When the rate
// arrives the brief changes and every figure re-renders at the true value.
function makeBrief(code) {
  return { code, symbol: currencySymbol(code), name: currencyName(code) };
}

async function loadRates() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (cached && Date.now() - cached.at < CACHE_MS && cached.rates) return cached.rates;
  } catch {
    // Ignore a corrupt cache and fetch fresh.
  }

  const response = await fetch(RATES_URL);
  if (!response.ok) throw new Error("Rates are unavailable");
  const data = await response.json();
  if (!data.rates) throw new Error("Rates are unavailable");

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rates: data.rates }));
  } catch {
    // Not caching is fine; we simply fetch again next time.
  }
  return data.rates;
}

export function CurrencyProvider({ children }) {
  // Never let a bad code (a stale store, or a typed one the browser rejects)
  // reach a formatter: it becomes US dollars instead of a crash.
  const [code, setCodeState] = useState(() => {
    const initial = readSavedCode() || detectCode() || "USD";
    return isValidCode(initial) ? initial : "USD";
  });
  const [rates, setRates] = useState(null);
  const [failed, setFailed] = useState(false);

  // One fetch on mount; the list is small and rarely changes.
  useEffect(() => {
    let alive = true;
    loadRates()
      .then((next) => {
        if (alive) setRates(next);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // USD is the base: its rate is always exactly 1.
  const rate = code === "USD" ? 1 : rates?.[code] ?? null;
  const ready = rate !== null;

  const value = useMemo(() => {
    const brief = makeBrief(code);
    // Update the module-level brief the plain formatters read. This runs on every
    // render, before children paint, so a figure never shows a stale rate.
    setActiveCurrency({ ...brief, rate: rate ?? 1 });

    return {
      ...brief,
      rate: rate ?? 1,
      ready,
      failed,
      setCode: (next) => {
        // Ignore anything the formatter cannot render, so a bad typed code is
        // simply rejected rather than saved and crashed on.
        if (!isValidCode(next)) return;
        setCodeState(next);
        saveCode(next);
      },
      convert: (usd) => (Number(usd) || 0) * (rate ?? 1),
    };
  }, [code, rate, ready, failed]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
