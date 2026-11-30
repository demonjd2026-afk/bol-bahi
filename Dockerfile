# Bol Bahi runs as a static app behind a small Node server. No packages are installed.
FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs assist.mjs index.html ./
COPY scripts ./scripts
COPY src ./src
RUN node scripts/build.mjs
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0
EXPOSE 8080
USER node
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server.mjs", "dist"]
