import { Helmet } from "react-helmet-async";

const SUFFIX = "Illiquid Asset Valuation";
export function Seo({ title, description, noindex }: { title: string; description?: string; noindex?: boolean }) {
  return (
    <Helmet>
      <title>{title === SUFFIX ? SUFFIX : `${title} | ${SUFFIX}`}</title>
      {description && <meta name="description" content={description} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
}
