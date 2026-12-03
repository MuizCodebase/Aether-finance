import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { getHoldings, createHolding, updateHolding, deleteHolding } from "../api/endpoints";
import { formatCurrency, formatPercent, splitCurrency } from "../utils/format";
import { useCountUp } from "../utils/useCountUp";
import { useMounted } from "../utils/useMounted";
import { useToast } from "../context/ToastContext";
import HoldingForm, { useAvailableCoins } from "../components/HoldingForm";
import Modal from "../components/Modal";
import AllocationChart from "../components/AllocationChart";
import SectionHead from "../components/SectionHead";
import Spinner from "../components/Spinner";

export default function CryptoPage() {
  const [holdings, setHoldings] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const availableCoins = useAvailableCoins();
  const { showToast } = useToast();

  function loadHoldings() {
    getHoldings()
      .then(setHoldings)
      .catch(() => setHoldings([]));
  }

  useEffect(() => {
    loadHoldings();
  }, []);

  async function handleSave(values) {
    setBusy(true);
    try {
      if (editing?._id) {
        await updateHolding(editing._id, values);
        showToast("Holding updated");
      } else {
        await createHolding(values);
        showToast("Holding added");
      }
      loadHoldings();
      setEditing(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteHolding(id);
    setHoldings((list) => list.filter((holding) => holding._id !== id));
    showToast("Holding removed");
  }

  if (!holdings) return <Spinner label="Pricing your positions" />;

  return (
    <CryptoContent
      holdings={holdings}
      editing={editing}
      busy={busy}
      availableCoins={availableCoins}
      onAdd={() => setEditing({})}
      onEdit={setEditing}
      onDelete={handleDelete}
      onRefresh={loadHoldings}
      onSave={handleSave}
      onClose={() => setEditing(null)}
    />
  );
}

function CryptoContent({
  holdings,
  onEdit,
  onDelete,
  onAdd,
  onRefresh,
  editing,
  busy,
  availableCoins,
  onSave,
  onClose,
}) {
  const mounted = useMounted();
  const totalValue = holdings.reduce((sum, holding) => sum + holding.currentValue, 0);
  const animatedValue = useCountUp(totalValue);
  const totalCost = holdings.reduce(
    (sum, holding) => sum + (holding.buyPrice ? holding.buyPrice * holding.amount : 0),
    0
  );
  const totalProfit = holdings.reduce((sum, holding) => sum + (holding.profitLoss || 0), 0);
  const hasCostBasis = holdings.some((holding) => holding.buyPrice);
  const totalPercent = totalCost > 0 ? (totalProfit / totalCost) * 100 : null;

  // Count the headline; the split helper needs the in-flight figure.
  const value = splitCurrency(mounted ? animatedValue : totalValue);
  const allocation = holdings.map((holding) => ({
    name: holding.symbol,
    value: holding.currentValue,
  }));

  return (
    <div className="space-y-12">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1
            className={`font-display font-medium tracking-display ${
              mounted ? "animate-figure" : "opacity-0"
            }`}
          >
            <span className="tnum text-[52px] leading-[0.9] md:text-[68px]">
              {value.whole}
            </span>
            <span className="tnum ml-1 text-[20px] text-muted md:text-[24px]">.{value.fraction}</span>
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
            {hasCostBasis && (
              <span className={totalProfit >= 0 ? "text-accent" : "text-loss"}>
                {totalProfit >= 0 ? "Up" : "Down"} {formatCurrency(Math.abs(totalProfit), { cents: false })}
                {totalPercent !== null && (
                  <span className="tnum ml-1.5 text-muted">({formatPercent(totalPercent)})</span>
                )}
              </span>
            )}
            <span className="text-muted">
              across {holdings.length} {holdings.length === 1 ? "position" : "positions"}
            </span>
          </div>
        </div>

        <button onClick={onAdd} className="btn-primary">
          <Plus size={16} />
          Add holding
        </button>
      </header>

      {holdings.length === 0 ? (
        <div className="border-y border-rule-soft py-20 text-center">
          <p className="text-[15px] text-ink-2">No positions open.</p>
          <p className="mt-1 text-[13px] text-muted">
            Add a coin and live prices fill in the rest.
          </p>
          <button onClick={onAdd} className="btn-ghost mt-5">
            Add your first holding
          </button>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-[1.55fr_1fr]">
          {/* The positions table: symbol, amount, price, value. Reads like a statement. */}
          <section>
            <SectionHead
              title="Positions"
              note="Live prices"
              action={
                <button onClick={onRefresh} className="action">
                  Refresh
                </button>
              }
            />

            <div className="border-t border-rule-soft">
              {/* Column labels, so the two percentage figures can't be confused. */}
              <div className="flex items-baseline gap-4 border-b border-rule-soft pb-2 pt-3 text-[11px] text-muted">
                <span className="w-11 shrink-0" />
                <span className="flex-1">Position</span>
                <span className="text-right">Value · P/L</span>
                <span className="hidden w-14 text-right sm:inline">24h</span>
              </div>

              {holdings.map((holding, index) => {
                const isUp = (holding.profitLoss || 0) >= 0;
                return (
                  <div
                    key={holding._id}
                    className="group animate-settle border-b border-rule-soft py-4 transition-colors hover:bg-paper-2/40"
                    style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="w-11 shrink-0 font-display text-[13px] font-medium tracking-display text-muted">
                        {holding.symbol}
                      </span>

                      <div className="min-w-0 flex-1 transition-transform duration-200 group-hover:translate-x-0.5">
                        <p className="truncate text-[15px] text-ink">{holding.name}</p>
                        <p className="tnum mt-0.5 text-[12px] text-muted">
                          {holding.amount} {holding.symbol} · {formatCurrency(holding.currentPrice)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="tnum text-[15px] text-ink">
                          {formatCurrency(holding.currentValue, { cents: false })}
                        </p>
                        {holding.profitLossPercent !== null && (
                          <p
                            className={`tnum mt-0.5 text-[12px] ${
                              isUp ? "text-accent" : "text-loss"
                            }`}
                          >
                            {formatPercent(holding.profitLossPercent)}
                          </p>
                        )}
                      </div>

                      <span className="tnum hidden w-14 text-right text-[12px] text-muted sm:inline">
                        {formatPercent(holding.change24h)}
                      </span>
                    </div>

                    <div className="mt-2 flex justify-end gap-3 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <button onClick={() => onEdit(holding)} className="action">
                        Edit
                      </button>
                      <button
                        onClick={() => onDelete(holding._id)}
                        className="text-[13px] text-muted transition-colors hover:text-loss"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <SectionHead title="Allocation" note="By market value" />
            <AllocationChart data={allocation} />
          </section>
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing?._id ? "Edit holding" : "Add holding"}
        onClose={onClose}
      >
        <HoldingForm
          initialValue={editing?._id ? editing : null}
          availableCoins={availableCoins}
          onSave={onSave}
          onCancel={onClose}
          busy={busy}
        />
      </Modal>
    </div>
  );
}