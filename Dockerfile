FROM python:3.12-slim

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

WORKDIR /app
COPY backend backend
COPY frontend frontend

RUN mkdir /data && chown 1000:1000 /data
USER 1000

CMD ["python", "backend/server.py"]
