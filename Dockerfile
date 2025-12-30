FROM node:18-alpine

RUN apt-get update && apt-get install -y \
    libvips-dev \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci


COPY . .


RUN npm run build

RUN cp -r .next/static .next/standalone/.next/
RUN cp -r public .next/standalone/


ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", ".next/standalone/server.js"]