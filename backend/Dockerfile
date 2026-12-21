# Portable escape hatch for Render / Railway / Fly.io container deployments.
# Build from repository root:
#   docker build -f backend/Dockerfile -t devpilot-api .

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    NLTK_DATA=/opt/nltk_data

WORKDIR /app

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r backend/requirements.txt \
    && python -m nltk.downloader -d /opt/nltk_data stopwords punkt punkt_tab

COPY utils ./utils
COPY backend ./backend

EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
