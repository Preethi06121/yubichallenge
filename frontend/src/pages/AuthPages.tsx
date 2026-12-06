import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, ErrorText, Input, Label } from "@/components/ui/primitives";
import { PasswordInput } from "@/components/PasswordInput";
import { Seo } from "@/components/Seo";

export function Login() {
  const { login } = useAuth(); const { t } = useTranslation(); const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/dashboard";
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await login(email, pw); nav(from, { replace: true }); }
    catch (x) { setErr(x instanceof ApiError && x.status === 429 ? "Too many attempts. Please wait a minute." : t("auth.invalid", "Invalid email or password")); }
    finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md">
      <Seo title="Sign in" description="Sign in to Illiquid Asset Valuation." noindex />
      <Card>
        <h1 className="mb-4 text-xl font-bold">{t("auth.login_title", "Sign in to your account")}</h1>
        <form onSubmit={submit} className="space-y-4">
          <ErrorText>{err}</ErrorText>
          <div><Label htmlFor="email">{t("auth.email", "Email")}</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><Label htmlFor="pw">{t("auth.password", "Password")}</Label><PasswordInput id="pw" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <Button type="submit" className="w-full" loading={busy}>{t("nav.signin", "Sign in")}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">{t("auth.no_account", "No account?")} <Link className="font-medium text-foreground underline" to="/register">{t("nav.signup", "Sign up")}</Link></p>
      </Card>
    </div>
  );
}

export function Register() {
  const { register } = useAuth(); const { t } = useTranslation(); const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", pw: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await register(f.name, f.email, f.pw); nav("/dashboard", { replace: true }); }
    catch (x) { setErr(x instanceof ApiError ? x.message : "Registration failed"); }
    finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md">
      <Seo title="Create account" description="Create an Illiquid Asset Valuation account." noindex />
      <Card>
        <h1 className="mb-4 text-xl font-bold">{t("auth.register_title", "Create your account")}</h1>
        <form onSubmit={submit} className="space-y-4">
          <ErrorText>{err}</ErrorText>
          <div><Label htmlFor="name">{t("auth.name", "Name")}</Label><Input id="name" required maxLength={80} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label htmlFor="remail">{t("auth.email", "Email")}</Label><Input id="remail" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div>
            <Label htmlFor="rpw">{t("auth.password", "Password")}</Label>
            <PasswordInput id="rpw" required minLength={10} maxLength={128} autoComplete="new-password" aria-describedby="pwh" value={f.pw} onChange={(e) => setF({ ...f, pw: e.target.value })} />
            <p id="pwh" className="mt-1 text-xs text-muted-foreground">{t("auth.password_hint", "At least 10 characters")}</p>
          </div>
          <Button type="submit" className="w-full" loading={busy}>{t("nav.signup", "Sign up")}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">{t("auth.have_account", "Already registered?")} <Link className="font-medium text-foreground underline" to="/login">{t("nav.signin", "Sign in")}</Link></p>
      </Card>
    </div>
  );
}
