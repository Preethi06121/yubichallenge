# Stage 1: Build React + TypeScript frontend using pinned lockfile
FROM node:20.18.1-alpine AS frontend-builder
WORKDIR /app/frontend
COPY src/frontend/package.json src/frontend/package-lock.json ./
RUN npm ci
COPY src/frontend/ ./
RUN npm run build

# Stage 2: Production Python 3.12 runtime with pinned dependencies
FROM python:3.12.8-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/src/backend

COPY src/backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY src/backend/ ./src/backend/
COPY --from=frontend-builder /app/frontend/dist ./src/frontend/dist
COPY tests/ ./tests/
COPY pytest.ini ./

WORKDIR /app/src/backend
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]