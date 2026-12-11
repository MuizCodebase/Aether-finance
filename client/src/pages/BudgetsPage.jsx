import { useState } from "react";
import { Plus, ChevronLeft, ChevronRight, Pencil, RefreshCw, Trash2 } from "lucide-react";
import {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from "../api/endpoints";
import { currentMonth, formatCurrency, monthLabel } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { toDisplayValue, toStored } from "../utils/currency";
import { useResource } from "../utils/useResource";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import LoadError from "../components/LoadError";
import IconButton from "../components/IconButton";
import ProgressBar from "../components/ProgressBar";
import SectionHead from "../components/SectionHead";

// The same categories the transaction form offers, so a budget can actually be
// matched against spending. Kept in one list to avoid a typo becoming a dead budget.
const CATEGORIES = [
  "Groceries",
  "Rent",
  "Transport",
  "Dining",
  "Utilities",
  "Entertainment",
  "Health",
  "Other",
];

function shiftMonth(value, delta) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default function BudgetsPage() {
  useCurrency(); // re-render every figure when the display currency changes
  const [month, setMonth] = useState(currentMonth());
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  // Four states, kept apart: a failed load is not an empty month.
  const {
    data: budgets,
    state,
    error,
    reload,
    set: setBudgets,
  } = useResource(() => getBudgets(month), [month]);

  async function handleSave(values) {
    setBusy(true);
    try {
      if (editing?._id) {
        await updateBudget(editing._id, { limit: Number(values.limit) });
        showToast("Budget updated");
      } else {
        await createBudget({
          category: values.category,
          limit: Number(values.limit),
        });
        showToast("Budget added");
      }
      setEditing(null);
      reload();
    } catch (error) {
      showToast(error.response?.data?.message || "Could not save that budget");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteBudget(id);
    setBudgets((list) => list.filter((item) => item._id !== id));
    showToast("Budget removed");
  }

  const used = CATEGORIES.filter(
    (category) => !budgets?.some((budget) => budget.category === category)
  );

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-page font-medium leading-none tracking-display">
            Budgets
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            A ceiling per category, {monthLabel(month)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-[10px] border border-rule">
            <button
              onClick={() => setMonth(shiftMonth(month, -1))}
              className="px-2.5 py-2 text-muted transition-colors hover:text-ink"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-[132px] px-1 text-center text-[13px] text-ink-2">
              {monthLabel(month)}
            </span>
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
            onClick={() => setEditing({})}
            className="btn-primary"
            disabled={budgets !== null && used.length === 0}
          >
            <Plus size={16} />
            Add
          </button>
        </div>
      </header>

      {state === "loading" ? (
        <Spinner label="Loading budgets" />
      ) : state === "failed" ? (
        <LoadError message={error} onRetry={reload} />
      ) : budgets.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] text-ink-2">No budgets yet.</p>
          <p className="mt-1 text-[13px] text-muted">
            Set a limit on a category and this page becomes a guardrail.
          </p>
          <button onClick={() => setEditing({})} className="btn-ghost mt-5">
            Set your first budget
          </button>
        </div>
      ) : (
        <section>
          <SectionHead
            title="This month"
            note={`${budgets.filter((b) => b.over).length} over`}
          />
          <div className="divide-y divide-rule-soft border-y border-rule-soft">
            {budgets.map((budget, index) => (
              <div
                key={budget._id}
                className="group animate-settle py-4"
                style={{ animationDelay: `${Math.min(index, 10) * 25}ms` }}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-[15px] text-ink">{budget.category}</p>
                  <p className="tnum-mono text-[14px] text-ink">
                    {formatCurrency(budget.spent)}
                    <span className="text-muted"> / {formatCurrency(budget.limit)}</span>
                  </p>
                </div>

                <div className="mt-2.5">
                  <ProgressBar percent={budget.percent} tone={budget.over ? "over" : "accent"} />
                </div>

                <div className="mt-2 flex items-baseline justify-between gap-4">
                  <p className={`text-[12px] ${budget.over ? "text-loss" : "text-muted"}`}>
                    {budget.over
                      ? `${formatCurrency(Math.abs(budget.remaining))} over`
                      : `${formatCurrency(budget.remaining)} left`}
                  </p>

                  <span className="flex gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    <IconButton
                      icon={Pencil}
                      label={`Edit ${budget.category} budget`}
                      onClick={() => setEditing(budget)}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Delete ${budget.category} budget`}
                      onClick={() => handleDelete(budget._id)}
                      tone="danger"
                    />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Modal
        open={editing !== null}
        title={editing?._id ? "Edit budget" : "New budget"}
        onClose={() => setEditing(null)}
      >
        <BudgetForm
          initialValue={editing}
          categories={used}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
          busy={busy}
        />
      </Modal>
    </div>
  );
}

function BudgetForm({ initialValue, categories, onSave, onCancel, busy }) {
  const { symbol } = useCurrency();
  const [category, setCategory] = useState(initialValue?.category || categories[0] || "");
  const [limit, setLimit] = useState(
    initialValue?.limit !== undefined ? String(toDisplayValue(initialValue.limit)) : ""
  );

  const isEdit = Boolean(initialValue?._id);

  function handleSubmit(event) {
    event.preventDefault();
    onSave({ category, limit: toStored(limit) });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Category</span>
        <select
          className="input"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          // An existing budget's category is fixed: changing it would mean
          // deleting and recreating, which the unique index would reject anyway.
          disabled={isEdit}
          required
        >
          {(isEdit ? [initialValue.category] : categories).map((option) => (
            <option key={option} value={option} className="bg-paper-2">
              {option}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Monthly limit</span>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-muted">
            {symbol}
          </span>
          <input
            className="input tnum pl-7 text-[17px]"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            required
            autoFocus
          />
        </div>
      </label>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">
          Cancel
        </button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? "Saving…" : "Save budget"}
        </button>
      </div>
    </form>
  );
}