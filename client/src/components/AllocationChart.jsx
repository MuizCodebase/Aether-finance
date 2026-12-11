import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { formatCurrency } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { getSliceColor } from "../utils/chartColors";
import { prefersReducedMotion } from "../utils/prefersReducedMotion";

// Allocation as a ring plus a real legend. The legend carries the numbers, so the
// chart does not need a tooltip to be readable — and each row can be scanned.
export default function AllocationChart({ data }) {
  useCurrency(); // figures below re-render when the display currency changes
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const hasData = total > 0;
  const reduceMotion = prefersReducedMotion();

  if (!hasData) {
    return (
      <div className="flex h-[240px] items-center justify-center text-[13px] text-muted">
        No positions yet
      </div>
    );
  }

  return (
    <div>
      <div className="relative h-[180px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={2}
              stroke="hsl(220 13% 11%)"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              // The ring draws itself in on mount; a finished ring simply appears.
              isAnimationActive={!reduceMotion}
              animationDuration={700}
              animationEasing="ease-out"
            >
              {data.map((slice, index) => (
                <Cell key={slice.name} fill={getSliceColor(slice.name, index)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* The centre states the total, so the ring has a subject. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-muted">Total</span>
          <span className="tnum font-display text-[17px] font-medium tracking-display">
            {formatCurrency(total, { cents: false })}
          </span>
        </div>
      </div>

      <ul className="mt-4 space-y-2 border-t border-rule-soft pt-4">
        {data.map((slice, index) => {
          const share = (slice.value / total) * 100;
          return (
            <li key={slice.name} className="flex items-baseline gap-3 text-[13px]">
              <span
                className="mt-[5px] h-[7px] w-[7px] shrink-0 rounded-full"
                style={{ background: getSliceColor(slice.name, index) }}
              />
              <span className="flex-1 text-ink-2">{slice.name}</span>
              <span className="tnum text-muted">{formatCurrency(slice.value, { cents: false })}</span>
              <span className="tnum w-12 text-right text-muted">{share.toFixed(0)}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}