import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { fmtDate, fmtNum } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, ErrorText, Input, Select, Skeleton } from "@/components/ui/primitives";
import { CopyButton } from "@/components/CopyButton";
import { Seo } from "@/components/Seo";

interface Item { id: number; bond_id: string; clean_price_pct: number; lower_pct: number; upper_pct: number; uncertainty_level: string; model_version: string; created_at: string }
interface Page { page: number; page_size: number; total: number; items: Item[] }

export default function History() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1); const [sort, setSort] = useState("created_at"); const [order, setOrder] = useState("desc");
  const [q, setQ] = useState(""); const [qq, setQq] = useState("");
  const [data, setData] = useState<Page | null>(null); const [err, setErr] = useState("");

  useEffect(() => { const h = setTimeout(() => { setQq(q); setPage(1); }, 300); return () => clearTimeout(h); }, [q]); // debounce
  useEffect(() => {
    setData(null); setErr("");
    const p = new URLSearchParams({ page: String(page), page_size: "15", sort, order });
    if (qq) p.set("q", qq);
    api<Page>(`/valuation/history?${p}`).then(setData).catch((e) => setErr(e.message));
  }, [page, sort, order, qq]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <div className="space-y-5">
      <Seo title="Valuation History" noindex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("hist.title", "Valuation history")}</h1>
        <a href="/api/valuation/history/export" className={buttonVariants({ variant: "outline" })}><Download className="h-4 w-4" />{t("hist.export", "Export CSV")}</a>
      </div>
      <div className="flex flex-wrap gap-3">
        <Input className="max-w-xs" placeholder="Search bond ID prefix" aria-label="Search bond ID" maxLength={40} pattern={"[A-Za-z0-9._\\-]*"} value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="w-44" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="created_at">Date</option><option value="predicted_clean_price">Price</option><option value="bond_identifier">Bond ID</option>
        </Select>
        <Select className="w-32" aria-label="Order" value={order} onChange={(e) => setOrder(e.target.value)}><option value="desc">Descending</option><option value="asc">Ascending</option></Select>
      </div>
      <ErrorText>{err}</ErrorText>
      <Card className="overflow-x-auto p-0">
        {!data && !err ? <div className="space-y-2 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-8" />)}</div> : data && data.items.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">{t("hist.none", "No valuations found.")} <Link className="underline" to="/valuation">Create one</Link></p>
        ) : data && (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-muted-foreground"><tr><th className="p-3">Bond</th><th>Clean price %</th><th>Interval</th><th>Uncertainty</th><th>Date</th><th /></tr></thead>
            <tbody className="divide-y divide-border">
              {data.items.map((v) => (
                <tr key={v.id}>
                  <td className="p-3 font-medium"><span className="mr-2">{v.bond_id}</span><CopyButton text={v.bond_id} label="Copy ID" /></td>
                  <td>{fmtNum(v.clean_price_pct, i18n.language)}</td><td>{fmtNum(v.lower_pct, i18n.language)} – {fmtNum(v.upper_pct, i18n.language)}</td>
                  <td>{v.uncertainty_level}</td><td>{fmtDate(v.created_at, i18n.language)}</td><td><Link className="underline" to={`/history/${v.id}`}>Details</Link></td>
                </tr>))}
            </tbody>
          </table>)}
      </Card>
      {data && data.total > data.page_size && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>)}
    </div>
  );
}
