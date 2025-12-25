// lib/redis.js
import { Redis } from '@upstash/redis';

// Ensure environment variables are present
if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    // In production, we want to fail hard if Redis is missing.
    // In development, we might just warn, but since we rely on it for Rate Limiting, 
    // we'll treat it as critical.
    if (process.env.NODE_ENV === 'production') {
        throw new Error('Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN');
    } else {
        console.warn('⚠️ Redis env variables missing! caching and rate limiting will fail.');
    }
}

const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || 'https://example.com',
    token: process.env.UPSTASH_REDIS_REST_TOKEN || 'example_token',
});

export default redis;
