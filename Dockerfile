FROM node:lts-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY src/backend/package*.json ./
RUN npm ci --omit=dev

COPY src/backend ./
RUN cp config/serviceAccountKey-example.json config/serviceAccountKey.json

USER node

EXPOSE 65025

CMD ["npm", "start"]
