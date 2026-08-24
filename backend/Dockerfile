# Production Dockerfile for TalxBird Python Backend and Celery Worker
FROM python:3.11-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONPATH=/app

WORKDIR /app

# Install system dependencies (build-essential for potential C dependency compilation)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the backend code to /app/backend to match the local package import namespaces
COPY . /app/backend

# Expose port for FastAPI
EXPOSE 4001

# Default command starts uvicorn. This is overridden for the celery worker service in docker-compose.
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "4001"]
