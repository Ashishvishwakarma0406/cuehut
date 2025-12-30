FROM node:18-slim

# Install system dependencies required by sharp and Prisma
RUN apt-get update && apt-get install -y \
    libvips-dev \
    python3 \
    make \
    g++ \
    openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first (for Docker layer caching)
COPY package*.json ./
RUN npm ci

# Copy Prisma schema and generate client BEFORE copying rest of source
# This ensures @prisma/client is properly initialized for the build
COPY prisma ./prisma
RUN npx prisma generate

# Copy all source files
COPY . .

# Build Next.js
RUN npm run build

# Copy static assets for standalone output
RUN cp -r .next/static .next/standalone/.next/
RUN cp -r public .next/standalone/

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["node", ".next/standalone/server.js"]
