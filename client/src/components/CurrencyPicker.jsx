import { useState } from "react";
import { Check } from "lucide-react";
import Modal from "./Modal";
import { CURRENCY_CODES, CURRENCY_LABELS, useCurrency } from "../context/CurrencyContext";
import { currencyName, currencySymbol, isValidCode } from "../utils/currency";

// A short list plus a field for anything else. A flag or a symbol alone is not
// enough: "₦" and "$" both read as "dollar sign" to a screen reader.
export default function CurrencyPicker({ open, onClose }) {
  const { code, setCode, ready, failed } = useCurrency();
  const [typed, setTyped] = useState("");

  // Merge the curated list with the currency in use, so a typed code still shows.
  const rows = [...new Set([...CURRENCY_CODES, code])].map((item) => ({
    code: item,
    name: CURRENCY_LABELS[item] || currencyName(item),
    symbol: currencySymbol(item),
  }));

  const query = typed.trim().toUpperCase();
  const matches = query
    ? rows.filter((row) => row.code.includes(query) || row.name.toUpperCase().includes(query))
    : rows;
  // Only offer a typed code the browser can actually render, so choosing it can
  // never be the action that crashes the page.
  const exact = query.length === 3 && !rows.some((row) => row.code === query) && isValidCode(query);

  function choose(next) {
    setCode(next);
    onClose();
  }

  return (
    <Modal open={open} title="Display currency" onClose={onClose}>
      <p className="mb-4 text-[13px] leading-relaxed text-muted">
        Figures are stored in US dollars and shown here in your currency. Nothing about
        your data changes.
      </p>

      {failed && (
        <p className="mb-4 rounded-[8px] border border-rule-soft bg-paper-3 px-3 py-2 text-[12px] text-highlight">
          Live rates could not be loaded, so figures stay in US dollars.
        </p>
      )}

      <input
        className="input mb-3"
        type="text"
        placeholder="Search, or type a code (e.g. NGN)"
        value={typed}
        onChange={(event) => setTyped(event.target.value.toUpperCase())}
        aria-label="Search currencies"
      />

      <ul className="max-h-[min(52vh,320px)] divide-y divide-rule-soft overflow-y-auto border-y border-rule-soft">
        {exact && (
          <li>
            <button
              onClick={() => choose(query)}
              className="flex w-full items-baseline gap-3 py-2.5 pr-1 text-left"
            >
              <span className="tnum-mono w-12 shrink-0 text-[13px] text-ink-2">{query}</span>
              <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{currencyName(query)}</span>
              <span className="shrink-0 pr-1 text-[13px] text-muted">{currencySymbol(query)}</span>
            </button>
          </li>
        )}
        {matches.map((row) => {
          const active = row.code === code;
          return (
            <li key={row.code}>
              <button
                onClick={() => choose(row.code)}
                className="flex w-full items-baseline gap-3 py-2.5 pr-1 text-left"
              >
                <span className="tnum-mono w-12 shrink-0 text-[13px] text-ink-2">{row.code}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{row.name}</span>
                <span className="shrink-0 text-[13px] text-muted">{row.symbol}</span>
                {active && <Check size={14} className="shrink-0 text-accent" />}
              </button>
            </li>
          );
        })}
        {!matches.length && !exact && (
          <li className="py-6 text-center text-[13px] text-muted">No currency matches that.</li>
        )}
      </ul>

      <p className="mt-4 text-[12px] text-muted">
        {ready ? "Rates refresh a few times a day." : "Loading live rates…"}
      </p>
    </Modal>
  );
}
