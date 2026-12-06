# Illiquid Asset Valuation Engine

**A Hybrid Quantitative Finance and Machine Learning System for Illiquid Fixed-Income Assets**

## 1. Project Overview

The Illiquid Asset Valuation Engine is a full-stack valuation platform designed to estimate the fair value of illiquid corporate bonds and thinly traded fixed-income instruments.

Unlike actively traded securities, illiquid assets often lack reliable market prices and sufficient transaction data. This creates challenges in determining fair value and quantifying valuation uncertainty.

The system combines three components:

- **Deterministic Financial Modeling:** Analytical bond pricing and yield sensitivity calculations based on fixed-income mathematics.
- **Machine Learning Valuation:** A trained predictive model for estimating asset fair value.
- **Split-Conformal Prediction:** Calibrated prediction intervals that quantify uncertainty around model estimates.

The objective is to provide transparent, reproducible valuations with measurable uncertainty rather than relying exclusively on historical market prices or black-box predictions.

## 2. Key Features

- Analytical bond valuation and cash-flow discounting.
- Machine learning-based fair-value estimation.
- Split-conformal prediction intervals.
- Single-asset and bulk portfolio valuation.
- Yield sensitivity and financial diagnostics.
- Historical valuation tracking.
- Model performance and calibration monitoring.
- JWT authentication and role-based access control.
- Argon2 password hashing and request rate limiting.
- Interactive React dashboard.
- English and Hindi localization.
- Dark and light themes.

## 3. System Architecture

```text
             React + TypeScript Frontend
                         |
                    REST / JSON
                         |
                 FastAPI Application
                         |
              Authentication & Validation
                         |
                 Valuation Service
                    /        \
                   /          \
          Analytical Engine   ML Engine
                |                |
          Bond Pricing       Fair Value
          Cash Flows         Prediction
          Yield Metrics      Conformal Bounds
                   \          /
                    \        /
                 Valuation Result
                         |
                  Persistence Layer
                         |
                 Dashboard / API
```

### Component Responsibilities

| Component | Responsibility |
|---|---|
| Frontend | User interaction, visualization and portfolio management |
| FastAPI | API routing, validation and request handling |
| Finance Engine | Deterministic bond mathematics |
| ML Engine | Predictive fair-value estimation |
| Conformal Module | Prediction interval calibration |
| Database | User information and valuation history |
| Security Module | Authentication and authorization |

## 4. Valuation Methodology

### 4.1 Analytical Bond Pricing

The analytical engine calculates bond value using discounted future cash flows.

For a conventional fixed-rate bond:

\[
P=\sum_{t=1}^{N}\frac{C}{(1+y/m)^t}
+\frac{F}{(1+y/m)^N}
\]

Where:

- \(P\): Bond price
- \(C\): Coupon payment per period
- \(F\): Face value
- \(y\): Annualized yield
- \(m\): Compounding frequency
- \(N\): Number of remaining coupon periods

The implementation must explicitly define its day-count convention, settlement-date treatment, compounding assumptions and accrued-interest handling.

### 4.2 Machine Learning Valuation

The trained model estimates fair value from the input features supported by the training pipeline.

Model artifacts:

- `model.joblib`: Serialized trained model.
- `conformal.json`: Calibration parameters.
- `metrics.json`: Recorded model evaluation metrics.

Document the actual training dataset, feature definitions, preprocessing, model algorithm and train/test split methodology here.

### 4.3 Split-Conformal Prediction

The conformal module estimates uncertainty intervals around the model prediction.

For a calibration set of size \(n\), calculate absolute residuals:

\[
r_i=|y_i-\hat y_i|
\]

For target miscoverage rate \(\alpha\), select the appropriate finite-sample corrected residual quantile:

\[
q=\text{Quantile}_{\lceil(n+1)(1-\alpha)\rceil}
(r_1,\ldots,r_n)
\]

The resulting interval is:

\[
[\hat y-q,\hat y+q]
\]

The standard marginal coverage guarantee depends on exchangeability between calibration and future observations. It does not guarantee coverage under arbitrary distribution shifts.

## 5. Repository Structure

