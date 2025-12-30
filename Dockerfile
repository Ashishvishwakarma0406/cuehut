FROM node:18-slim

# Install system dependencies required by sharp
RUN apt-get update && apt-get install -y \
    libvips-dev \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build Next.js
RUN npm run build

# Copy static assets for standalone output
RUN cp -r .next/static .next/standalone/.next/
RUN cp -r public .next/standalone/

ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", ".next/standalone/server.js"]
