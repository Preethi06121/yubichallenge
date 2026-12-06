import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/primitives";
import { Seo } from "@/components/Seo";
import { FAQ } from "@/i18n/faq";

export default function Faq() {
  const { t, i18n } = useTranslation();
  const [q, setQ] = useState("");
  const items = FAQ[i18n.language.startsWith("hi") ? "hi" : "en"];
  const groups = useMemo(() => {
    const n = q.trim().toLowerCase();
    const hit = items.filter((i) => !n || (i.q + " " + i.a).toLowerCase().includes(n));
    return [...new Set(hit.map((i) => i.cat))].map((cat) => ({ cat, list: hit.filter((i) => i.cat === cat) }));
  }, [q, items]);
  return (
    <div className="mx-auto max-w-3xl">
      <Seo title="FAQ" description="Find answers about bond valuation, prediction intervals, data uploads, and platform security." />
      <h1 className="mb-4 text-3xl font-bold">{t("faq.title", "Frequently asked questions")}</h1>
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input className="pl-9" type="search" aria-label="Search FAQ" placeholder={t("faq.search", "Search questions…")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {groups.length === 0 && <p className="py-10 text-center text-muted-foreground" role="status">{t("faq.none", "No matching questions found")}</p>}
      {groups.map((g) => (
        <section key={g.cat} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{g.cat}</h2>
          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {g.list.map((i) => (
              <details key={i.q} className="group p-4" open={q.trim() !== ""}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">{i.q}<ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden /></summary>
                <p className="mt-2 text-sm text-muted-foreground">{i.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
