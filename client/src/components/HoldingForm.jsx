import { useEffect, useState } from "react";
import { getAvailableCoins } from "../api/endpoints";
import { useCurrency } from "../context/CurrencyContext";
import { toDisplayValue, toStored } from "../utils/currency";

export default function HoldingForm({ initialValue, availableCoins, onSave, onCancel, busy }) {
  const { symbol } = useCurrency();
  const emptyForm = { coinId: "", symbol: "", name: "", amount: "", buyPrice: "" };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (initialValue) {
      setForm({
        coinId: initialValue.coinId,
        symbol: initialValue.symbol,
        name: initialValue.name,
        // Coin amount is not money; only the buy price converts.
        amount: String(initialValue.amount),
        buyPrice: initialValue.buyPrice ? String(toDisplayValue(initialValue.buyPrice)) : "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [initialValue]);

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  // Choosing a coin fills in its symbol and name so we don't ask the user twice.
  function handleCoinChange(coinId) {
    const coin = availableCoins.find((item) => item.id === coinId);
    if (!coin) return;
    setForm((previous) => ({
      ...previous,
      coinId: coin.id,
      symbol: coin.symbol,
      name: coin.name,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSave({
      ...form,
      amount: Number(form.amount),
      // The buy price is money, so store it back as US dollars.
      buyPrice: form.buyPrice === "" ? null : toStored(form.buyPrice),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!initialValue && (
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Coin</span>
          <select
            className="input"
            value={form.coinId}
            onChange={(event) => handleCoinChange(event.target.value)}
            required
            autoFocus
          >
            <option value="" className="bg-paper-2">
              Choose a coin
            </option>
            {availableCoins.map((coin) => (
              <option key={coin.id} value={coin.id} className="bg-paper-2">
                {coin.name} ({coin.symbol})
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">
            Amount {form.symbol && <span className="text-ink-2">{form.symbol}</span>}
          </span>
          <input
            className="input tnum"
            type="number"
            step="any"
            min="0"
            placeholder="0.00"
            value={form.amount}
            onChange={(event) => update("amount", event.target.value)}
            required
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Buy price ({symbol})</span>
          <input
            className="input tnum"
            type="number"
            step="0.01"
            min="0"
            placeholder="Optional"
            value={form.buyPrice}
            onChange={(event) => update("buyPrice", event.target.value)}
          />
        </label>
      </div>

      <p className="text-[12px] leading-relaxed text-muted">
        Buy price is optional. Add it and we track profit and loss from your entry.
      </p>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">
          Cancel
        </button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? "Saving…" : "Save holding"}
        </button>
      </div>
    </form>
  );
}

// Loads the coin dropdown list once, independent of the page.
export function useAvailableCoins() {
  const [coins, setCoins] = useState([]);

  useEffect(() => {
    getAvailableCoins()
      .then(setCoins)
      .catch(() => setCoins([]));
  }, []);

  return coins;
}