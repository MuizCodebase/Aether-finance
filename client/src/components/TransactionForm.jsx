import { useEffect, useState } from "react";
import { useCurrency } from "../context/CurrencyContext";
import { toDisplayValue, toStored } from "../utils/currency";

// Common categories keep the data tidy without forcing a fixed list.
const CATEGORIES = [
  "Salary",
  "Freelance",
  "Groceries",
  "Rent",
  "Transport",
  "Dining",
  "Utilities",
  "Entertainment",
  "Health",
  "Other",
];

const emptyForm = {
  type: "expense",
  amount: "",
  category: "Groceries",
  description: "",
  date: new Date().toISOString().slice(0, 10),
};

export default function TransactionForm({ initialValue, onSave, onCancel, busy }) {
  const { symbol } = useCurrency();
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (initialValue) {
      setForm({
        type: initialValue.type,
        amount: String(toDisplayValue(initialValue.amount)),
        category: initialValue.category,
        description: initialValue.description || "",
        date: new Date(initialValue.date).toISOString().slice(0, 10),
      });
    } else {
      setForm(emptyForm);
    }
  }, [initialValue]);

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    // The field holds the display currency; the ledger stores US dollars.
    onSave({ ...form, amount: toStored(form.amount) });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* In / out as a two-state rule, not a pair of pill buttons. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-rule bg-rule">
        {["expense", "income"].map((type) => {
          const active = form.type === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => update("type", type)}
              className={`py-2.5 text-[14px] capitalize transition-colors ${
                active
                  ? type === "income"
                    ? "bg-accent/12 text-accent"
                    : "bg-paper-3 text-ink"
                  : "bg-paper-2 text-muted hover:text-ink-2"
              }`}
            >
              {type === "income" ? "Money in" : "Money out"}
            </button>
          );
        })}
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Amount</span>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-muted">
            {symbol}
          </span>
          <input
            className="input tnum pl-7 text-[17px]"
            type="number"
            step="0.01"
            min="0"
            placeholder="0"
            value={form.amount}
            onChange={(event) => update("amount", event.target.value)}
            required
            autoFocus
          />
        </div>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Category</span>
          <select
            className="input"
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category} className="bg-paper-2">
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Date</span>
          <input
            className="input"
            type="date"
            value={form.date}
            onChange={(event) => update("date", event.target.value)}
            required
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Description</span>
        <input
          className="input"
          type="text"
          placeholder="Optional"
          value={form.description}
          onChange={(event) => update("description", event.target.value)}
        />
      </label>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">
          Cancel
        </button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? "Saving…" : "Save entry"}
        </button>
      </div>
    </form>
  );
}