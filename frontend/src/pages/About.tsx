import { ReadingProgress } from "@/components/ReadingProgress";
import { Seo } from "@/components/Seo";

const S = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-8"><h2 className="mb-2 text-xl font-semibold">{title}</h2><div className="space-y-3 text-muted-foreground">{children}</div></section>
);

export default function About() {
  return (
    <article className="mx-auto max-w-3xl">
      <ReadingProgress />
      <Seo title="About" description="Understand the financial calculations, ML models, and uncertainty methodology behind our bond valuation platform." />
      <h1 className="mb-6 text-3xl font-bold">How the valuation works</h1>
      <S title="The question">
        <p>Illiquid bonds trade rarely, so there is often no fresh market price. The platform answers three questions: what is the estimated fair value, how uncertain is that estimate, and which factors contributed to it.</p>
      </S>
      <S title="1. Deterministic finance engine">
        <p>Cash-flow schedules, day-count fractions (ACT/ACT, ACT/360, ACT/365, 30/360), accrued interest, clean and dirty price, yield to maturity, Macaulay and modified duration, convexity and credit spread are computed with standard formulas and checked against reference cases.</p>
      </S>
      <S title="2. Machine-learning price">
        <p>Linear regression, random forest and XGBoost are trained on coupon, time to maturity, rating, benchmark yield, peer spread, duration, liquidity, sector, last traded price, days since last trade and market volatility. They are compared on chronologically later data to avoid look-ahead bias.</p>
        <p><strong>Data caveat:</strong> this MVP uses clearly labelled synthetic data. Reported accuracy demonstrates the pipeline and must not be read as real-market performance.</p>
      </S>
      <S title="3. Calibrated uncertainty">
        <p>Split conformal prediction reserves a calibration set the model never trained on, measures its absolute errors, and uses their quantile as the interval half-width. Calibration is done per liquidity bucket so rarely traded bonds get wider intervals.</p>
        <p>A 90% interval means that across bonds like those in the calibration data about 90% of true prices land inside it. It is not a 90% probability for a single bond, and it can under-cover when a bond looks unlike the training data; the app warns when inputs are out of range.</p>
      </S>
      <S title="4. Explanations">
        <p>SHAP values are computed from the actual model and your inputs, and add up exactly to the difference between the model baseline and the predicted price.</p>
      </S>
      <S title="Limitations">
        <p>Regular coupon grids, no holiday calendars or ex-coupon periods, and the market-volatility input defaults to the training median when omitted. Not investment advice.</p>
      </S>
    </article>
  );
}
