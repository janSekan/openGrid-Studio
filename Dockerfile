FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npx -y pnpm@10.34.10 install --frozen-lockfile
COPY . .
RUN npm run build

FROM python:3.13-slim
WORKDIR /app
RUN pip install --no-cache-dir fastapi==0.168.3 uvicorn==0.58.0 && mkdir /data && chown 10001 /data
COPY --from=build /app/dist dist
COPY server.py LICENSE ./
ENV PROJECT_DB=/data/opengrid.db
USER 10001
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
