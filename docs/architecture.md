# System Architecture – Illiquid Asset Valuation Engine

## 1. Overview

The Illiquid Asset Valuation Engine follows a modular full-stack architecture combining deterministic financial calculations, machine learning inference and split-conformal uncertainty estimation.

The system is designed to separate presentation, business logic, financial computation, model inference and data persistence. This separation improves maintainability, testability and independent verification of individual components.

## 2. High-Level Architecture

```mermaid
flowchart TD
    A[React + TypeScript Frontend]
    B[FastAPI Application]
    C[Authentication and Validation]
    D[Valuation Service]
    E[Analytical Bond Engine]
    F[Machine Learning Engine]
    G[Conformal Calibration]
    H[Database]
    I[Valuation Results]

    A --> B
    B --> C
    C --> D
    D --> E
    D --> F
    F --> G
    E --> I
    G --> I
    I --> H
    I --> A
```

## 3. Frontend Architecture

The frontend is developed using React, TypeScript, Vite and Tailwind CSS.

Its primary responsibilities include:

- Providing interfaces for individual bond valuation.
- Supporting bulk portfolio valuation.
- Displaying valuation results and uncertainty intervals.
- Visualizing pricing metrics and model diagnostics.
- Displaying historical valuation records.
- Managing authentication and protected routes.
- Supporting English and Hindi localization.
- Providing dark and light themes.

The frontend communicates with the backend through REST APIs using JSON request and response structures.

## 4. Backend Architecture

The backend uses FastAPI and follows a modular application structure.

### API Layer

Responsible for:
- Receiving valuation requests.
- Validating request payloads.
- Managing authentication and authorization.
- Handling individual and bulk valuation endpoints.
- Returning structured responses.

### Service Layer

The valuation service coordinates the execution of financial calculations and ML inference.

It acts as the central orchestration component and prevents API routes from directly implementing financial or machine learning logic.

### Financial Engine

The financial module performs deterministic fixed-income calculations, including:

- Bond cash-flow generation.
- Discounted cash-flow pricing.
- Yield-related calculations.
- Financial boundary-condition handling.

### Machine Learning Engine

The ML module handles:

- Model artifact loading.
- Input feature preparation.
- Model inference.
- Prediction generation.
- Conformal uncertainty estimation.

### Persistence Layer

The database layer manages application data and valuation history.

It separates database operations from financial computation and API routing.

## 5. Valuation Execution Flow

The application processes a valuation request through the following stages:

1. **Request Reception:** The user submits bond characteristics through the frontend or API.
2. **Authentication:** Protected endpoints verify the user's authentication credentials.
3. **Input Validation:** Pydantic schemas validate required fields, types and financial constraints.
4. **Analytical Computation:** The financial engine calculates deterministic bond pricing metrics.
5. **ML Inference:** The trained model processes supported features and generates a fair-value estimate.
6. **Uncertainty Estimation:** The conformal module applies calibration parameters to construct a prediction interval.
7. **Persistence:** The valuation result and relevant metadata are stored.
8. **Response Generation:** The backend returns structured valuation results.
9. **Visualization:** The frontend presents fair value, uncertainty bounds and financial diagnostics.

## 6. Machine Learning Artifact Management

The backend maintains versioned model-related artifacts:

| Artifact | Responsibility |
|---|---|
| model.joblib | Serialized trained prediction model |
| conformal.json | Conformal calibration parameters |
| metrics.json | Model evaluation information |

Model artifacts should be generated using a documented training pipeline and loaded consistently during inference.

The model's expected feature order, preprocessing configuration and compatible dependency versions must remain consistent between training and deployment.

## 7. Security Architecture

The application incorporates security mechanisms at the backend boundary:

- Argon2 password hashing.
- JWT-based authentication.
- Role-based authorization.
- Request rate limiting.
- Pydantic input validation.
- Environment-based secret configuration.
- Restricted CORS configuration.

Administrative endpoints must independently verify permissions rather than relying only on frontend route protection.

## 8. Deployment Architecture

The application is packaged using Docker to provide a reproducible deployment environment.

The container is responsible for installing dependencies, preparing the frontend and backend runtime, loading the required model artifacts and starting the application.

The documented deployment workflow should support building and running the application through a single command.

## 9. Reliability and Design Considerations

The modular architecture provides the following benefits:

- Independent testing of financial calculations.
- Separation of model inference from API logic.
- Reusable valuation services.
- Consistent input validation.
- Centralized persistence.
- Easier model replacement and version management.
- Improved maintainability.

## 10. Scalability Considerations

Potential bottlenecks at higher workloads include:

- Model inference latency.
- Large bulk valuation requests.
- Database write contention.
- Memory consumption during batch processing.

Future improvements may include asynchronous batch execution, database indexing, model inference optimization, caching and horizontal backend scaling.