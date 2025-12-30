// lib/rateLimit.js
import redis from './redis';
import logger from './logger';

/**
 * Redis-based Rate Limiter (Sliding Window / Fixed Window approximation)
 * @param {string} identifier - Unique key (IP, User ID, etc.)
 * @param {number} limit - Max requests
 * @param {number} windowInSeconds - Time window
 * @returns {Promise<{ success: boolean, limit: number, remaining: number, reset: number }>}
 */
export async function rateLimit(identifier, limit = 10, windowInSeconds = 60) {
  const key = `rate_limit:${identifier}`;

  try {
    const [matches] = await redis
      .multi()
      .incr(key)
      .expire(key, windowInSeconds)
      .exec();

    const count = matches;

    return {
      success: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      reset: Math.floor(Date.now() / 1000) + windowInSeconds,
    };
  } catch (error) {
    logger.error({ err: error }, 'Rate limit error');

    // SECURITY: Fail-closed in production, fail-open in development
    // In production, deny requests if Redis is unavailable to prevent abuse
    const isProduction = process.env.NODE_ENV === 'production';
    if (isProduction) {
      return { success: false, limit, remaining: 0, reset: 0 };
    }

    // Development: allow requests to continue for easier debugging
    return { success: true, limit, remaining: 1, reset: 0 };
  }
}

/**
 * Get client IP/Identifier
 * @param {Request} req 
 */
export function getClientIdentifier(req) {
  // Use Vercel's helper or fallback to headers
  const forwardedFor = req.headers.get('x-forwarded-for');
  return forwardedFor ? forwardedFor.split(',')[0] : 'unknown';
}
