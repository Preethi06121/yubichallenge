import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api, ApiError, type ValuationResult } from "@/lib/api";
import { ErrorText, Skeleton } from "@/components/ui/primitives";
import { ResultView } from "@/components/ResultView";
import { Seo } from "@/components/Seo";

export default function Detail() {
  const { id } = useParams();
  const [r, setR] = useState<ValuationResult | null>(null); const [err, setErr] = useState("");
  useEffect(() => {
    setR(null); setErr("");
    api<ValuationResult>(`/valuation/history/${encodeURIComponent(id ?? "")}`).then(setR)
      .catch((e) => setErr(e instanceof ApiError && e.status === 404 ? "Valuation not found." : "Could not load this valuation."));
  }, [id]);
  return (
    <div className="space-y-5">
      <Seo title="Valuation Details" noindex />
      <Link to="/history" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to history</Link>
      <ErrorText>{err}</ErrorText>
      {!r && !err && <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>}
      {r && <ResultView r={r} />}
    </div>
  );
}
