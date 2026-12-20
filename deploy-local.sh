#!/bin/sh
set -eu
cd "$(dirname "$0")"
stack="${STACK_DIR:-$HOME/docker/stacks/opengrid-studio}"
mkdir -p "$stack/source"
git archive HEAD Dockerfile .dockerignore server.py package.json pnpm-lock.yaml src public index.html rsbuild.config.js LICENSE | tar -x -C "$stack/source"
sed 's|build: .*|build: ./source|' compose.yaml > "$stack/compose.yaml"
cd "$stack"
docker compose up -d --build