```text
yubi-challenge/
│
├── README.md
├── SUBMISSION.md
├── Dockerfile
├── pytest.ini
├── .gitignore
│
├── src/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   ├── finance/
│   │   │   ├── ml/
│   │   │   ├── config.py
│   │   │   ├── db.py
│   │   │   ├── limiter.py
│   │   │   ├── main.py
│   │   │   ├── schemas.py
│   │   │   ├── security.py
│   │   │   └── service.py
│   │   │
│   │   ├── artifacts/
│   │   └── requirements.txt
│   │
│   └── frontend/
│       ├── src/
│       │   ├── components/
│       │   ├── context/
│       │   ├── i18n/
│       │   ├── lib/
│       │   └── pages/
│       ├── package.json
│       └── package-lock.json
│
└── tests/
    ├── conftest.py
    ├── test_finance.py
    ├── test_api.py
    └── test_invariants.py
```

## 6. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python 3.12, FastAPI |
| Financial Computing | NumPy |
| Machine Learning | XGBoost |
| Model Serialization | Joblib |
| Database | SQLLite |
| Authentication | JWT, Argon2 |
| Testing | Pytest |
| Deployment | Docker |

All runtime dependencies must be pinned using the committed dependency files and lockfiles.

## 7. Installation and Execution

### Prerequisites

- Docker Engine or Docker Desktop.
- Git.

### One-Command Execution

Build and start the application:

```bash
docker build -t yubi-valuation . && docker run --rm -p 8000:8000 yubi-valuation
```

Access the API documentation:

- Swagger UI: http://localhost:8000/docs
- API: http://localhost:8000

### Automated Testing

Run the test suite:

```bash
docker run --rm --entrypoint pytest yubi-valuation /app/tests
```

This assumes the Docker image includes the test dependencies and copies the tests into `/app/tests`.

### Local Development

**Backend**

```bash
cd src/backend
python -m venv venv
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend**

```bash
cd src/frontend
npm ci
npm run dev
```

## 8. Testing and Financial Invariants

The automated test suite targets the following properties:

| Test | Expected invariant |
|---|---|
| Price-yield relationship | Higher yields should not increase conventional fixed-rate bond prices |
| Positive cash flows | Valid positive-cash-flow instruments should have non-negative prices |
| Maturity boundary | Principal repayment must be handled correctly |
| Coupon boundary | Coupon frequency and payment dates must be handled consistently |
| Numerical stability | Invalid and extreme numerical inputs must be rejected or handled safely |
| Prediction intervals | Lower bound must not exceed upper bound |
| Authentication | Protected endpoints reject unauthorized requests |
| Authorization | Restricted administrative operations enforce role checks |
| Bulk valuation | Individual records must not contaminate one another |
| Input validation | Malformed and adversarial payloads are rejected |

Tests should also cover zero yields, negative yields where supported, zero-coupon bonds, matured instruments, missing values, non-finite inputs and extreme market parameters.

## 09. Security and Reliability

The application incorporates the following security mechanisms:

- Password hashing using Argon2.
- JWT-based authentication.
- Role-based authorization for administrative routes.
- Request schema validation using Pydantic.
- Rate limiting for API requests.
- Environment-based configuration.
- Restricted cross-origin access.
- Secure handling of application secrets.

Document the actual configuration and security tests for each implemented control. Do not claim protections that have not been implemented and verified.

## 10. Known Limitations and Future Improvements

Potential limitations include:

- Limited availability of reliable transaction data for illiquid securities.
- Sensitivity to training-data representativeness.
- Prediction interval degradation under distribution shifts.
- Increased computational cost for large portfolio batches.
- Dependence on the quality and freshness of model artifacts.

Potential improvements include:

- Automated model retraining and drift detection.
- Additional credit-risk and liquidity features.
- Time-aware model validation.
- Scalable asynchronous bulk valuation.
- Production-grade monitoring and model versioning.

## 11. Reproducibility

The repository includes:

- Pinned Python dependencies.
- Node dependency lockfile.
- Versioned model artifacts.
- Automated tests.
- Docker-based execution.
- Sample evaluation data.

The same submitted Git commit should reproduce the documented application behavior within the stated environment and configuration.

---

**Project:** Illiquid Asset Valuation Engine  
**Problem Statement:** Illiquid Asset Valuation & Uncertainty Calibration 
**Candidate:** Koyye Preethi Harshitha
**Institution:** VIT AP
**Repository:** https://github.com/Preethi06121/yubichallenge.git