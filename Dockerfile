# syntax=docker/dockerfile:1

FROM node:22-alpine AS app

WORKDIR /app

COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm ci --omit=dev

WORKDIR /app
COPY server ./server
COPY data ./data
COPY icons ./icons
COPY js ./js
COPY views ./views
COPY style.css ./style.css

WORKDIR /app/server
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "index.js"]
