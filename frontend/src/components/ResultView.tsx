import { AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ValuationResult } from "@/lib/api";
import { fmtMoney, fmtNum } from "@/lib/utils";
import { Badge, Card } from "@/components/ui/primitives";
import { CopyButton } from "@/components/CopyButton";
import { IntervalBar, ShapChart } from "@/components/Charts";

export function ResultView({ r }: { r: ValuationResult }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const f = r.financials;
  const pct = (x?: number | null) => (x == null ? "–" : `${fmtNum(x * 100, lang, 3)}%`);
  const tone = r.uncertainty_level === "low" ? "success" : r.uncertainty_level === "medium" ? "warn" : "danger";
  const summary = `${r.bond_id}: clean price ${r.predicted_clean_price_pct.toFixed(2)}% of face ` +
    `(${(r.interval.nominal_coverage * 100).toFixed(0)}% interval ${r.interval.lower_pct.toFixed(2)}–${r.interval.upper_pct.toFixed(2)}), ` +
    `uncertainty ${r.uncertainty_level}, model ${r.model_version}`;
  const rows: [string, string][] = f.error ? [] : [
    ["Yield to maturity", pct(f.yield_to_maturity)], ["Credit spread vs benchmark", pct(f.credit_spread)],
    ["Dirty price", fmtMoney(f.dirty_price ?? 0, r.currency, lang)], ["Accrued interest", fmtMoney(f.accrued_interest ?? 0, r.currency, lang)],
    ["Coupon payment", fmtMoney(f.coupon_payment ?? 0, r.currency, lang)], ["Macaulay duration (yrs)", fmtNum(f.macaulay_duration ?? 0, lang)],
    ["Modified duration", fmtNum(f.modified_duration ?? 0, lang)], ["Convexity", fmtNum(f.convexity ?? 0, lang)],
  ];

  return (
    <div className="space-y-5">
      {r.ood_warnings.length > 0 && (
        <Card className="border-primary/60 bg-primary/10">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> Out-of-distribution warning</p>
          <p className="mt-1 text-sm">These inputs fall outside the range the model was trained on, so the interval may be unreliable:</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{r.ood_warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Card>
      )}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{t("val.predicted", "Predicted clean price")} · {r.bond_id}</p>
            <p className="mt-1 text-4xl font-bold tracking-tight">{fmtNum(r.predicted_clean_price_pct, lang)}<span className="text-lg font-medium text-muted-foreground"> % of face</span></p>
            <p className="mt-1 text-muted-foreground">{fmtMoney(r.predicted_clean_price, r.currency, lang)} per bond</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge tone={tone}>Uncertainty: {r.uncertainty_level}</Badge>
            <CopyButton text={summary} label="Copy summary" />
          </div>
        </div>
        <h3 className="mt-6 text-sm font-semibold">{t("val.interval", "Calibrated prediction interval")} ({(r.interval.nominal_coverage * 100).toFixed(0)}% nominal)</h3>
        <p className="text-sm text-muted-foreground">{fmtMoney(r.interval_amount.lower, r.currency, lang)} – {fmtMoney(r.interval_amount.upper, r.currency, lang)} · liquidity bucket: {r.interval.liquidity_bucket}</p>
        <IntervalBar lower={r.interval.lower_pct} point={r.predicted_clean_price_pct} upper={r.interval.upper_pct} />
        <p className="mt-3 rounded-md bg-muted p-3 text-xs text-muted-foreground">{r.interval.note}</p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-semibold">{t("val.financials", "Financial metrics")}</h3>
          {f.error ? <p className="text-sm text-muted-foreground">Yield metrics unavailable: {f.error}</p> : (
            <dl className="divide-y divide-border text-sm">
              {rows.map(([k, v]) => <div key={k} className="flex justify-between py-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Computed from the predicted price by the deterministic finance engine.</p>
        </Card>
        <Card>
          <h3 className="font-semibold">{t("val.explain", "What drove this price (SHAP)")}</h3>
          <p className="mb-2 text-xs text-muted-foreground">Baseline {fmtNum(r.explanation.base_value, lang)} → prediction {fmtNum(r.predicted_clean_price_pct, lang)}. Green raises the price, red lowers it.</p>
          <ShapChart contributions={r.explanation.contributions} lang={lang} />
        </Card>
      </div>

      {r.cash_flows.length > 0 && (
        <Card>
          <h3 className="mb-3 font-semibold">{t("val.cashflows", "Remaining cash flows")}</h3>
          <div className="max-h-64 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-left text-muted-foreground"><tr><th className="py-1.5">Date</th><th>Coupon</th><th>Principal</th><th className="text-right">Total</th></tr></thead>
              <tbody className="divide-y divide-border">
                {r.cash_flows.map((c) => (
                  <tr key={c.date}><td className="py-1.5">{c.date}</td><td>{fmtNum(c.coupon, lang)}</td><td>{fmtNum(c.principal, lang)}</td><td className="text-right font-medium">{fmtNum(c.total, lang)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">Model version: {r.model_version}</p>
    </div>
  );
}
