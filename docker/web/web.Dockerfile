# syntax=docker/dockerfile:1
# Image WEB: menyajikan frontend statis (HTML/CSS/JS + Tailwind) dan
# meneruskan /api ke backend Laravel. Konteks build = akar proyek.

# ===== Tahap 1: build CSS Tailwind =====
FROM node:22-alpine AS css
WORKDIR /app
COPY src/frontend/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY src/frontend/ ./
RUN npm run build && rm -rf node_modules

# ===== Tahap 2: Caddy =====
FROM caddy:2-alpine
COPY docker/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=css /app/ /srv/
