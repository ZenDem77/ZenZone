FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev
COPY package.json ./
COPY data data
COPY entities entities
COPY ai ai
COPY world world
COPY systems systems
COPY net net
COPY server/src server/src
EXPOSE 2567
CMD ["node", "server/src/main.js"]
