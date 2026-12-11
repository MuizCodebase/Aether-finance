import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getInsights } from "../api/endpoints";
import { currentMonth, formatCurrency, monthLabel } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { useResource } from "../utils/useResource";
import ProgressBar from "../components/ProgressBar";
import SectionHead from "../components/SectionHead";
import Spinner from "../components/Spinner";
import LoadError from "../components/LoadError";

function shiftMonth(value, delta) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// A delta reads better as a sentence than a bare percentage. Anything under 1%
// is "about the same", because wobble at that size is not a signal.
function Delta({ percent }) {
  if (percent === null) return <span className="text-muted">no earlier month</span>;
  if (Math.abs(percent) < 1) return <span className="text-muted">about the same</span>;

  const up = percent > 0;
  return (
    <span className={up ? "text-loss" : "text-accent"}>
      {up ? "up" : "down"} {Math.abs(percent).toFixed(0)}%
    </span>
  );
}

export default function InsightsPage() {
  useCurrency(); // re-render every figure when the display currency changes
  const [month, setMonth] = useState(currentMonth());

  // Four states, kept apart: a failed month is not a month with no spending.
  const { data, state, error, reload } = useResource(() => getInsights(month), [month]);

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-page font-medium leading-none tracking-display">
            Insights
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            Where the money went, {monthLabel(month)}
          </p>
        </div>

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
      </header>

      {state === "loading" ? (
        <Spinner label="Reading the month" />
      ) : state === "failed" ? (
        <LoadError message={error} onRetry={reload} />
      ) : data.total === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] text-ink-2">Nothing spent in {monthLabel(month)}.</p>
          <p className="mt-1 text-[13px] text-muted">
            Record an expense and the breakdown appears here.
          </p>
        </div>
      ) : (
        <>
          {/* The headline is the comparison, not the total: a number alone does
              not tell you whether this month was normal. */}
          <section className="border-y border-rule-soft py-5">
            <p className="text-[13px] text-muted">Spent this month</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4">
              <p className="tnum font-display text-[38px] font-medium leading-none tracking-display">
                {formatCurrency(data.total, { cents: false })}
              </p>
              <p className="text-[14px]">
                <Delta percent={data.totalChangePercent} />
                {data.previousTotal > 0 && (
                  <span className="text-muted">
                    {" "}
                    vs {formatCurrency(data.previousTotal, { cents: false })} last month
                  </span>
                )}
              </p>
            </div>
          </section>

          <section>
            <SectionHead title="By category" note={`${data.categories.length} categories`} />
            <div className="divide-y divide-rule-soft border-t border-rule-soft">
              {data.categories.map((item, index) => (
                <div
                  key={item.category}
                  className="animate-settle py-3.5"
                  style={{ animationDelay: `${Math.min(index, 10) * 25}ms` }}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-[15px] text-ink">{item.category}</p>
                    <p className="tnum-mono text-[14px] text-ink">
                      {formatCurrency(item.total, { cents: false })}
                    </p>
                  </div>

                  <div className="mt-2">
                    <ProgressBar
                      percent={item.share}
                      tone={item.share >= 50 ? "highlight" : "accent"}
                    />
                  </div>

                  <div className="mt-1.5 flex items-baseline justify-between gap-4 text-[12px]">
                    <span className="text-muted">{item.share.toFixed(0)}% of spending</span>
                    <span className="text-muted">
                      <Delta percent={item.changePercent} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}