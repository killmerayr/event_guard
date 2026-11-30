FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /usr/src/app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY --chown=node:node . .
RUN mkdir -p logs && chown node:node logs

USER node
EXPOSE 3000
CMD ["node", "server.js"]