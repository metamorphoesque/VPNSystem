FROM node:18-alpine

WORKDIR /app

COPY backend/api/package*.json ./
RUN npm ci --only=production

COPY backend/api .

EXPOSE 3000
CMD ["node", "server.js"]