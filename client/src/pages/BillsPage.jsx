import { useState } from "react";
import { Plus, CalendarClock, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { getBills, createBill, updateBill, deleteBill } from "../api/endpoints";
import { formatCurrency, formatDate } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { toDisplayValue, toStored } from "../utils/currency";
import { useResource } from "../utils/useResource";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import LoadError from "../components/LoadError";
import IconButton from "../components/IconButton";
import SectionHead from "../components/SectionHead";

const CATEGORIES = ["Bills", "Rent", "Utilities", "Entertainment", "Health", "Other"];

// "in 3 days" / "today" / "overdue" reads faster than a date at a glance.
function dueLabel(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 0) return `${Math.abs(days)} days ago`;
  return `in ${days} days`;
}

export default function BillsPage() {
  useCurrency(); // re-render every figure when the display currency changes
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  // Four states, kept apart: an unreachable server is not a bill-free month.
  const { data: bills, state, error, reload, set: setBills } = useResource(getBills);

  async function handleSave(values) {
    setBusy(true);
    try {
      if (editing?._id) {
        await updateBill(editing._id, values);
        showToast("Bill updated");
      } else {
        await createBill(values);
        showToast("Bill added");
      }
      setEditing(null);
      reload();
    } catch (error) {
      showToast(error.response?.data?.message || "Could not save that bill");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteBill(id);
    setBills((list) => list.filter((bill) => bill._id !== id));
    showToast("Bill removed");
  }

  // The monthly commitment is the number people actually want: what leaves the
  // account every month whether or not they think about it.
  const monthlyTotal =
    bills?.reduce((sum, bill) => sum + (bill.active ? bill.amount : 0), 0) || 0;

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-page font-medium leading-none tracking-display">
            Bills
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {state === "ready"
              ? `${formatCurrency(monthlyTotal)} committed each month`
              : state === "failed"
                ? "Unavailable"
                : "Loading"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <IconButton
            icon={RefreshCw}
            label="Reload bills"
            onClick={reload}
            spinning={state === "loading"}
            framed
          />
          <button onClick={() => setEditing({})} className="btn-primary">
            <Plus size={16} />
            Add bill
          </button>
        </div>
      </header>

      {state === "loading" ? (
        <Spinner label="Loading bills" />
      ) : state === "failed" ? (
        <LoadError message={error} onRetry={reload} />
      ) : bills.length === 0 ? (
        <div className="py-16 text-center">
          <CalendarClock size={26} className="mx-auto text-muted" />
          <p className="mt-4 text-[15px] text-ink-2">No recurring bills yet.</p>
          <p className="mt-1 text-[13px] text-muted">
            Add rent or a subscription and it will show up before it is due.
          </p>
          <button onClick={() => setEditing({})} className="btn-ghost mt-5">
            Add your first bill
          </button>
        </div>
      ) : (
        <section>
          <SectionHead title="Recurring" note={`${bills.length} bills`} />
          <div className="divide-y divide-rule-soft border-y border-rule-soft">
            {bills.map((bill, index) => (
              <div
                key={bill._id}
                className="group animate-settle flex items-baseline gap-4 py-3.5"
                style={{ animationDelay: `${Math.min(index, 10) * 25}ms` }}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] text-ink">{bill.name}</p>
                  <p className="mt-0.5 text-[12px] text-muted">
                    {bill.category}
                    <span className="mx-1.5 text-rule">/</span>
                    {formatDate(bill.nextDue)}{" "}
                    <span className={bill.daysUntil <= 3 ? "text-highlight" : ""}>
                      ({dueLabel(bill.daysUntil)})
                    </span>
                  </p>
                </div>

                <p className="tnum-mono text-[14px] text-ink">
                  {formatCurrency(bill.amount, { cents: false })}
                </p>

                <span className="flex w-[72px] shrink-0 justify-end gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                  <IconButton
                    icon={Pencil}
                    label={`Edit ${bill.name}`}
                    onClick={() => setEditing(bill)}
                  />
                  <IconButton
                    icon={Trash2}
                    label={`Delete ${bill.name}`}
                    onClick={() => handleDelete(bill._id)}
                    tone="danger"
                  />
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <Modal
        open={editing !== null}
        title={editing?._id ? "Edit bill" : "New bill"}
        onClose={() => setEditing(null)}
      >
        <BillForm
          initialValue={editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
          busy={busy}
        />
      </Modal>
    </div>
  );
}

function BillForm({ initialValue, onSave, onCancel, busy }) {
  const { symbol } = useCurrency();
  const [name, setName] = useState(initialValue?.name || "");
  const [amount, setAmount] = useState(
    initialValue?.amount !== undefined ? String(toDisplayValue(initialValue.amount)) : ""
  );
  const [category, setCategory] = useState(initialValue?.category || "Bills");
  const [dueDay, setDueDay] = useState(
    initialValue?.dueDay !== undefined ? String(initialValue.dueDay) : "1"
  );

  function handleSubmit(event) {
    event.preventDefault();
    onSave({
      name,
      amount: toStored(amount),
      category,
      dueDay: Number(dueDay),
      active: initialValue?.active ?? true,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Name</span>
        <input
          className="input"
          type="text"
          placeholder="Rent"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          autoFocus
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Amount ({symbol})</span>
          <input
            className="input tnum"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Day of month</span>
          <input
            className="input tnum"
            type="number"
            min="1"
            max="31"
            step="1"
            value={dueDay}
            onChange={(event) => setDueDay(event.target.value)}
            required
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Category</span>
        <select
          className="input"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {CATEGORIES.map((option) => (
            <option key={option} value={option} className="bg-paper-2">
              {option}
            </option>
          ))}
        </select>
      </label>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">
          Cancel
        </button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? "Saving…" : "Save bill"}
        </button>
      </div>
    </form>
  );
}