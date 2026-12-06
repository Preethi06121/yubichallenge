import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type User } from "@/lib/api";
import { fmtDate } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge, Card, ErrorText, Select, Skeleton } from "@/components/ui/primitives";
import { Seo } from "@/components/Seo";

interface Log { id: number; actor_user_id: number | null; action: string; resource_type: string | null; resource_id: string | null; timestamp: string; metadata: Record<string, unknown> | null }

export default function Admin() {
  const { user: me } = useAuth();
  const [tab, setTab] = useState<"users" | "audit">("users");
  const [users, setUsers] = useState<User[] | null>(null); const [logs, setLogs] = useState<Log[] | null>(null); const [err, setErr] = useState("");

  const load = useCallback(() => {
    if (tab === "users") api<{ items: User[] }>("/admin/users?page_size=100").then((r) => setUsers(r.items)).catch((e) => setErr(e.message));
    else api<{ items: Log[] }>("/admin/audit-logs?page_size=100").then((r) => setLogs(r.items)).catch((e) => setErr(e.message));
  }, [tab]);
  useEffect(load, [load]);

  const patch = async (id: number, body: Record<string, unknown>) => {
    setErr("");
    try { await api(`/admin/users/${id}`, { method: "PATCH", json: body }); load(); }
    catch (x) { setErr(x instanceof ApiError ? x.message : "Update failed"); }
  };

  return (
    <div className="space-y-5">
      <Seo title="Admin Dashboard" noindex />
      <h1 className="text-2xl font-bold">Admin</h1>
      <div className="flex gap-2" role="tablist">
        {(["users", "audit"] as const).map((k) => (
          <Button key={k} role="tab" aria-selected={tab === k} variant={tab === k ? "default" : "outline"} size="sm" onClick={() => { setErr(""); setTab(k); }}>{k === "users" ? "User management" : "Audit logs"}</Button>))}
      </div>
      <ErrorText>{err}</ErrorText>
      <Card className="overflow-x-auto p-0">
        {tab === "users" ? (!users ? <div className="p-4"><Skeleton className="h-32" /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-muted-foreground"><tr><th className="p-3">User</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3"><div className="font-medium">{u.name}</div><div className="text-xs text-muted-foreground">{u.email}</div></td>
                  <td><Select className="h-8 w-28" aria-label={`Role for ${u.email}`} value={u.role} disabled={u.id === me?.id} onChange={(e) => patch(u.id, { role: e.target.value })}><option>user</option><option>admin</option></Select></td>
                  <td><Badge tone={u.is_active ? "success" : "danger"}>{u.is_active ? "active" : "disabled"}</Badge></td>
                  <td>{fmtDate(u.created_at)}</td>
                  <td className="pr-3 text-right"><Button size="sm" variant={u.is_active ? "outline" : "default"} disabled={u.id === me?.id} onClick={() => patch(u.id, { is_active: !u.is_active })}>{u.is_active ? "Disable" : "Activate"}</Button></td>
                </tr>))}
            </tbody>
          </table>)) : (!logs ? <div className="p-4"><Skeleton className="h-32" /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-muted-foreground"><tr><th className="p-3">Time</th><th>Actor</th><th>Action</th><th>Resource</th><th>Details</th></tr></thead>
            <tbody className="divide-y divide-border">
              {logs.map((l) => (
                <tr key={l.id}><td className="p-3 whitespace-nowrap">{fmtDate(l.timestamp)}</td><td>{l.actor_user_id ?? "–"}</td><td className="font-mono text-xs">{l.action}</td>
                  <td>{l.resource_type ? `${l.resource_type}#${l.resource_id}` : "–"}</td><td className="font-mono text-xs">{l.metadata ? JSON.stringify(l.metadata) : ""}</td></tr>))}
            </tbody>
          </table>))}
      </Card>
      <p className="text-xs text-muted-foreground">Model and dataset management are not part of this MVP.</p>
    </div>
  );
}
