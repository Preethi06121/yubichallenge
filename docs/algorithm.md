# Algorithm and Mathematical Methodology

## 1. Overview

The Illiquid Asset Valuation Engine combines three principal computational components:

1. Deterministic bond valuation.
2. Machine learning-based fair-value estimation.
3. Split-conformal prediction for uncertainty quantification.

The objective is to combine financial domain knowledge with data-driven prediction while making uncertainty explicit.

## 2. Deterministic Bond Valuation

### 2.1 Discounted Cash-Flow Model

A conventional fixed-rate bond generates periodic coupon payments and a final principal repayment.

Its theoretical price is calculated by discounting future cash flows:

\[
P=\sum_{t=1}^{N}\frac{C}{(1+y/m)^t}
+\frac{F}{(1+y/m)^N}
\]

Where:

- \(P\): Theoretical bond price.
- \(C\): Coupon payment per period.
- \(F\): Face value.
- \(y\): Annualized yield.
- \(m\): Compounding frequency.
- \(N\): Remaining coupon periods.

The formula assumes regular coupon periods and a consistent yield convention. Irregular schedules require explicit date-based cash-flow discounting.

### 2.2 Price-Yield Relationship

Bond prices and yields generally have an inverse relationship.

When the required yield increases, the present value of future fixed cash flows decreases.

This relationship is a fundamental financial invariant used to validate the analytical engine.

### 2.3 Cash-Flow Discounting

Each future cash flow is discounted independently using its corresponding discount factor.

\[
DF_t=\frac{1}{(1+y/m)^t}
\]

The present value of an individual cash flow is:

\[
PV_t=CF_t \times DF_t
\]

The bond price is the sum of the present values of all remaining cash flows.

## 3. Machine Learning Valuation

The machine learning component estimates fair value using a trained predictive model.

### 3.1 Input Processing

The input pipeline validates and prepares the bond characteristics required by the trained model.

Depending on the actual training configuration, preprocessing may include:

- Numerical feature validation.
- Missing-value handling.
- Feature transformation.
- Categorical feature encoding.
- Consistent feature ordering.

Training and inference must use identical preprocessing logic.

### 3.2 Model Training

The training workflow consists of:

1. Loading the valuation dataset.
2. Validating and cleaning input observations.
3. Preparing model features and target values.
4. Splitting observations into training, validation and calibration or evaluation partitions as appropriate.
5. Training the selected regression model.
6. Evaluating prediction quality.
7. Serializing the trained model.
8. Saving evaluation and calibration artifacts.

The exact algorithm and hyperparameters must match the implementation in the training module.

### 3.3 Model Inference

During inference, the application:

1. Loads the serialized model.
2. Prepares the validated input features.
3. Executes model prediction.
4. Returns the estimated fair value.
5. Passes the prediction to the uncertainty estimation component.

## 4. Split-Conformal Prediction

Machine learning produces point estimates, but a point estimate alone does not communicate prediction uncertainty.

Split-conformal prediction provides a statistically grounded method for constructing prediction intervals using a separate calibration dataset.

### 4.1 Calibration Dataset

The available observations are separated into training and calibration partitions.

The model is trained without using calibration observations for parameter fitting.

### 4.2 Nonconformity Scores

For each calibration observation:

\[
r_i=|y_i-\hat y_i|
\]

Where:

- \(y_i\): Actual observed value.
- \(\hat y_i\): Model prediction.
- \(r_i\): Absolute prediction residual.

### 4.3 Calibration Quantile

For a target miscoverage rate \(\alpha\), sort the calibration residuals in ascending order.

The finite-sample conformal quantile is selected using:

\[
k=\lceil(n+1)(1-\alpha)\rceil
\]

Where \(n\) is the number of calibration observations.

The calibration threshold is:

\[
q=r_{(k)}
\]

If \(k>n\), the implementation must handle the finite-sample boundary correctly, conventionally by using an infinite threshold.

### 4.4 Prediction Interval

For a new prediction \(\hat y\), the uncertainty interval is:

\[
L=\hat y-q
\]

\[
U=\hat y+q
\]

Therefore:

\[
PI(x)=[\hat y-q,\hat y+q]
\]

Where \(L\) represents the lower bound and \(U\) represents the upper bound.

### 4.5 Statistical Assumptions

The standard marginal coverage guarantee depends on exchangeability between calibration observations and future observations.

This guarantee does not imply:

- Guaranteed coverage for every individual asset.
- Guaranteed coverage under arbitrary market distribution shifts.
- Guaranteed accuracy of the underlying point prediction.
- Guaranteed protection against poor-quality calibration data.

Monitoring and recalibration are important when market conditions or the asset population change.

## 5. Integrated Valuation Workflow

The computational workflow is:

```mermaid
flowchart TD
    A[Bond Input]
    B[Input Validation]
    C[Analytical Bond Pricing]
    D[Feature Preparation]
    E[ML Model Prediction]
    F[Conformal Calibration]
    G[Valuation Response]

    A --> B
    B --> C
    B --> D
    D --> E
    E --> F
    C --> G
    F --> G
```

The analytical calculations and ML inference provide separate valuation information. Their outputs must be combined according to the implemented valuation-service logic.

The final response should clearly distinguish the analytical price, ML fair-value estimate and prediction interval wherever these are exposed separately.

## 6. Computational Complexity

For a bond with \(N\) remaining cash-flow periods:

| Operation | Expected complexity |
|---|---|
| Cash-flow generation | O(N) |
| Discounted cash-flow valuation | O(N) |
| Residual calculation | O(n) |
| Sorting calibration residuals | O(n log n) |
| Quantile lookup after sorting | O(1) |
| Model inference | Model-dependent |

The complexity of ML inference depends on the selected model architecture, feature count and input batch size.

## 7. Numerical and Financial Edge Cases

The implementation should explicitly address:

- Zero-coupon bonds.
- Zero-yield instruments.
- Negative yields where supported.
- Matured bonds.
- Zero or invalid face values.
- Missing coupon information.
- Extreme yield values.
- Invalid compounding frequencies.
- Non-finite numerical inputs.
- Empty calibration datasets.
- Calibration quantile boundary conditions.

## 8. Limitations

The accuracy of the valuation depends on the representativeness and quality of the training data.

The analytical bond model does not independently capture all credit, liquidity, default and market microstructure effects.

Conformal prediction quantifies uncertainty under its statistical assumptions but cannot eliminate model error or guarantee reliable intervals during arbitrary distribution shifts.