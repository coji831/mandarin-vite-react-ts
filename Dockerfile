# One image: the API and the built web app. Not yet built or run; see compose.yaml.
FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
# Reads the private @coji831 packages. It exists in this stage only and is not in the final image.
ARG NPM_TOKEN
COPY . .
RUN npm ci --include=dev
# `generate` never connects; the address only has to exist.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
  npm exec --workspace=@mandarin/backend -- prisma generate
RUN VITE_API_URL=/ npm run build && rm -f .npmrc

FROM base AS runtime
ENV NODE_ENV=production
ENV WEB_DIST_DIR=/app/apps/frontend/dist
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3001
CMD ["node", "apps/backend/dist/nest/main.js"]
