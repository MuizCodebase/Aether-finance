import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "../utils/format";
import { prefersReducedMotion } from "../utils/prefersReducedMotion";

// Two series, one page: income in the accent, spending in the loss hue, both
// filled very faintly so the lines stay the loud part.
export default function CashFlowChart({ data }) {
  const reduceMotion = prefersReducedMotion();
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="flowIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(158 30% 62%)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="hsl(158 30% 62%)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="flowSpend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(18 52% 64%)" stopOpacity={0.16} />
              <stop offset="100%" stopColor="hsl(18 52% 64%)" stopOpacity={0} />
            </linearGradient>
          </defs>

          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "hsl(220 8% 58%)", fontSize: 12 }}
            dy={6}
          />
          {/* A single faint gridline set, left-aligned labels, no axis line. */}
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            tick={{ fill: "hsl(220 8% 58%)", fontSize: 11 }}
            tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
          />
          <Tooltip
            cursor={{ stroke: "hsl(220 11% 26%)", strokeWidth: 1 }}
            contentStyle={{
              background: "hsl(220 13% 11%)",
              border: "1px solid hsl(220 11% 19%)",
              borderRadius: "10px",
              boxShadow: "0 24px 48px -24px rgba(0,0,0,0.65)",
              fontSize: "13px",
              padding: "8px 10px",
            }}
            labelStyle={{ color: "hsl(220 8% 58%)", marginBottom: 4 }}
            itemStyle={{ color: "hsl(40 18% 93%)" }}
            formatter={(value) => formatCurrency(value, { cents: false })}
          />
          <Area
            type="monotone"
            dataKey="income"
            name="In"
            stroke="hsl(158 30% 62%)"
            strokeWidth={1.75}
            fill="url(#flowIncome)"
            isAnimationActive={!reduceMotion}
            animationDuration={800}
            animationEasing="ease-out"
          />
          <Area
            type="monotone"
            dataKey="expenses"
            name="Out"
            stroke="hsl(18 52% 64%)"
            strokeWidth={1.75}
            fill="url(#flowSpend)"
            isAnimationActive={!reduceMotion}
            animationDuration={800}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}