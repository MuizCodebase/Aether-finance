import { useState } from "react";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Cell,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "../utils/format";
import { useCurrency } from "../context/CurrencyContext";
import { prefersReducedMotion } from "../utils/prefersReducedMotion";

const ACCENT = "hsl(158 30% 62%)";
const LOSS = "hsl(18 52% 64%)";
const AXIS = { fill: "hsl(220 8% 58%)", fontSize: 11 };
const TOOLTIP = {
  background: "hsl(220 13% 11%)",
  border: "1px solid hsl(220 11% 19%)",
  borderRadius: "10px",
  boxShadow: "0 24px 48px -24px rgba(0,0,0,0.65)",
  fontSize: "13px",
  padding: "8px 10px",
};

const MODES = [
  { id: "net", label: "Net" },
  { id: "inout", label: "In / Out" },
  { id: "balance", label: "Balance" },
];

// Bars sit flat on the zero line and round only their outer end, so a positive
// and a negative bar each read as one pulled shape rather than a floating block.
function RoundedBar({ x, y, width, height, fill, value, payload }) {
  const h = Math.abs(height);
  const top = Math.min(y, y + height);
  const r = Math.max(0, Math.min(3, width / 2, h));
  // Recharts passes the datum as `payload`; `value` is present in most versions
  // but is not guaranteed, so fall back to the field this chart plots.
  const amount = value ?? payload?.net ?? 0;
  const down = amount < 0;

  const d = down
    ? `M${x},${top} H${x + width} V${top + h - r} Q${x + width},${top + h} ${x + width - r},${top + h} H${x + r} Q${x},${top + h} ${x},${top + h - r} Z`
    : `M${x},${top + h} H${x + width} V${top + r} Q${x + width},${top} ${x + width - r},${top} H${x + r} Q${x},${top} ${x},${top + r} Z`;

  return <path d={d} fill={fill} />;
}

