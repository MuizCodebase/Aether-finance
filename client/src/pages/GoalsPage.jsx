import { useState } from "react";
import { Plus, Target, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { getGoals, createGoal, updateGoal, deleteGoal } from "../api/endpoints";
import { formatCurrency, formatFullDate } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { toDisplayValue, toStored } from "../utils/currency";
import { useResource } from "../utils/useResource";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import LoadError from "../components/LoadError";
import IconButton from "../components/IconButton";
import ProgressBar from "../components/ProgressBar";

export default function GoalsPage() {
  useCurrency(); // re-render every figure when the display currency changes
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  // Loading, failed, empty and full are four separate states: a broken request
  // must never be shown as "no goals yet".
  const { data: goals, state, error, reload, set: setGoals } = useResource(getGoals);

  async function handleSave(values) {
    setBusy(true);
    try {
      if (editing?._id) {
        await updateGoal(editing._id, values);
        showToast("Goal updated");
      } else {
        await createGoal(values);
        showToast("Goal added");
      }
      setEditing(null);
      reload();
    } catch (error) {
      showToast(error.response?.data?.message || "Could not save that goal");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteGoal(id);
    setGoals((list) => list.filter((goal) => goal._id !== id));
    showToast("Goal removed");
  }

  const totalSaved = goals?.reduce((sum, goal) => sum + goal.saved, 0) || 0;
  const totalTarget = goals?.reduce((sum, goal) => sum + goal.target, 0) || 0;

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-page font-medium leading-none tracking-display">
            Goals
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {state === "ready"
              ? `${formatCurrency(totalSaved)} of ${formatCurrency(totalTarget)} set aside`
              : state === "failed"
                ? "Unavailable"
                : "Loading"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <IconButton
            icon={RefreshCw}
            label="Reload goals"
            onClick={reload}
            spinning={state === "loading"}
            framed
          />
          <button onClick={() => setEditing({})} className="btn-primary">
            <Plus size={16} />
            Add goal
          </button>
        </div>
      </header>

      {state === "loading" ? (
        <Spinner label="Loading goals" />
      ) : state === "failed" ? (
        <LoadError message={error} onRetry={reload} />
      ) : goals.length === 0 ? (
        <div className="py-16 text-center">
          <Target size={26} className="mx-auto text-muted" />
          <p className="mt-4 text-[15px] text-ink-2">No goals yet.</p>
          <p className="mt-1 text-[13px] text-muted">
            Give the money a direction and it stops disappearing.
          </p>
          <button onClick={() => setEditing({})} className="btn-ghost mt-5">
            Add your first goal
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {goals.map((goal, index) => (
            <div
              key={goal._id}
              className="group animate-settle rounded-[14px] border border-rule bg-paper-2 p-5"
              style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-[15px] text-ink">{goal.name}</p>
                {goal.complete && <span className="text-[12px] text-accent">Reached</span>}
              </div>

              <p className="tnum mt-2 font-display text-[26px] font-medium leading-none tracking-display">
                {formatCurrency(goal.saved, { cents: false })}
                <span className="text-[15px] text-muted">
                  {" "}
                  / {formatCurrency(goal.target, { cents: false })}
                </span>
              </p>

              <div className="mt-3">
                <ProgressBar percent={goal.percent} tone={goal.complete ? "accent" : "highlight"} />
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-3 text-[12px] text-muted">
                <span>
                  {goal.complete
                    ? "Target reached"
                    : `${formatCurrency(goal.remaining)} to go`}
                </span>
                <span>{goal.targetDate ? formatFullDate(goal.targetDate) : `${goal.percent.toFixed(0)}%`}</span>
              </div>

              {/* The primary action stays visible: adding to a goal is the whole
                  point of the page, so hiding it behind hover loses the flow. */}
              <div className="mt-3 flex items-center gap-1">
                <button
                  onClick={() => setEditing(goal)}
                  className="action inline-flex items-center gap-1.5 py-1.5"
                >
                  {goal.complete ? <Pencil size={13} /> : <Plus size={13} />}
                  {goal.complete ? "Edit" : "Add money"}
                </button>
                <IconButton
                  icon={Trash2}
                  label={`Delete ${goal.name}`}
                  onClick={() => handleDelete(goal._id)}
                  tone="danger"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing?._id ? "Add to goal" : "New goal"}
        onClose={() => setEditing(null)}
      >
        <GoalForm
          initialValue={editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
          busy={busy}
        />
      </Modal>
    </div>
  );
}

function GoalForm({ initialValue, onSave, onCancel, busy }) {
  const { symbol } = useCurrency();
  const isEdit = Boolean(initialValue?._id);

  const [name, setName] = useState(initialValue?.name || "");
  const [target, setTarget] = useState(
    initialValue?.target !== undefined ? String(toDisplayValue(initialValue.target)) : ""
  );
  const [saved, setSaved] = useState(
    initialValue?.saved !== undefined ? String(toDisplayValue(initialValue.saved)) : ""
  );
  const [targetDate, setTargetDate] = useState(
    initialValue?.targetDate ? new Date(initialValue.targetDate).toISOString().slice(0, 10) : ""
  );

  function handleSubmit(event) {
    event.preventDefault();
    onSave({
      name,
      target: toStored(target),
      saved: toStored(saved),
      targetDate: targetDate || null,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Name</span>
        <input
          className="input"
          type="text"
          placeholder="Emergency fund"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Target ({symbol})</span>
          <input
            className="input tnum"
            type="number"
            min="1"
            step="1"
            placeholder="5000"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            required
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Set aside ({symbol})</span>
          <input
            className="input tnum"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={saved}
            onChange={(event) => setSaved(event.target.value)}
            autoFocus={isEdit}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">Target date (optional)</span>
        <input
          className="input"
          type="date"
          value={targetDate}
          onChange={(event) => setTargetDate(event.target.value)}
        />
      </label>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">
          Cancel
        </button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? "Saving…" : "Save goal"}
        </button>
      </div>
    </form>
  );
}