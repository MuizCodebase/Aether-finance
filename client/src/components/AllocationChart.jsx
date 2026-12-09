import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { formatCurrency } from "../utils/format";
import { toDisplay } from "../utils/currency";
import { useCurrency } from "../context/CurrencyContext";
import { getSliceColor } from "../utils/chartColors";
import { prefersReducedMotion } from "../utils/prefersReducedMotion";

// Whole units that add up to the total shown elsewhere on the page. Rounding each
// slice on its own can make the column miss the headline by a dollar; this floors
// every slice and hands the spare units to the largest remainders, so the legend
// foots to the same figure the headline states (which drops its cents).
function wholeParts(values) {
  const exactTotal = values.reduce((total, value) => total + value, 0);
  const total = Math.floor(exactTotal + 1e-9);
  const parts = values.map((value) => Math.floor(value + 1e-9));
  const spare = total - parts.reduce((sum, part) => sum + part, 0);
  const order = values
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < spare; i += 1) parts[order[i % order.length].index] += 1;
  return { parts, total };
}

// Whole-number percentages that add up to 100. Rounding each share on its own can
// leave the column reading 99% or 101%; the largest remainders take the spare
// points so the legend always totals a hundred.
function wholePercents(values) {
  const sum = values.reduce((total, value) => total + value, 0);
  if (sum <= 0) return values.map(() => 0);
  const exact = values.map((value) => (value / sum) * 100);
  const shares = exact.map(Math.floor);
  const spare = 100 - shares.reduce((total, share) => total + share, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < spare; i += 1) shares[order[i % order.length].index] += 1;
  return shares;
}

// Allocation as a ring plus a real legend. The legend carries the numbers, so the
// chart does not need a tooltip to be readable — and each row can be scanned.
// The centre is the ring's subject: the total when nothing is hovered, and the
// hovered slice's own figure when something is. That makes the ring interrogable
// without a floating tooltip chasing the cursor.
export default function AllocationChart({ data }) {
  useCurrency(); // figures below re-render when the display currency changes
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const hasData = total > 0;
  const reduceMotion = prefersReducedMotion();

  // Read in whole units of the display currency. The per-slice figures and the
  // centre total are reconciled together, so the legend always foots to the figure
  // in the middle — and the middle agrees with the headline's whole part.
  const { parts: shown, total: shownTotal } = wholeParts(
    data.map((slice) => toDisplay(slice.value))
  );
  const shares = wholePercents(data.map((slice) => slice.value));

  // The centre sits inside the ring's hole, which is narrower than the card. Set
  // the figure from the total's own length so a long currency stays inside the
  // ring instead of running over it; the hovered slice uses the same size so the
  // centre does not jump as the pointer moves.
  const totalReadout = formatCurrency(shownTotal, { raw: true });
  const readoutSize = Math.min(17, 112 / Math.max(1, totalReadout.length * 0.62));

  // The slice under the pointer, by name, or null when the ring is at rest.
  const [hovered, setHovered] = useState(null);
  const activeIndex =
    hovered === null ? -1 : data.findIndex((slice) => slice.name === hovered);

  if (!hasData) {
    return (
      <div className="flex h-[240px] items-center justify-center text-[13px] text-muted">
        No positions yet
      </div>
    );
  }

  return (
    <div>
      {/* A chart is not a control. Clicking a wedge would otherwise focus it and
          let the browser paint its focus ring around the shape — which reads as
          stray vertical lines beside the ring. */}
      <div
        className="relative h-[180px] w-full"
        onMouseDown={(event) => event.preventDefault()}
      >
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
              onMouseEnter={(entry) => setHovered(entry?.name ?? null)}
              onMouseLeave={() => setHovered(null)}
              // The ring draws itself in on mount; a finished ring simply appears.
              isAnimationActive={!reduceMotion}
              animationDuration={700}
              animationEasing="ease-out"
            >
              {data.map((slice, index) => (
                <Cell
                  key={slice.name}
                  fill={getSliceColor(slice.name, index)}
                  // The hovered wedge keeps its colour; the others recede so the
                  // ring answers the pointer even when the centre is showing its
                  // own figure.
                  opacity={hovered && hovered !== slice.name ? 0.55 : 1}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* The centre states the total, or the figure under the pointer. It does
            not capture the mouse, so moving across the ring keeps both in step. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          {activeIndex >= 0 ? (
            <>
              <span className="flex max-w-full items-center gap-1.5 text-[11px] text-muted">
                <span
                  className="h-[6px] w-[6px] shrink-0 rounded-full"
                  style={{ background: getSliceColor(data[activeIndex].name, activeIndex) }}
                />
                <span className="truncate">{data[activeIndex].name}</span>
              </span>
              <span
                className="tnum mt-1 font-display font-medium leading-none tracking-display"
                style={{ fontSize: `${readoutSize}px` }}
              >
                {formatCurrency(shown[activeIndex], { raw: true })}
              </span>
              <span className="tnum mt-1 text-[11px] text-muted">
                {shares[activeIndex]}% of total
              </span>
            </>
          ) : (
            <>
              <span className="text-[11px] text-muted">Total</span>
              <span
                className="tnum mt-1 font-display font-medium leading-none tracking-display"
                style={{ fontSize: `${readoutSize}px` }}
              >
                {formatCurrency(shownTotal, { raw: true })}
              </span>
            </>
          )}
        </div>
      </div>

      <ul className="mt-4 space-y-2 border-t border-rule-soft pt-4">
        {data.map((slice, index) => (
          <li
            key={slice.name}
            // Hovering a legend row highlights the same wedge, so the two views
            // of the same slice stay connected.
            onMouseEnter={() => setHovered(slice.name)}
            onMouseLeave={() => setHovered(null)}
            className={`flex items-baseline gap-3 text-[13px] transition-opacity ${
              hovered && hovered !== slice.name ? "opacity-55" : "opacity-100"
            }`}
          >
            <span
              className="mt-[5px] h-[7px] w-[7px] shrink-0 rounded-full"
              style={{ background: getSliceColor(slice.name, index) }}
            />
            <span className="flex-1 text-ink-2">{slice.name}</span>
            <span className="tnum text-muted">{formatCurrency(shown[index], { raw: true })}</span>
            <span className="tnum w-12 text-right text-muted">{shares[index]}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
