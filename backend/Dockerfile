# CampusCycle API. Build from the project root:
#   docker build -t campuscycle-api ./backend
FROM python:3.13-slim

WORKDIR /srv

# Installing packages before copying the code lets Docker reuse this slow step.
COPY requirements.txt requirements-rag.txt ./
RUN pip install --no-cache-dir -r requirements.txt -r requirements-rag.txt

COPY app ./app
COPY data/processed ./data/processed
COPY knowledge ./knowledge
COPY models ./models

# Do not run as the administrator user.
RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
# Render sets PORT. On our own computers it is 8000.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
