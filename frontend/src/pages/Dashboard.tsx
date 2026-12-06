import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileUp, History as HistoryIcon, LineChart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { fmtDate, fmtNum } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";
import { Seo } from "@/components/Seo";

interface Item { id: number; bond_id: string; clean_price_pct: number; lower_pct: number; upper_pct: number; uncertainty_level: string; created_at: string }

export default function Dashboard() {
  const { user } = useAuth(); const { t, i18n } = useTranslation();
  const [d, setD] = useState<{ total: number; items: Item[] } | null>(null);
  useEffect(() => { api<{ total: number; items: Item[] }>("/valuation/history?page_size=5").then(setD).catch(() => setD({ total: 0, items: [] })); }, []);
  return (
    <div className="space-y-6">
      <Seo title="Dashboard" noindex />
      <h1 className="text-2xl font-bold">{t("dash.title", "Dashboard")} <span className="font-normal text-muted-foreground">· {user?.name}</span></h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-muted-foreground">{t("dash.total", "Total valuations")}</p>{d ? <p className="mt-1 text-3xl font-bold">{d.total}</p> : <Skeleton className="mt-2 h-9 w-16" />}</Card>
        <Link to="/valuation" className={buttonVariants({ className: "h-auto justify-start gap-3 p-5 text-left" })}><LineChart className="h-5 w-5" /><span>New valuation<br /><span className="text-xs font-normal opacity-80">Single bond with interval and SHAP</span></span></Link>
        <Link to="/bulk" className={buttonVariants({ variant: "outline", className: "h-auto justify-start gap-3 p-5 text-left" })}><FileUp className="h-5 w-5" /><span>Bulk upload<br /><span className="text-xs font-normal text-muted-foreground">Up to 500 bonds from CSV</span></span></Link>
      </div>
      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{t("dash.recent", "Recent valuations")}</h2><Link to="/history" className="inline-flex items-center gap-1 text-sm underline"><HistoryIcon className="h-3.5 w-3.5" />All</Link></div>
        {!d ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8" />)}</div> : d.items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("dash.empty", "No valuations yet.")} <Link to="/valuation" className="underline">Create your first</Link></p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {d.items.map((v) => (
              <li key={v.id}><Link to={`/history/${v.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-muted/50">
                <span className="font-medium">{v.bond_id}</span>
                <span>{fmtNum(v.clean_price_pct, i18n.language)} <span className="text-muted-foreground">({fmtNum(v.lower_pct, i18n.language)}–{fmtNum(v.upper_pct, i18n.language)})</span></span>
                <span className="hidden text-muted-foreground sm:inline">{fmtDate(v.created_at, i18n.language)}</span></Link></li>))}
          </ul>)}
      </Card>
    </div>
  );
}
