import { useState } from "react";
import { api, ApiError, type User } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge, Card, ErrorText, Input, Label } from "@/components/ui/primitives";
import { Seo } from "@/components/Seo";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? ""); const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  if (!user) return null;
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setMsg(""); setBusy(true);
    try { setUser(await api<User>("/users/me", { method: "PATCH", json: { name } })); setMsg("Saved."); }
    catch (x) { setErr(x instanceof ApiError ? x.message : "Could not save"); }
    finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <Seo title="Profile and Settings" noindex />
      <h1 className="text-2xl font-bold">Profile and settings</h1>
      <Card>
        <form onSubmit={save} className="space-y-4">
          <ErrorText>{err}</ErrorText>
          {msg && <p role="status" className="text-sm text-success">{msg}</p>}
          <div><Label htmlFor="pname">Name</Label><Input id="pname" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label htmlFor="pmail">Email</Label><Input id="pmail" value={user.email} disabled /></div>
          <p className="text-sm">Role: <Badge>{user.role}</Badge></p>
          <Button type="submit" loading={busy}>Save changes</Button>
        </form>
      </Card>
    </div>
  );
}
