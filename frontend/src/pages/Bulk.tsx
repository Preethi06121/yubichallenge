import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api, ApiError } from "@/lib/api";
import { fmtNum } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge, Card, ErrorText } from "@/components/ui/primitives";
import { Seo } from "@/components/Seo";
import { Link } from "react-router-dom";

const TEMPLATE = `bond_id,coupon_rate,issue_date,maturity_date,valuation_date,credit_rating,sector,last_traded_price,last_trade_date,liquidity_score,benchmark_yield,face_value,coupon_frequency,day_count,currency
BOND-001,8.5,2023-01-15,2030-01-15,2026-12-01,A,corporate,99.5,2026-10-20,0.5,7.0,1000,2,30/360,INR
BOND-002,9.25,2022-06-30,2031-06-30,2026-12-01,BBB,infrastructure,97.2,2026-09-02,0.3,7.0,1000,2,ACT/ACT,INR
`;
interface BatchResult { processed: number; failed: number; results: { row: number; valuation_id: number; bond_id: string; clean_price_pct: number; lower_pct: number; upper_pct: number; uncertainty_level: string }[]; errors: { row: number; error: string }[] }

export default function Bulk() {
  const { t, i18n } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [out, setOut] = useState<BatchResult | null>(null);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  const template = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "bond-template.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const upload = async () => {
    if (!file) return;
    setErr(""); setOut(null);
    if (file.size > 1_000_000) return setErr("File is larger than 1 MB.");
    if (!file.name.toLowerCase().endsWith(".csv")) return setErr("Only .csv files are accepted.");
    setBusy(true);
    try { const fd = new FormData(); fd.append("file", file); setOut(await api<BatchResult>("/valuation/batch", { form: fd })); }
    catch (x) { setErr(x instanceof ApiError ? (x.status === 429 ? "Rate limit reached. Try again in a minute." : x.message) : "Upload failed"); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <Seo title="Bulk Valuation" noindex />
      <h1 className="text-2xl font-bold">{t("bulk.title", "Bulk valuation")}</h1>
      <Card className="space-y-4">
        <p className="text-sm text-muted-foreground">Upload a CSV (max 500 rows, 1 MB, UTF-8). Prices are % of face; yields and rates are in percent. Dates use YYYY-MM-DD.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={template}><Download className="h-4 w-4" />Template</Button>
          <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" id="csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <Button variant="outline" onClick={() => input.current?.click()}><Upload className="h-4 w-4" />{file ? file.name : "Choose CSV"}</Button>
          <Button onClick={upload} disabled={!file} loading={busy}>{busy ? "Processing…" : t("bulk.upload", "Upload & value")}</Button>
        </div>
        <ErrorText>{err}</ErrorText>
        {busy && <div className="h-2 overflow-hidden rounded bg-muted" role="progressbar" aria-label="Processing CSV"><div className="h-full w-1/3 animate-pulse rounded bg-primary" /></div>}
      </Card>
      {out && (
        <Card>
          <div className="mb-3 flex items-center gap-3"><Badge tone="success">{out.processed} valued</Badge>{out.failed > 0 && <Badge tone="danger">{out.failed} failed</Badge>}<Link className="ml-auto text-sm underline" to="/history">Open history</Link></div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground"><tr><th className="py-1.5">Row</th><th>Bond</th><th>Clean price %</th><th>Interval</th><th>Uncertainty</th><th /></tr></thead>
              <tbody className="divide-y divide-border">
                {out.results.map((r) => (
                  <tr key={r.valuation_id}><td className="py-1.5">{r.row}</td><td>{r.bond_id}</td><td className="font-medium">{fmtNum(r.clean_price_pct, i18n.language)}</td>
                    <td>{fmtNum(r.lower_pct, i18n.language)} – {fmtNum(r.upper_pct, i18n.language)}</td><td>{r.uncertainty_level}</td>
                    <td><Link className="underline" to={`/history/${r.valuation_id}`}>Details</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {out.errors.length > 0 && (
            <div className="mt-4"><h2 className="mb-1 text-sm font-semibold">Rows with problems</h2>
              <ul className="space-y-1 text-sm text-destructive">{out.errors.map((e, i) => <li key={i}>Row {e.row}: {e.error}</li>)}</ul></div>
          )}
        </Card>
      )}
    </div>
  );
}
