FROM node:20-alpine AS base
WORKDIR /usr/src/app
COPY package*.json ./

# FROM base AS development
# RUN npm install
# COPY . .
# EXPOSE 3001
# CMD ["npm", "run", "start:dev"]

FROM base AS development
RUN npm install
COPY . .
RUN rm -rf node_modules && npm install
EXPOSE 3001
CMD ["npm", "run", "start:dev"]

FROM base AS builder
RUN npm ci
COPY . .
RUN npm run build
RUN npm prune --production

FROM node:20-alpine AS production
WORKDIR /usr/src/app
RUN mkdir -p uploads/avatars && chown -R node:node uploads
USER node

COPY --chown=node:node --from=builder /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=builder /usr/src/app/dist ./dist
COPY --chown=node:node --from=builder /usr/src/app/package*.json ./

EXPOSE 3001
CMD ["node", "dist/main"]