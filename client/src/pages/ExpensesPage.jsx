import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, RefreshCw, Upload } from "lucide-react";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "../api/endpoints";
import { currentMonth, formatCurrency, monthLabel } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { useCountUp } from "../utils/useCountUp";
import { useResource } from "../utils/useResource";
import { downloadCsv, readTransactionsCsv, transactionsToCsv } from "../utils/csv";
import TransactionItem from "../components/TransactionItem";
import TransactionForm from "../components/TransactionForm";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import LoadError from "../components/LoadError";
import IconButton from "../components/IconButton";
import { useToast } from "../context/ToastContext";

// Move a "YYYY-MM" value by a number of months, used by the month stepper.
function shiftMonth(value, delta) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default function ExpensesPage() {
  useCurrency(); // re-render every figure when the display currency changes
  const [month, setMonth] = useState(currentMonth());
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);
  const { showToast } = useToast();

  // A failed fetch stays a failure, so the page never claims the month is empty
  // when it simply could not reach the server.
  const {
    data: transactions,
    state,
    error,
    reload,
    set: setTransactions,
  } = useResource(() => getTransactions(month), [month]);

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

  function handleExport() {
    if (!transactions?.length) {
      showToast("Nothing to export this month");
      return;
    }
    downloadCsv(`aether-cash-${month}.csv`, transactionsToCsv(transactions));
    showToast("Exported this month");
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    // Clear the input so choosing the same file again still fires a change.
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const { entries, skipped } = readTransactionsCsv(await file.text());

      if (!entries.length) {
        showToast(skipped ? `No rows could be read; ${skipped} skipped` : "That file had no rows");
        return;
      }

      const results = await Promise.allSettled(entries.map(createTransaction));
      const added = results.filter((result) => result.status === "fulfilled").length;
      const missed = skipped + (results.length - added);

      if (added) reload();
      showToast(missed ? `Imported ${added}; skipped ${missed}` : `Imported ${added}`);
    } catch {
      showToast("Could not read that file");
    } finally {
      setImporting(false);
    }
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
          <h1 className="font-display text-page font-medium leading-none tracking-display">
            Cash
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {state === "ready"
              ? `${transactions.length} entries, ${monthLabel(month)}`
              : `${state === "failed" ? "Unavailable" : "Loading"} ${monthLabel(month)}`}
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

          <IconButton
            icon={RefreshCw}
            label="Reload this month"
            onClick={reload}
            spinning={state === "loading"}
            framed
          />

          <button
            onClick={handleExport}
            disabled={state !== "ready" || !transactions.length}
            className="btn-ghost"
            aria-label="Export this month as a CSV file"
            title="Download this month as a CSV file"
          >
            <Download size={15} />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="btn-ghost"
            aria-label="Import transactions from a CSV file"
            title="Import a CSV with date, type, category, description and amount columns"
          >
            <Upload size={15} />
            <span className="hidden sm:inline">{importing ? "Importing…" : "Import"}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImport}
            className="hidden"
          />

          <button onClick={() => setEditing({})} className="btn-primary">
            <Plus size={16} />
            Add
          </button>
        </div>
      </header>

      {/* The month's arithmetic, set as a sentence with the figures carrying the weight. */}
      {state === "ready" && (
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3 border-y border-rule-soft py-5">
          {/* Keyed by month so the figures recount when the period changes. */}
          <Figure key={`in-${month}`} label="In" value={totals.income} tone="accent" />
          <Figure key={`out-${month}`} label="Out" value={totals.expenses} tone="loss" />
          <Figure key={`net-${month}`} label="Net" value={totals.income - totals.expenses} />
        </div>
      )}

      {state === "loading" ? (
        <Spinner label="Loading entries" />
      ) : state === "failed" ? (
        <LoadError message={error} onRetry={reload} />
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