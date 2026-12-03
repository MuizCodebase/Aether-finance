import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { getDashboard } from "../api/endpoints";
import { formatCurrency, formatDate, formatFullDate, splitCurrency } from "../utils/format";
import { useCountUp } from "../utils/useCountUp";
import { useMounted } from "../utils/useMounted";
import AllocationChart from "../components/AllocationChart";
import CashFlowChart from "../components/CashFlowChart";
import SectionHead from "../components/SectionHead";
import Spinner from "../components/Spinner";

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    getDashboard()
      .then(setSummary)
      .catch(() => setSummary(null));
  }, []);

  if (!summary) return <Spinner label="Opening your ledger" />;

  const isNew =
    summary.cashBalance === 0 && summary.cryptoValue === 0 && summary.recentTransactions.length === 0;

  if (isNew) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="font-display text-[34px] font-medium leading-[1.1] tracking-display">
          Nothing to tally yet.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Add a transaction or a holding and the whole picture appears here.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link to="/expenses" className="btn-primary">
            Record money
          </Link>
          <Link to="/crypto" className="btn-ghost">
            Add a holding
          </Link>
        </div>
      </div>
    );
  }

  return <DashboardContent summary={summary} />;
}

// The content mounts separately so the count-up hooks only run once we actually
// have figures — and so the page entrance animation and the figure count share
// a single start.
function DashboardContent({ summary }) {
  const mounted = useMounted();
  const animatedWorth = useCountUp(summary.netWorth);
  const animatedFlow = useCountUp(summary.monthlyCashFlow, { duration: 800 });
  const animatedCash = useCountUp(summary.cashBalance, { duration: 800 });
  const animatedCrypto = useCountUp(summary.cryptoValue, { duration: 800 });

  // While counting, show the in-flight value; the split helper needs a real number.
  const netWorth = splitCurrency(animatedWorth);
  const flowIsPositive = summary.monthlyCashFlow >= 0;
  const cryptoPercentOfWorth =
    summary.netWorth > 0 ? (summary.cryptoValue / summary.netWorth) * 100 : 0;
  const cashShare = summary.netWorth > 0 ? Math.round(100 - cryptoPercentOfWorth) : null;
  const sixMonthFlow = summary.monthlyTrend.reduce(
    (sum, month) => sum + month.income - month.expenses,
    0
  );
  const sixMonthIncome = summary.monthlyTrend.reduce((sum, month) => sum + month.income, 0);
  // Savings rate is the one ratio that says something the other two figures cannot.
  const savingsRate = sixMonthIncome > 0 ? (sixMonthFlow / sixMonthIncome) * 100 : null;

  const allocation = [
    { name: "Cash", value: Math.max(summary.cashBalance, 0) },
    ...summary.holdings.map((holding) => ({ name: holding.symbol, value: holding.currentValue })),
  ].filter((slice) => slice.value > 0);

  return (
    <div className="space-y-14">
      {/* The statement. Net worth is the page, set as a figure with its cents
          dropped to a smaller size, and the month's movement read underneath. */}
      <section>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <h1 className={`font-display font-medium tracking-display ${mounted ? "animate-figure" : "opacity-0"}`}>
              <span className="tnum text-[64px] leading-[0.9] md:text-[88px]">
                {netWorth.sign}
                {netWorth.whole}
              </span>
              <span className="tnum ml-1 text-[24px] text-muted md:text-[30px]">
                .{netWorth.fraction}
              </span>
            </h1>
            <p
              className={`mt-4 max-w-md text-[15px] leading-relaxed text-ink-2 ${
                mounted ? "reveal reveal-in" : "reveal"
              }`}
              style={{ "--i": "3" }}
            >
              Across {formatCurrency(summary.cashBalance)} in cash and{" "}
              {formatCurrency(summary.cryptoValue)} in crypto.
            </p>
          </div>

          {/* The month's delta sits to the right, aligned to the baseline of the figure. */}
          <div
            className={`md:pt-3 md:text-right ${mounted ? "reveal reveal-in" : "reveal"}`}
            style={{ "--i": "2" }}
          >
            <p className="text-[13px] text-muted">This month</p>
            <p
              className={`tnum mt-1 flex items-center gap-1.5 font-display text-[26px] font-medium tracking-display md:justify-end ${
                flowIsPositive ? "text-accent" : "text-loss"
              }`}
            >
              {flowIsPositive ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
              {formatCurrency(Math.abs(animatedFlow))}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {formatCurrency(summary.monthlyIncome)} in · {formatCurrency(summary.monthlyExpenses)} out
            </p>
          </div>
        </div>
      </section>

      {/* Three readings of the same number, separated by rules rather than boxed in cards. */}
      <section
        className={`grid grid-cols-1 divide-y divide-rule overflow-hidden rounded-[14px] border border-rule bg-paper-2 md:grid-cols-3 md:divide-x md:divide-y-0 ${
          mounted ? "reveal reveal-in" : "reveal"
        }`}
        style={{ "--i": "4" }}
      >
        <Reading
          label="Cash"
          value={summary.cashBalance}
          display={animatedCash}
          note={cashShare !== null ? `${cashShare}% of net worth` : "No net worth yet"}
        />
        <Reading
          label="Crypto"
          value={summary.cryptoValue}
          display={animatedCrypto}
          note={`${cryptoPercentOfWorth.toFixed(1)}% of net worth`}
        />
        <Reading
          label="Savings rate"
          value={savingsRate !== null ? `${Math.round(savingsRate)}%` : "—"}
          note="kept over six months"
          raw
        />
      </section>

      <section
        className={`grid gap-10 lg:grid-cols-[1.6fr_1fr] ${mounted ? "reveal reveal-in" : "reveal"}`}
        style={{ "--i": "5" }}
      >
        <div>
          <SectionHead title="Cash flow" note="Last six months" />
          <CashFlowChart data={summary.monthlyTrend} />
        </div>

        <div>
          <SectionHead title="Where it sits" note={`${allocation.length} positions`} />
          <AllocationChart data={allocation} />
        </div>
      </section>

      <section className={mounted ? "reveal reveal-in" : "reveal"} style={{ "--i": "6" }}>
        <SectionHead
          title="Latest"
          note="Most recent five"
          action={
            <Link to="/expenses" className="action">
              View all →
            </Link>
          }
        />
        <div className="divide-y divide-rule-soft border-y border-rule-soft">
          {summary.recentTransactions.map((transaction) => {
            const isIncome = transaction.type === "income";
            return (
              <div
                key={transaction._id}
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-3.5 transition-colors duration-200 hover:bg-paper-2/50 sm:grid-cols-[92px_1fr_130px_auto]"
              >
                <span className="hidden whitespace-nowrap text-[13px] text-muted sm:block">
                  {formatFullDate(transaction.date)}
                </span>
                <div className="min-w-0 transition-transform duration-200 group-hover:translate-x-0.5">
                  <p className="truncate text-[15px] text-ink">
                    {transaction.description || transaction.category}
                  </p>
                  <p className="text-[12px] text-muted sm:hidden">
                    {transaction.category} · {formatDate(transaction.date)}
                  </p>
                </div>
                <span className="hidden text-[13px] text-muted sm:inline">
                  {transaction.category}
                </span>
                <span
                  className={`tnum text-right text-[15px] ${
                    isIncome ? "text-accent" : "text-ink-2"
                  }`}
                >
                  {isIncome ? "+" : "−"}
                  {formatCurrency(transaction.amount, { cents: false })}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// A reading: label, figure, one supporting note. No icon, no card.
// Below `md` it becomes a compact two-row block so three readings don't take
// three screens. `display` carries the counting value; `raw` means pre-formatted.
function Reading({ label, value, note, display, raw = false }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 px-6 py-4 md:block md:py-5">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="tnum shrink-0 font-display text-[24px] font-medium leading-none tracking-display md:mt-2 md:text-[30px]">
        {raw ? value : formatCurrency(display ?? value, { cents: false })}
      </p>
      <p className="col-span-2 text-[12px] text-muted md:col-span-1 md:mt-2 md:text-[13px]">{note}</p>
    </div>
  );
}