function Segmented({ value, onChange }) {
  return (
    <div className="inline-flex rounded-[9px] border border-rule bg-paper p-0.5">
      {MODES.map((mode) => {
        const active = mode.id === value;
        return (
          <button
            key={mode.id}
            onClick={() => onChange(mode.id)}
            className={`rounded-[7px] px-2.5 py-1 text-[12px] transition-colors ${
              active ? "bg-paper-3 text-ink" : "text-muted hover:text-ink-2"
            }`}
          >
            {mode.label}
          </button>
        );
      })}
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span className="flex items-center gap-1.5 text-[12px] text-muted">
      <span className="h-[7px] w-[7px] rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

// A single tooltip shared by all three modes, reading the row from the payload so
// each mode can show exactly the figures it plots.
function ChartTooltip({ active, payload, mode }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;

  const lines =
    mode === "net"
      ? [
          ["In", formatCurrency(row.income, { cents: false, raw: true })],
          ["Out", formatCurrency(row.expenses, { cents: false, raw: true })],
          ["Net", formatCurrency(row.net, { cents: false, raw: true })],
        ]
      : mode === "inout"
        ? [
            ["In", formatCurrency(row.income, { cents: false, raw: true })],
            ["Out", formatCurrency(row.expenses, { cents: false, raw: true })],
          ]
        : [["Balance", formatCurrency(row.balance, { cents: false, raw: true })]];

  return (
    <div style={TOOLTIP}>
      <p style={{ color: "hsl(220 8% 58%)", marginBottom: 4 }}>{row.month}</p>
      {lines.map(([label, amount]) => (
        <p key={label} style={{ color: "hsl(40 18% 93%)" }}>
          {label} <span className="tnum">{amount}</span>
        </p>
      ))}
    </div>
  );
}

export default function CashFlowChart({ data }) {
  const { rate } = useCurrency(); // figures follow the display currency
  const [mode, setMode] = useState("net");
  const reduceMotion = prefersReducedMotion();

  if (!data?.length) {
    return (
      <div className="flex h-[240px] items-center justify-center text-[13px] text-muted">
        No months recorded yet
      </div>
    );
  }

  // Net is the headline figure: it is the answer to "did I keep anything?".
  // Values are scaled into the display currency so the bars, the axis and the
  // tooltip all speak the same unit.
  const scaled = data.map((row) => ({
    month: row.month,
    income: row.income * rate,
    expenses: row.expenses * rate,
  }));
  const netData = scaled.map((row) => ({ ...row, net: row.income - row.expenses }));

  // The six-month average is drawn as a reference line. With a truthful zero
  // baseline, months that differ by a hundred dollars look identical; the
  // average gives the eye something to measure each bar against.
  const netAverage =
    netData.reduce((sum, row) => sum + row.net, 0) / (netData.length || 1);

  // Balance accumulates the net, so a persistent overspend shows as a falling line.
  let running = 0;
  const balanceData = scaled.map((row) => {
    running += row.income - row.expenses;
    return { ...row, balance: running };
  });

  const axis = (
    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={AXIS} dy={6} />
  );
  const yAxis = (
    <YAxis
      tickLine={false}
      axisLine={false}
      width={44}
      tick={AXIS}
      // Net mode can go negative, so the domain must include zero or those bars
      // would be drawn wrongly. Other modes only ever show positive values.
      domain={mode === "net" ? [Math.min(0, ...netData.map((r) => r.net)), "auto"] : ["auto", "auto"]}
      tickFormatter={(value) => (Math.abs(value) >= 1000 ? `${Math.round(value / 1000)}k` : value)}
    />
  );
  const tooltip = (
    <Tooltip cursor={{ fill: "hsl(220 11% 15%)" }} content={<ChartTooltip mode={mode} />} />
  );
  const animation = { isAnimationActive: !reduceMotion, animationDuration: 700, animationEasing: "ease-out" };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented value={mode} onChange={setMode} />
        <div className="flex items-center gap-3">
          {mode === "net" && (
            <>
              <LegendDot color={ACCENT} label="Kept" />
              <LegendDot color={LOSS} label="Overspent" />
            </>
          )}
          {mode === "inout" && (
            <>
              <LegendDot color={ACCENT} label="In" />
              <LegendDot color={LOSS} label="Out" />
            </>
          )}
          {mode === "balance" && <LegendDot color={ACCENT} label="Cumulative net" />}
        </div>
      </div>

      <div className="h-[212px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {mode === "balance" ? (
            <AreaChart data={balanceData} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="flowBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ACCENT} stopOpacity={0.24} />
                  <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                </linearGradient>
              </defs>
              {axis}
              {yAxis}
              {tooltip}
              <ReferenceLine y={0} stroke="hsl(220 11% 26%)" />
              <Area
                type="monotone"
                dataKey="balance"
                stroke={ACCENT}
                strokeWidth={1.75}
                fill="url(#flowBalance)"
                {...animation}
              />
            </AreaChart>
          ) : (
            <BarChart data={mode === "net" ? netData : data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              {axis}
              {yAxis}
              {tooltip}

              {/* The zero line matters most in Net mode: it is the boundary between
                  keeping money and losing it, so it is drawn, not implied. The
                  average line then makes each month's deviation visible. */}
              {mode === "net" && (
                <>
                  <ReferenceLine y={0} stroke="hsl(220 11% 26%)" />
                  <ReferenceLine
                    y={netAverage}
                    stroke="hsl(220 8% 58%)"
                    strokeDasharray="3 4"
                    strokeOpacity={0.65}
                    label={{
                      value: "avg",
                      position: "insideTopRight",
                      fill: "hsl(220 8% 58%)",
                      fontSize: 10,
                    }}
                  />
                </>
              )}

              {mode === "net" ? (
                <Bar dataKey="net" shape={<RoundedBar />} {...animation}>
                  {netData.map((row) => (
                    <Cell key={row.month} fill={row.net >= 0 ? ACCENT : LOSS} />
                  ))}
                </Bar>
              ) : (
                <>
                  <Bar dataKey="income" name="In" fill={ACCENT} radius={[3, 3, 0, 0]} {...animation} />
                  <Bar dataKey="expenses" name="Out" fill={LOSS} radius={[3, 3, 0, 0]} {...animation} />
                </>
              )}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}