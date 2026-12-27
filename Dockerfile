# Built with docker-bake.hcl, which makes both images at once.
FROM node:26.15.1-alpine AS base
WORKDIR /app

# Only what decides which packages are installed, so that a change of the code
# does not install them again.
FROM base AS manifests
COPY package.json package-lock.json .npmrc ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
# Sets up Git hooks, and Husky is not a production dependency.
RUN npm pkg delete scripts.prepare

FROM manifests AS source
RUN npm ci
COPY . ./

FROM source AS api-build
RUN npm run build -- --filter=api

FROM source AS web-build
ARG APP_VERSION
RUN if [ -n "$APP_VERSION" ]; then npm pkg set "version=${APP_VERSION#v}" --workspace=web; fi
RUN npm run build -- --filter=web

FROM manifests AS api-dependencies
RUN npm ci --omit=dev --workspace=api

FROM manifests AS web-dependencies
RUN npm ci --omit=dev --workspace=web

# The images keep the layout of the repository: each app has some packages in
# its own node_modules, in other versions than the ones in the root.
FROM base AS retro-api

# Prisma may write engine files under node_modules during `migrate deploy`,
# so the runtime user must own the copied files.
COPY --chown=node:node --from=api-dependencies /app ./
COPY --chown=node:node --from=api-build /app/packages/shared/.dist ./packages/shared/.dist
COPY --chown=node:node --from=api-build /app/apps/api/dist ./apps/api/dist
COPY --chown=node:node apps/api/prisma.config.ts ./apps/api/
COPY --chown=node:node apps/api/prisma ./apps/api/prisma

EXPOSE 3000

USER node
WORKDIR /app/apps/api

CMD [ "npm", "run", "start:migrate:prod" ]

FROM base AS retro-web

ENV CI=true
ENV SERVER_PORT=8080
EXPOSE 8080

COPY --from=web-dependencies /app ./
COPY --from=web-build /app/apps/web/dist ./apps/web/dist
COPY apps/web/server.js ./apps/web/

USER node
WORKDIR /app/apps/web

CMD [ "node", "server.js" ]
