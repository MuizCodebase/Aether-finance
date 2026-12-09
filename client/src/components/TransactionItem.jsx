import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency, formatFullDate, formatDate } from "../utils/format";
import IconButton from "./IconButton";

// A ledger row: date, what it was, category, amount. Columns line up down the
// page because the amount is tabular and right-aligned, not a coloured pill.
export default function TransactionItem({ transaction, onEdit, onDelete }) {
  const isIncome = transaction.type === "income";

  return (
    <div className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 py-3.5 transition-colors duration-200 hover:bg-paper-2/50 sm:grid-cols-[92px_1fr_130px_auto]">
      {/* On phones the date moves under the title, so the title and amount get the full width. */}
      <span className="hidden whitespace-nowrap text-[13px] text-muted sm:block">
        {formatFullDate(transaction.date)}
      </span>

      <div className="min-w-0">
        <p className="truncate text-[15px] text-ink">
          {transaction.description || transaction.category}
        </p>
        <p className="text-[12px] text-muted sm:hidden">
          {transaction.category}
          <span className="mx-1.5 text-rule">/</span>
          {formatDate(transaction.date)}
        </p>
      </div>

      <span className="hidden text-[13px] text-muted sm:inline">{transaction.category}</span>

      <div className="flex items-center justify-end gap-3">
        <span
          className={`tnum-mono text-right text-[14px] ${isIncome ? "text-accent" : "text-ink-2"}`}
        >
          {isIncome ? "+" : "−"}
          {formatCurrency(transaction.amount, { cents: false })}
        </span>

        {/* Row actions occupy their column always, so the amount never shifts on hover. */}
        {onEdit ? (
          <span className="flex w-[72px] shrink-0 justify-end gap-0.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            <IconButton
              icon={Pencil}
              label={`Edit ${transaction.description || transaction.category}`}
              onClick={() => onEdit(transaction)}
            />
            <IconButton
              icon={Trash2}
              label={`Delete ${transaction.description || transaction.category}`}
              onClick={() => onDelete(transaction._id)}
              tone="danger"
            />
          </span>
        ) : (
          <span className="hidden w-[72px] shrink-0 sm:block" />
        )}
      </div>
    </div>
  );
}