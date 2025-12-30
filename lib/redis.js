// lib/redis.js
/**
 * Upstash Redis Client
 * 
 * IMPORTANT: Validation is deferred to RUNTIME, not build time.
 * This allows Docker builds to succeed without env vars being present.
 */
import { Redis } from '@upstash/redis';

// Check if we're in build phase (skip validation)
const isBuildTime = process.env.NEXT_PHASE === 'phase-production-build';

// Validate env vars at runtime only
if (!isBuildTime) {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN. Set these in your Cloud Run service configuration.');
        } else {
            console.warn('⚠️ Redis env variables missing! Caching and rate limiting will fail.');
        }
    }
}

// Use placeholder values during build, actual values at runtime
const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || 'https://placeholder.upstash.io',
    token: process.env.UPSTASH_REDIS_REST_TOKEN || 'placeholder_token',
});

export default redis;
