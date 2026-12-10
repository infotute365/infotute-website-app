FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
RUN mkdir -p /data/uploads && chown -R node:node /app /data
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
