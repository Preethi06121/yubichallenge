# Testing Strategy and Invariant Verification

## 1. Overview

The Illiquid Asset Valuation Engine uses a layered testing strategy to verify financial correctness, machine learning behavior, API reliability, security controls and edge-case handling.

The testing framework uses Pytest to organize unit tests, integration tests and invariant verification.

The primary objective is to ensure that valid inputs produce consistent valuation results and invalid or adversarial inputs cannot silently compromise system behavior.

## 2. Testing Architecture

The test suite is organized into the following categories:

| Test Category | Objective |
|---|---|
| Unit Testing | Verify individual financial and utility functions |
| Financial Invariant Testing | Verify mathematical and domain-specific properties |
| ML Testing | Validate prediction outputs and model artifact loading |
| Conformal Testing | Verify prediction interval construction |
| API Integration Testing | Validate complete request-response workflows |
| Security Testing | Verify authentication and authorization |
| Edge-Case Testing | Handle unusual and invalid inputs |

## 3. Financial Engine Testing

The analytical bond engine is tested against fundamental fixed-income properties.

### 3.1 Price-Yield Monotonicity

For a conventional fixed-rate bond with unchanged cash flows:

- Increasing yield should decrease or preserve bond price.
- Decreasing yield should increase or preserve bond price.

The test verifies that the implemented discounting logic respects this relationship.

### 3.2 Non-Negative Valuation

For valid instruments with non-negative future cash flows and positive discount factors, the resulting theoretical price must be non-negative.

### 3.3 Coupon and Maturity Boundaries

Tests cover:

- Zero-coupon bonds.
- Bonds approaching maturity.
- Matured instruments.
- Coupon payment boundaries.
- Principal repayment at maturity.
- Different supported coupon frequencies.

### 3.4 Numerical Stability

The financial engine is tested against:

- Zero yields.
- Negative yields where supported.
- Extremely high yields.
- Invalid compounding frequencies.
- Missing financial inputs.
- NaN and infinite values.

Invalid inputs must be rejected explicitly rather than silently producing unreliable valuations.

## 4. Machine Learning Testing

The ML module is tested independently from the API layer.

Validation includes:

- Successful loading of the serialized model.
- Compatibility between input features and model expectations.
- Correct handling of missing features.
- Rejection of malformed inputs.
- Finite prediction outputs.
- Consistent preprocessing between training and inference.
- Stable behavior for single and batch predictions.

The tests also verify that missing or incompatible model artifacts produce controlled application errors.

## 5. Conformal Prediction Testing

The conformal module must preserve the mathematical properties of prediction intervals.

### 5.1 Interval Ordering

For every valid prediction:

\[
L \leq \hat y \leq U
\]

Where:

- \(L\) is the lower prediction bound.
- \(\hat y\) is the point prediction.
- \(U\) is the upper prediction bound.

### 5.2 Non-Negative Interval Width

\[
U-L \geq 0
\]

### 5.3 Calibration Quantile Verification

The calibration quantile must use the finite-sample corrected order statistic.

Tests should cover:

- Small calibration datasets.
- Empty calibration datasets.
- Different miscoverage levels.
- Quantile index boundary conditions.
- Invalid residual values.
- Missing calibration parameters.

### 5.4 Coverage Evaluation

Empirical coverage is evaluated separately using held-out observations:

\[
Coverage =
\frac{1}{N}
\sum_{i=1}^{N}
\mathbb{1}(y_i \in [L_i,U_i])
\]

Coverage should be compared with the target nominal coverage, alongside average interval width.

Empirical coverage is an evaluation result, not an unconditional guarantee for future market observations.

## 6. API Integration Testing

The API test suite verifies the interaction between request validation, business logic and persistence.

Test scenarios include:

- Successful single-asset valuation.
- Successful bulk valuation.
- Missing required request fields.
- Invalid numerical values.
- Incorrect data types.
- Empty bulk requests.
- Oversized payloads.
- Malformed JSON.
- Model artifact loading failures.
- Database operation failures.

The API should return structured responses and appropriate HTTP error codes.

## 7. Security Testing

Security testing focuses on protecting sensitive application operations.

### Authentication

- Unauthenticated requests to protected routes must be rejected.
- Invalid JWT tokens must not grant access.
- Expired tokens must be rejected.
- Passwords must not be stored in plaintext.

### Authorization

- Standard users must not access restricted administrative operations.
- Administrative routes must verify user permissions on the backend.
- Modified or forged role information must not bypass authorization.

### Input Security

- Malformed payloads must be rejected.
- Unexpected fields must follow the defined schema policy.
- Database operations must use safe parameterized queries or ORM mechanisms.
- User-controlled content must not be trusted or rendered unsafely.

### Rate Limiting

Repeated requests beyond configured limits should be restricted according to the application's rate-limiting policy.

## 8. Adversarial and Edge-Case Testing

The following scenarios are targeted:

| Scenario | Expected Behavior |
|---|---|
| Negative face value | Reject invalid input |
| Missing coupon rate | Apply explicit validation policy |
| Infinite yield | Reject invalid numerical input |
| Matured bond | Apply defined maturity handling |
| Empty portfolio | Return controlled validation response |
| Invalid JWT | Reject protected request |
| Unauthorized admin access | Return authorization error |
| Missing model artifact | Fail safely |
| Empty calibration data | Reject or apply explicit fallback policy |
| Extremely large batch | Enforce configured processing limits |

## 9. Test Execution

Run the complete test suite:

```bash
pytest
```

Run individual test modules:

```bash
pytest tests/test_finance.py -v
pytest tests/test_api.py -v
pytest tests/test_invariants.py -v
```

Run with coverage when the coverage dependency is installed:

```bash
pytest --cov=src/backend/app --cov-report=term-missing
```

## 10. Test Evidence and Reporting

The final submission should record:

- Total tests executed.
- Number of passed and failed tests.
- Test coverage percentage.
- Financial invariant verification results.
- API integration test results.
- Security test results.
- Environment and dependency versions.

Only results produced by executing the final submitted code should be reported.

## 11. Acceptance Criteria

The implementation is considered ready for evaluation when:

1. The complete test suite executes successfully.
2. Financial calculations satisfy their tested mathematical invariants.
3. Model inference handles supported inputs correctly.
4. Conformal intervals satisfy ordering and calibration logic.
5. Protected API endpoints enforce authentication and authorization.
6. Invalid and adversarial inputs are handled safely.
7. The application can be built and executed using the documented deployment procedure.