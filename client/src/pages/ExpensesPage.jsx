import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "../api/endpoints";
import { currentMonth, formatCurrency, monthLabel } from "../utils/format";
import { useCountUp } from "../utils/useCountUp";
import TransactionItem from "../components/TransactionItem";
import TransactionForm from "../components/TransactionForm";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import { useToast } from "../context/ToastContext";

// Move a "YYYY-MM" value by a number of months, used by the month stepper.
function shiftMonth(value, delta) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default function ExpensesPage() {
  const [transactions, setTransactions] = useState(null);
  const [month, setMonth] = useState(currentMonth());
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setTransactions(null);
    getTransactions(month)
      .then(setTransactions)
      .catch(() => setTransactions([]));
  }, [month]);

  async function handleSave(values) {
    setBusy(true);
    try {
      if (editing?._id) {
        const updated = await updateTransaction(editing._id, values);
        setTransactions((list) => list.map((item) => (item._id === updated._id ? updated : item)));
        showToast("Entry updated");
      } else {
        const created = await createTransaction(values);
        if (created.date.slice(0, 7) === month) {
          setTransactions((list) => [created, ...list]);
        }
        showToast("Entry recorded");
      }
      setEditing(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteTransaction(id);
    setTransactions((list) => list.filter((item) => item._id !== id));
    showToast("Entry deleted");
  }

  // Totals are derived, not stored: one pass over what is already on screen.
  const totals = useMemo(() => {
    if (!transactions) return { income: 0, expenses: 0 };
    return transactions.reduce(
      (result, item) =>
        item.type === "income"
          ? { ...result, income: result.income + item.amount }
          : { ...result, expenses: result.expenses + item.amount },
      { income: 0, expenses: 0 }
    );
  }, [transactions]);

  const isCurrentMonth = month === currentMonth();

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-[34px] font-medium leading-none tracking-display">
            Cash
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {transactions ? `${transactions.length} entries` : "Loading"} ·{" "}
            {monthLabel(month)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* A stepper beats a native month picker: one click to move, no popup. */}
          <div className="flex items-center rounded-[10px] border border-rule">
            <button
              onClick={() => setMonth(shiftMonth(month, -1))}
              className="px-2.5 py-2 text-muted transition-colors hover:text-ink"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setMonth(currentMonth())}
              disabled={isCurrentMonth}
              className="min-w-[132px] px-1 text-[13px] text-ink-2 transition-colors hover:text-ink disabled:text-ink-2"
            >
              {monthLabel(month)}
            </button>
            <button
              onClick={() => setMonth(shiftMonth(month, 1))}
              className="px-2.5 py-2 text-muted transition-colors hover:text-ink"
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button onClick={() => setEditing({})} className="btn-primary">
            <Plus size={16} />
            Add
          </button>
        </div>
      </header>

      {/* The month's arithmetic, set as a sentence with the figures carrying the weight. */}
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3 border-y border-rule-soft py-5">
        {/* Keyed by month so the figures recount when the period changes. */}
        <Figure key={`in-${month}`} label="In" value={totals.income} tone="accent" />
        <Figure key={`out-${month}`} label="Out" value={totals.expenses} tone="loss" />
        <Figure key={`net-${month}`} label="Net" value={totals.income - totals.expenses} />
      </div>

      {!transactions ? (
        <Spinner label="Loading entries" />
      ) : transactions.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] text-ink-2">Nothing recorded in {monthLabel(month)}.</p>
          <button onClick={() => setEditing({})} className="action mt-2 underline">
            Add the first entry
          </button>
        </div>
      ) : (
        <div className="divide-y divide-rule-soft">
          {transactions.map((transaction, index) => (
            <div
              key={transaction._id}
              className="animate-settle"
              style={{ animationDelay: `${Math.min(index, 12) * 22}ms` }}
            >
              <TransactionItem
                transaction={transaction}
                onEdit={setEditing}
                onDelete={handleDelete}
              />
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing?._id ? "Edit entry" : "New entry"}
        onClose={() => setEditing(null)}
      >
        <TransactionForm
          initialValue={editing?._id ? editing : null}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
          busy={busy}
        />
      </Modal>
    </div>
  );
}

function Figure({ label, value, tone }) {
  // Each figure counts to its total when the month changes, so switching period
  // reads as a recalculation rather than an instant swap.
  const animated = useCountUp(value, { duration: 700 });
  const color = tone === "accent" ? "text-accent" : tone === "loss" ? "text-loss" : "text-ink";
  return (
    <div className="flex items-baseline gap-2.5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className={`tnum font-display text-[22px] font-medium tracking-display ${color}`}>
        {formatCurrency(animated, { cents: false })}
      </span>
    </div>
  );
}