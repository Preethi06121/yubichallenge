# Submission: Illiquid Asset Valuation Engine

- **Candidate Name:** Koyye Preethi Harshitha
- **College Roll Number:** 23BCE7902
- **Problem Statement:** Illiquid Asset Valuation & Uncertainty Calibration: Develop an inference engine to price non-actively traded fixed-income instruments, outputting point estimates accompanied by rigorous, mathematically sound confidence metrics.
1. Problem Definition

Illiquid corporate bonds and thinly traded fixed-income instruments often lack reliable market prices and sufficient transaction data. Traditional valuation approaches may struggle to capture the combined effects of interest rates, credit risk, liquidity and market uncertainty.

The objective of this project is to develop a hybrid valuation engine that estimates fair value and provides calibrated uncertainty intervals. It combines deterministic fixed-income mathematics with machine learning and split-conformal prediction to produce transparent and reproducible valuation outputs.

2. Solution Approach with Use Case

The application provides an integrated workflow for individual asset valuation and bulk portfolio evaluation.

Users authenticate and access the valuation dashboard.

Users enter bond characteristics or upload portfolio data.

The backend validates inputs and applies financial calculations.

The analytical engine calculates bond pricing and yield-related metrics.

The machine learning pipeline estimates fair value using the trained model.

Split-conformal calibration generates prediction intervals.

Results are stored for historical analysis and displayed through interactive visualizations.

Decision Trade-offs:

Deterministic financial modeling provides interpretability but may not capture every market-specific pricing factor.

Machine learning captures nonlinear relationships but depends on training-data quality.

Split-conformal prediction provides statistically grounded uncertainty intervals under exchangeability assumptions, without requiring a particular prediction-error distribution.

A hybrid architecture combines financial domain knowledge with data-driven estimation.

3. User Interface Design

The application uses React, TypeScript and Tailwind CSS to provide an interactive valuation dashboard.

Major interface components include:

Single-asset valuation interface.

Bulk portfolio valuation.

Valuation history and result tracking.

Interactive pricing and sensitivity charts.

Model diagnostics and prediction intervals.

Authentication and protected administrative pages.

Dark/light theme support.

English and Hindi language switching.

The interface communicates both estimated fair value and associated uncertainty, rather than presenting a prediction as an exact market price.

4. System Architecture & Technical Approach

The system follows a modular full-stack architecture.

Frontend: React, TypeScript and Vite provide the user interface and communicate with the backend through REST APIs.

Backend: FastAPI handles request validation, authentication, authorization and valuation orchestration.

Analytical Engine: The finance module implements discounted cash-flow bond pricing and yield-related calculations.

For a conventional fixed-rate bond:

[
P=\sum_{t=1}^{N}\frac{C}{(1+y/m)^t}
+\frac{F}{(1+y/m)^N}
]

Where (C) is periodic coupon payment, (F) is face value, (y) is annualized yield, (m) is compounding frequency and (N) is the remaining number of coupon periods.

Machine Learning Engine: A serialized trained model estimates fair value from the supported input features. Model artifacts and preprocessing requirements are maintained separately from the API layer.

Uncertainty Estimation: Split-conformal prediction uses calibration residuals to construct prediction intervals around model estimates.

Persistence: The database stores valuation history and application records.

Security: Argon2 password hashing, JWT authentication, role-based authorization and request rate limiting protect application endpoints.

5. Invariants, Concurrency & Edge Conditions

The implementation is designed to enforce the following properties:

Conventional fixed-rate bond prices should not increase when yield increases, holding other inputs constant.

Valid positive cash-flow instruments should produce non-negative valuations.

Invalid, missing and non-finite financial inputs must be rejected or handled explicitly.

Prediction intervals must maintain the ordering of lower bound, point estimate and upper bound.

Bulk valuation requests must process individual instruments independently.

Protected endpoints must reject unauthenticated requests.

Administrative operations must enforce role-based permissions.

Financial calculations must handle maturity and coupon boundary conditions consistently.

Testing targets zero-coupon bonds, matured instruments, extreme yields, malformed payloads, missing values, authentication failures and bulk-processing edge cases.

Concurrency and data consistency are handled through the application's request-processing and persistence mechanisms. Any stronger concurrency guarantees are subject to the actual database transaction and isolation configuration.

6. Empirical Benchmarks & Performance Metrics

The project includes a trained valuation model, model evaluation artifacts and an automated testing suite.

Quantitative performance claims are not included in this submission because reproducible benchmark measurements must be established against the final evaluation environment.

The evaluation methodology covers:

Prediction error and out-of-sample model performance.

Prediction interval coverage and average interval width.

API response latency.

Bulk valuation throughput.

Memory consumption under increasing workloads.

Financial invariant and API test execution.

All reported results should be obtained using documented datasets, hardware configurations and reproducible test procedures.

7. Trade-Off Analysis & Scalability Limits

The architecture prioritizes modularity, financial interpretability and reproducibility.

The deterministic engine provides a transparent pricing foundation, while machine learning introduces flexibility for nonlinear valuation patterns. Conformal calibration adds uncertainty estimation at the cost of maintaining a representative calibration dataset.

At higher throughput, potential bottlenecks include model inference, bulk request processing, database writes and memory consumption.

Future scalability improvements include asynchronous batch processing, model inference optimization, database indexing, caching of reusable calculations and horizontal backend scaling.

Distribution shifts in market conditions and changes in asset characteristics remain important limitations requiring monitoring and recalibration.

8. AI Assistance Audit Log

AI development assistance was used during implementation for architecture exploration, code drafting, debugging, documentation and test-case generation.

AI-generated code and suggestions were treated as proposals rather than verified implementations.

An important verification requirement involved financial pricing logic: a mathematically plausible implementation can still mishandle coupon periods, compounding frequency or maturity boundaries. Such logic must be checked against the bond-pricing formulation and validated through deterministic test cases before acceptance.

Final implementation decisions, financial calculations, dependency configurations and test results must be independently reviewed against the actual source code.