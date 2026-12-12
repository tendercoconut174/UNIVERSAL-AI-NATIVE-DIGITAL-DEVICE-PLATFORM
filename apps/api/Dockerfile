# Build from the repository root:  docker build -f apps/api/Dockerfile .
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /srv

COPY packages/runtime /srv/packages/runtime
COPY apps/api/requirements.txt /srv/apps/api/requirements.txt
RUN pip install /srv/packages/runtime -r /srv/apps/api/requirements.txt

COPY apps/api /srv/apps/api
WORKDIR /srv/apps/api

RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
# Hosts (Render, Railway) inject PORT. Migrations run before the server starts.
CMD ["sh", "-c", "alembic upgrade head && python -m app.seed && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
