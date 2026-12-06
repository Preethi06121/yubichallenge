// Thin fetch wrapper: cookies carry the session (HttpOnly), CSRF token travels in a header.
// The CSRF token is kept in sessionStorage so refresh still works after a page reload.
const CSRF_KEY = "csrf";
export const getCsrf = () => sessionStorage.getItem(CSRF_KEY);
export const setCsrf = (v: string | null) => (v ? sessionStorage.setItem(CSRF_KEY, v) : sessionStorage.removeItem(CSRF_KEY));

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function detailToMessage(d: unknown): string {
  if (typeof d === "string") return d;
  if (Array.isArray(d))
    return d.slice(0, 4).map((e: any) => `${(e.loc || []).slice(1).join(".") || "input"}: ${e.msg}`).join("; ");
  return "Request failed";
}

let refreshing: Promise<boolean> | null = null;
async function tryRefresh(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      const csrf = getCsrf();
      if (!csrf) return false;
      const r = await fetch("/api/auth/refresh", { method: "POST", credentials: "include", headers: { "X-CSRF-Token": csrf } });
      if (!r.ok) return false;
      setCsrf((await r.json()).csrf_token);
      return true;
    })().finally(() => setTimeout(() => (refreshing = null), 0));
  }
  return refreshing;
}

export async function api<T = any>(path: string, opts: { method?: string; json?: unknown; form?: FormData } = {}, retry = true): Promise<T> {
  const method = opts.method ?? (opts.json || opts.form ? "POST" : "GET");
  const headers: Record<string, string> = {};
  if (opts.json !== undefined) headers["Content-Type"] = "application/json";
  const csrf = getCsrf();
  if (method !== "GET" && csrf) headers["X-CSRF-Token"] = csrf;
  const res = await fetch(`/api${path}`, {
    method, headers, credentials: "include",
    body: opts.form ?? (opts.json !== undefined ? JSON.stringify(opts.json) : undefined),
  });
  if (res.status === 401 && retry && !path.startsWith("/auth/") && (await tryRefresh())) return api<T>(path, opts, false);
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, detailToMessage(data.detail));
  return data as T;
}

export interface User { id: number; name: string; email: string; role: string; is_active: boolean; is_verified: boolean; created_at: string }
export interface Contribution { feature: string; value: number; contribution: number }
export interface ValuationResult {
  valuation_id?: number; created_at?: string; bond_id: string; currency: string; model_version: string;
  predicted_clean_price_pct: number; predicted_clean_price: number;
  interval: { lower_pct: number; upper_pct: number; width_pct: number; nominal_coverage: number; liquidity_bucket: string; note: string };
  interval_amount: { lower: number; upper: number };
  uncertainty_level: "low" | "medium" | "high";
  financials: { error?: string; coupon_payment?: number; accrued_interest?: number; clean_price?: number; dirty_price?: number;
    yield_to_maturity?: number; macaulay_duration?: number; modified_duration?: number; convexity?: number; credit_spread?: number | null };
  cash_flows: { date: string; coupon: number; principal: number; total: number }[];
  explanation: { base_value: number; contributions: Contribution[] };
  ood_warnings: string[];
}
