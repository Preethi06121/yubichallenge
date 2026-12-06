import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/Seo";

function Shell({ code, title, body, title_tag }: { code: string; title: string; body: string; title_tag: string }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <Seo title={title_tag} noindex />
      <p className="text-6xl font-extrabold text-primary">{code}</p>
      <h1 className="mt-3 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{body}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/dashboard"><Button>{t("notfound.back", "Back to dashboard")}</Button></Link>
        <Link to="/"><Button variant="outline">{t("notfound.home", "Go home")}</Button></Link>
      </div>
    </div>
  );
}
export const NotFound = () => { const { t } = useTranslation(); return <Shell code="404" title_tag="Page not found" title={t("notfound.title", "Page not found")} body="The page you are looking for does not exist or has moved." />; };
export const Forbidden = () => { const { t } = useTranslation(); return <Shell code="403" title_tag="Access denied" title={t("forbidden.title", "You don't have access to this page")} body="This area requires administrator permissions." />; };
export const ServerErrorView = () => { const { t } = useTranslation(); return <Shell code="500" title_tag="Something went wrong" title={t("error.title", "Something went wrong")} body="An unexpected error occurred. Please try again in a moment." />; };
