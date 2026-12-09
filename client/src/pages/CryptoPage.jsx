import { useState } from "react";
import { Plus, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { getHoldings, createHolding, updateHolding, deleteHolding } from "../api/endpoints";
import { formatCurrency, formatPercent, splitCurrency } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { useCountUp } from "../utils/useCountUp";
import { useResource } from "../utils/useResource";
import { useToast } from "../context/ToastContext";
import HoldingForm, { useAvailableCoins } from "../components/HoldingForm";
import Modal from "../components/Modal";
import AllocationChart from "../components/AllocationChart";
import SectionHead from "../components/SectionHead";
import Spinner from "../components/Spinner";
import LoadError from "../components/LoadError";
import IconButton from "../components/IconButton";

export default function CryptoPage() {
  useCurrency(); // re-render every figure when the display currency changes
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const availableCoins = useAvailableCoins();
  const { showToast } = useToast();

  // Four states, kept apart: a failed price fetch is not an empty portfolio.
  const { data: holdings, state, error, reload } = useResource(getHoldings);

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
      reload();
      setEditing(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteHolding(id);
    showToast("Holding removed");
    reload();
  }

  if (state === "loading") return <Spinner label="Pricing your positions" />;
  if (state === "failed") return <LoadError message={error} onRetry={reload} />;

  return (
    <CryptoContent
      holdings={holdings}
      editing={editing}
      busy={busy}
      availableCoins={availableCoins}
      onAdd={() => setEditing({})}
      onEdit={setEditing}
      onDelete={handleDelete}
      onRefresh={reload}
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
  const value = splitCurrency(animatedValue);
  const allocation = holdings.map((holding) => ({
    name: holding.symbol,
    value: holding.currentValue,
  }));

  return (
    <div className="space-y-12">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 className="font-display font-medium tracking-display animate-figure">
            {/* Sized from its own length so a long currency never wraps mid-number. */}
            <span
              className="tnum block whitespace-nowrap"
              style={{
                fontSize: `min(68px, calc((100vw - 3rem) / ${(value.whole.length * 0.62).toFixed(2)}))`,
                lineHeight: 0.9,
              }}
            >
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

        <div className="flex items-center gap-2">
          <IconButton icon={RefreshCw} label="Reload prices" onClick={onRefresh} framed />
          <button onClick={onAdd} className="btn-primary">
            <Plus size={16} />
            Add holding
          </button>
        </div>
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
          {/* A table, not a stack of cards: the columns are what make positions
              comparable, and a real table keeps them aligned at any count. */}
          <section>
            <SectionHead title="Positions" note="Live prices" />

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-rule text-left text-label text-muted">
                    <th scope="col" className="py-2 pr-3 font-normal">
                      Position
                    </th>
                    <th scope="col" className="hidden py-2 pr-3 text-right font-normal sm:table-cell">
                      Amount
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-normal">
                      Value
                    </th>
                    <th scope="col" className="hidden py-2 pr-3 text-right font-normal sm:table-cell">
                      P/L
                    </th>
                    <th scope="col" className="hidden py-2 text-right font-normal sm:table-cell">
                      24h
                    </th>
                    <th scope="col" className="py-2 pl-3" />
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding, index) => {
                    const isUp = (holding.profitLoss || 0) >= 0;
                    return (
                      <tr
                        key={holding._id}
                        className="group animate-settle border-b border-rule-soft transition-colors hover:bg-paper-2/40"
                        style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
                      >
                        <th scope="row" className="py-3 pr-3 text-left font-normal">
                          <span className="block text-[15px] text-ink">{holding.name}</span>
                          <span className="tnum-mono mt-0.5 block text-[12px] text-muted">
                            {holding.symbol}
                          </span>
                        </th>

                        <td className="tnum-mono hidden py-3 pr-3 text-right text-[13px] text-ink-2 sm:table-cell">
                          {holding.amount}
                        </td>

                        <td className="tnum-mono py-3 pr-3 text-right text-[14px] text-ink">
                          {formatCurrency(holding.currentValue, { cents: false })}
                        </td>

                        <td
                          className={`tnum-mono hidden py-3 pr-3 text-right text-[13px] sm:table-cell ${
                            holding.profitLossPercent === null
                              ? "text-muted"
                              : isUp
                                ? "text-accent"
                                : "text-loss"
                          }`}
                        >
                          {holding.profitLossPercent === null
                            ? "—"
                            : formatPercent(holding.profitLossPercent)}
                        </td>

                        <td className="tnum-mono hidden py-3 text-right text-[13px] text-muted sm:table-cell">
                          {formatPercent(holding.change24h)}
                        </td>

                        <td className="py-3 pl-3">
                          <span className="flex justify-end gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                            <IconButton
                              icon={Pencil}
                              label={`Edit ${holding.name}`}
                              onClick={() => onEdit(holding)}
                            />
                            <IconButton
                              icon={Trash2}
                              label={`Delete ${holding.name}`}
                              onClick={() => onDelete(holding._id)}
                              tone="danger"
                            />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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