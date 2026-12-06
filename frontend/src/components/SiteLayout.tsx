import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LineChart, LogOut, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher, ThemeToggle } from "@/components/Controls";
import { cn } from "@/lib/utils";

export function SiteLayout() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const links = user
    ? [["/dashboard", t("nav.dashboard", "Dashboard")], ["/valuation", t("nav.valuation", "Valuation")], ["/bulk", t("nav.bulk", "Bulk")],
       ["/history", t("nav.history", "History")], ["/model", t("nav.model", "Model")], ...(user.role === "admin" ? [["/admin", t("nav.admin", "Admin")]] : [])]
    : [["/about", t("nav.about", "About")], ["/faq", t("nav.faq", "FAQ")]];

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground");

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-1.5 focus:text-primary-foreground">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground"><LineChart className="h-4 w-4" /></span>
            <span className="hidden sm:inline">Illiquid Asset Valuation</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map(([to, label]) => <NavLink key={to} to={to} className={linkCls}>{label}</NavLink>)}
            {user && <NavLink to="/faq" className={linkCls}>{t("nav.faq", "FAQ")}</NavLink>}
          </nav>
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher /><ThemeToggle />
            {user ? (
              <>
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => nav("/profile")}>{user.name}</Button>
                <Button variant="outline" size="sm" onClick={async () => { await logout(); nav("/"); }}><LogOut className="h-3.5 w-3.5" /><span className="hidden sm:inline">{t("nav.signout", "Sign out")}</span></Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => nav("/login")}>{t("nav.signin", "Sign in")}</Button>
                <Button size="sm" className="hidden sm:inline-flex" onClick={() => nav("/register")}>{t("nav.signup", "Sign up")}</Button>
              </>
            )}
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-border p-3 md:hidden" aria-label="Mobile">
            {[...links, ...(user ? [["/faq", t("nav.faq", "FAQ")], ["/profile", t("nav.profile", "Profile")]] : [])].map(([to, label]) =>
              <NavLink key={to} to={to} className={linkCls} onClick={() => setOpen(false)}>{label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8"><Outlet /></main>
      <Footer />
    </div>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
      <p>Valuations are model estimates trained on <strong>synthetic data</strong> in this MVP, not investment advice.</p>
      <p className="mt-1">
        <a className="underline hover:text-foreground" href="mailto:harshithakoyee@gmail.com">harshithakoyee@gmail.com</a>
        {" · "}
        <a className="underline hover:text-foreground" href="https://github.com/Preethi06121" target="_blank" rel="noopener noreferrer">GitHub</a>
      </p>
    </footer>
  );
}
