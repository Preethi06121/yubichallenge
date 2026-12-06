import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { fmtNum } from "@/lib/utils";
import { Badge, Card, ErrorText, Skeleton } from "@/components/ui/primitives";
import { ImportanceChart } from "@/components/Charts";
import { Seo } from "@/components/Seo";

type Grp = Record<string, { n: number; coverage: number; avg_width: number }>;
interface Cov { coverage: number; avg_width: number; by_liquidity: Grp; by_rating: Grp }
interface Metrics {
  model_version: string; selected_model: string; trained_at: string; note: string;
  data: { source: string; rows: number; train: number; selection: number; calibration: number; test: number };
  comparison: Record<string, { test: { mae: number; rmse: number; r2: number; mape: number } }>;
  conformal: { alpha: number; method: string };
  coverage: { nominal: number } & Record<string, any>;
  global_importance: { feature: string; mean_abs_shap: number }[];
}

export default function Model() {
  const { t, i18n } = useTranslation(); const l = i18n.language;
  const [m, setM] = useState<Metrics | null>(null); const [err, setErr] = useState("");
  useEffect(() => { api<Metrics>("/models/metrics").then(setM).catch(() => setErr("Could not load model metrics.")); }, []);
  if (err) return <ErrorText>{err}</ErrorText>;
  if (!m) return <div className="space-y-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-48" /><Skeleton className="h-64" /></div>;

  const nominal = m.coverage.nominal as number;
  const served: Cov = m.coverage["mondrian_by_liquidity_SERVED"];
  const global: Cov = m.coverage["global_quantile"];
  const pct = (x: number) => `${fmtNum(x * 100, l, 1)}%`;
  const covRows = (title: string, a: Grp, b: Grp) => (
    <Card>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="py-1">Group</th><th>n</th><th>Served coverage</th><th>Served width</th><th>Global-q coverage</th></tr></thead>
        <tbody className="divide-y divide-border">{Object.entries(a).map(([k, v]) => (
          <tr key={k}><td className="py-1.5 font-medium">{k}</td><td>{v.n}</td><td>{pct(v.coverage)}</td><td>{fmtNum(v.avg_width, l)}</td><td>{pct(b[k]?.coverage ?? 0)}</td></tr>))}</tbody></table>
    </Card>
  );

  return (
    <div className="space-y-6">
      <Seo title="Model Performance" noindex />
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">{t("model.title", "Model performance")}</h1><Badge>{m.model_version}</Badge></div>
      <Card className="border-primary/60 bg-primary/10 text-sm"><strong>Synthetic data.</strong> {m.note} Train / selection / calibration / test = {m.data.train} / {m.data.selection} / {m.data.calibration} / {m.data.test} rows, split chronologically.</Card>

      <Card>
        <h2 className="mb-2 font-semibold">Model comparison (held-out test set, price in % of face)</h2>
        <table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="py-1">Model</th><th>MAE</th><th>RMSE</th><th>R²</th><th>MAPE</th></tr></thead>
          <tbody className="divide-y divide-border">{Object.entries(m.comparison).map(([k, v]) => (
            <tr key={k}><td className="py-1.5 font-medium">{k.replace("_", " ")} {k === m.selected_model && <Badge tone="success">served</Badge>}</td>
              <td>{fmtNum(v.test.mae, l, 3)}</td><td>{fmtNum(v.test.rmse, l, 3)}</td><td>{fmtNum(v.test.r2, l, 3)}</td><td>{fmtNum(v.test.mape, l, 2)}%</td></tr>))}</tbody></table>
        <p className="mt-2 text-xs text-muted-foreground">The served model was chosen on a separate selection set, not on the test set.</p>
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold">Interval coverage (nominal {pct(nominal)})</h2>
        <p className="mb-3 text-sm text-muted-foreground">{m.conformal.method}. Empirical coverage on the test set:</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-md bg-muted p-4"><p className="text-xs text-muted-foreground">Served (per-liquidity quantiles)</p><p className="text-2xl font-bold">{pct(served.coverage)}</p><p className="text-xs text-muted-foreground">avg width {fmtNum(served.avg_width, l)} pts</p></div>
          <div className="rounded-md bg-muted p-4"><p className="text-xs text-muted-foreground">Single global quantile</p><p className="text-2xl font-bold">{pct(global.coverage)}</p><p className="text-xs text-muted-foreground">avg width {fmtNum(global.avg_width, l)} pts</p></div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Coverage can sit slightly below nominal because calibration and test data are different time periods and groups are finite samples.</p>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">{covRows("Coverage by liquidity bucket", served.by_liquidity, global.by_liquidity)}{covRows("Coverage by credit rating", served.by_rating, global.by_rating)}</div>

      <Card><h2 className="mb-2 font-semibold">Global feature importance (mean |SHAP|)</h2><ImportanceChart data={m.global_importance} /></Card>
    </div>
  );
}
