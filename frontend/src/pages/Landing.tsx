import { Link } from "react-router-dom";
import { Activity, Gauge, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import CoreHero from "@/components/ui/syntra-hero";
import { Footer } from "@/components/SiteLayout";
import { Seo } from "@/components/Seo";
import { useAuth } from "@/context/AuthContext";

export default function Landing() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const cards = [
    [Gauge, t("land.q1", "What is it worth?"), t("land.a1", "A model trained on bond features estimates the clean price, then a deterministic finance engine derives yield, duration and convexity.")],
    [Activity, t("land.q2", "How sure are we?"), t("land.a2", "Split conformal prediction wraps the estimate in an interval calibrated on held-out data, wider for illiquid bonds.")],
    [Layers, t("land.q3", "Why that number?"), t("land.a3", "SHAP shows how each input (coupon, spread, liquidity, last trade) pushed the price up or down.")],
  ] as const;
  return (
    // The landing page is a light design in every app theme; force-light pins the shared tokens to light.
    <div className="force-light bg-[#f8f7f3] text-[#171717]">
      <Seo title="Illiquid Asset Valuation" description="AI-powered valuation platform for illiquid fixed-income instruments with explainable ML and calibrated uncertainty estimates." />
      <CoreHero />
      <section id="how-it-works" className="mx-auto max-w-5xl scroll-mt-24 px-4 py-20">
        <h2 className="mb-10 text-center text-2xl font-medium tracking-tight sm:text-3xl">{t("land.title", "Three questions, answered for every bond")}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map(([Icon, title, body]) => (
            <div key={title} className="rounded-2xl border border-[#d9d6d0] bg-white/70 p-6">
              <Icon className="mb-4 h-6 w-6 text-[#ff7a2f]" aria-hidden />
              <h3 className="mb-1.5 font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-[#74716c]">{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to={user ? "/valuation" : "/register"} className="inline-flex h-12 items-center rounded-full bg-[#171717] px-7 text-sm font-medium text-white transition-colors hover:bg-[#ff7a2f]">
            {user ? t("land.open", "Open the valuation tool") : t("land.create", "Create a free account")}
          </Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
