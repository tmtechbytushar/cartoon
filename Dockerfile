# Multi-stage Production Dockerfile for cartoon.mehmedit.com
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY client/package*.json ./client/
RUN npm --prefix client ci

COPY client ./client
RUN npm --prefix client run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

COPY package*.json ./
RUN npm ci --omit=dev

COPY server ./server
COPY --from=builder /app/client/dist ./client/dist

RUN mkdir -p /app/server/data /app/server/uploads/audio /app/server/uploads/characters

EXPOSE 4000
CMD ["node", "server/index.js"]
