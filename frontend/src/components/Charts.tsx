import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Contribution } from "@/lib/api";
import { fmtNum } from "@/lib/utils";

export const FEATURE_LABELS: Record<string, string> = {
  coupon_rate: "Coupon rate", time_to_maturity: "Time to maturity", rating_code: "Credit rating", benchmark_yield: "Benchmark yield",
  peer_spread: "Peer spread", modified_duration: "Modified duration", liquidity_score: "Liquidity score", sector_code: "Sector",
  previous_price: "Last traded price", days_since_trade: "Days since trade", market_volatility: "Market volatility",
};
const tick = { fill: "hsl(var(--muted-foreground))", fontSize: 12 };

/** Interval shown on a price axis: band = calibrated interval, marker = point estimate. */
export function IntervalBar({ lower, point, upper }: { lower: number; point: number; upper: number }) {
  const pad = Math.max((upper - lower) * 0.5, 0.5);
  const min = lower - pad, max = upper + pad, pos = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <figure aria-label={`Prediction interval from ${lower.toFixed(2)} to ${upper.toFixed(2)}, estimate ${point.toFixed(2)}`}>
      <div className="relative mt-6 h-3 rounded-full bg-muted">
        <div className="absolute inset-y-0 rounded-full bg-primary/40" style={{ left: pos(lower), width: `calc(${pos(upper)} - ${pos(lower)})` }} />
        <div className="absolute -top-1.5 h-6 w-1 rounded bg-primary" style={{ left: pos(point) }} />
        <span className="absolute -top-6 -translate-x-1/2 text-xs text-muted-foreground" style={{ left: pos(lower) }}>{lower.toFixed(2)}</span>
        <span className="absolute -top-6 -translate-x-1/2 text-xs font-semibold" style={{ left: pos(point) }}>{point.toFixed(2)}</span>
        <span className="absolute -top-6 -translate-x-1/2 text-xs text-muted-foreground" style={{ left: pos(upper) }}>{upper.toFixed(2)}</span>
      </div>
      <figcaption className="mt-3 text-xs text-muted-foreground">Clean price, % of face value. Band = calibrated interval; bar = point estimate.</figcaption>
    </figure>
  );
}

export function ShapChart({ contributions, lang }: { contributions: Contribution[]; lang: string }) {
  const data = contributions.slice(0, 8).map((c) => ({ name: FEATURE_LABELS[c.feature] ?? c.feature, v: c.contribution, raw: c.value }));
  return (
    <div className="h-72 w-full" role="img" aria-label="Feature contributions to the predicted price">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={tick} stroke="hsl(var(--border))" />
          <YAxis type="category" dataKey="name" width={130} tick={tick} stroke="hsl(var(--border))" />
          <Tooltip cursor={{ fill: "hsl(var(--muted))" }}
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }}
            formatter={(v: number, _n, p) => [`${v > 0 ? "+" : ""}${fmtNum(v, lang)} pts (input ${fmtNum((p.payload as any).raw, lang)})`, "Effect on price"]} />
          <Bar dataKey="v" radius={3}>
            {data.map((d, i) => <Cell key={i} fill={d.v >= 0 ? "hsl(var(--success))" : "hsl(var(--destructive))"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ImportanceChart({ data }: { data: { feature: string; mean_abs_shap: number }[] }) {
  const rows = data.map((d) => ({ name: FEATURE_LABELS[d.feature] ?? d.feature, v: d.mean_abs_shap }));
  return (
    <div className="h-80 w-full" role="img" aria-label="Global feature importance">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={tick} stroke="hsl(var(--border))" />
          <YAxis type="category" dataKey="name" width={130} tick={tick} stroke="hsl(var(--border))" />
          <Tooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
          <Bar dataKey="v" fill="hsl(var(--primary))" radius={3} name="Mean |SHAP|" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
