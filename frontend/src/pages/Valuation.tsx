import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api, ApiError, type ValuationResult } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, ErrorText, Input, Label, Select, Skeleton } from "@/components/ui/primitives";
import { ResultView } from "@/components/ResultView";
import { Seo } from "@/components/Seo";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const shift = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };
const RATINGS = ["AAA", "AA", "A", "BBB", "BB", "B"];
const SECTORS = ["financial", "infrastructure", "corporate", "utilities", "real_estate", "energy"];

const initial = () => ({
  bond_id: "DEMO-001", face_value: "1000", coupon_rate: "8.5", issue_date: shift(-730), maturity_date: shift(365 * 5), valuation_date: shift(0),
  coupon_frequency: "2", day_count: "ACT/ACT", credit_rating: "A", sector: "infrastructure", currency: "INR",
  last_traded_price: "99.5", last_trade_date: shift(-30), liquidity_score: "0.4", benchmark_yield: "7.0", market_volatility: "",
});

export default function Valuation() {
  const { t } = useTranslation();
  const [f, setF] = useState(initial);
  const [res, setRes] = useState<ValuationResult | null>(null);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: keyof ReturnType<typeof initial>) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    const body: Record<string, unknown> = {
      bond_id: f.bond_id, face_value: +f.face_value, coupon_rate: +f.coupon_rate, issue_date: f.issue_date, maturity_date: f.maturity_date,
      valuation_date: f.valuation_date, coupon_frequency: +f.coupon_frequency, day_count: f.day_count, credit_rating: f.credit_rating,
      sector: f.sector, currency: f.currency, last_traded_price: +f.last_traded_price, last_trade_date: f.last_trade_date,
      liquidity_score: +f.liquidity_score, benchmark_yield: +f.benchmark_yield,
    };
    if (f.market_volatility !== "") body.market_volatility = +f.market_volatility;
    try { setRes(await api<ValuationResult>("/valuation/predict", { json: body })); }
    catch (x) { setErr(x instanceof ApiError ? (x.status === 429 ? "Rate limit reached. Try again in a minute." : x.message) : "Something went wrong"); }
    finally { setBusy(false); }
  };

  const field = (k: keyof ReturnType<typeof initial>, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><Label htmlFor={k}>{label}</Label><Input id={k} value={f[k]} onChange={set(k)} required={k !== "market_volatility"} {...props} /></div>
  );
  const sel = (k: keyof ReturnType<typeof initial>, label: string, opts: string[]) => (
    <div><Label htmlFor={k}>{label}</Label><Select id={k} value={f[k]} onChange={set(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</Select></div>
  );

  return (
    <div className="space-y-6">
      <Seo title="Bond Valuation" noindex />
      <h1 className="text-2xl font-bold">{t("val.title", "Bond valuation")}</h1>
      <Card>
        <form onSubmit={submit} className="space-y-5">
          <ErrorText>{err}</ErrorText>
          <fieldset className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <legend className="mb-2 text-sm font-semibold">{t("val.input", "Bond details")}</legend>
            {field("bond_id", t("val.bond_id", "Bond ID"), { maxLength: 40, pattern: "[A-Za-z0-9._\\-]{1,40}", title: "Letters, digits, . _ - only" })}
            {field("face_value", t("val.face_value", "Face value"), { type: "number", min: 1, step: "any" })}
            {field("coupon_rate", t("val.coupon", "Coupon rate (%)"), { type: "number", min: 0, max: 30, step: "any" })}
            {sel("coupon_frequency", t("val.frequency", "Coupon frequency / yr"), ["1", "2", "4", "12"])}
            {field("issue_date", t("val.issue", "Issue date"), { type: "date" })}
            {field("maturity_date", t("val.maturity", "Maturity date"), { type: "date" })}
            {field("valuation_date", t("val.val_date", "Valuation date"), { type: "date" })}
            {sel("day_count", t("val.day_count", "Day count"), ["ACT/ACT", "ACT/360", "ACT/365", "30/360"])}
            {sel("credit_rating", t("val.rating", "Credit rating"), RATINGS)}
            {sel("sector", t("val.sector", "Sector"), SECTORS)}
            {sel("currency", t("val.currency", "Currency"), ["INR", "USD", "EUR"])}
            {field("benchmark_yield", t("val.benchmark", "Benchmark yield (%)"), { type: "number", min: -1, max: 30, step: "any" })}
            {field("last_traded_price", t("val.last_price", "Last traded price (% of face)"), { type: "number", min: 1, max: 300, step: "any" })}
            {field("last_trade_date", t("val.last_date", "Last trade date"), { type: "date" })}
            <div>
              <Label htmlFor="liquidity_score">{t("val.liquidity", "Liquidity score (0–1)")}: {f.liquidity_score}</Label>
              <input id="liquidity_score" type="range" min={0} max={1} step={0.01} value={f.liquidity_score} onChange={set("liquidity_score")} className="h-10 w-full accent-[hsl(var(--primary))]" />
            </div>
            {field("market_volatility", t("val.volatility", "Market volatility (bps, optional)"), { type: "number", min: 0, step: "any" })}
          </fieldset>
          <Button type="submit" loading={busy}>{busy ? t("val.running", "Running model…") : t("val.submit", "Estimate value")}</Button>
        </form>
      </Card>
      {busy && !res && <div className="space-y-4" aria-live="polite"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>}
      {res && <section aria-label={t("val.result", "Result")}><ResultView r={res} /></section>}
    </div>
  );
}
