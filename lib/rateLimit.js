// lib/rateLimit.js
/**
 * Rate limiting middleware using in-memory LRU cache
 * For production, consider using Redis-based rate limiting
 */

// Simple in-memory rate limiter
const rateLimitStore = new Map();

/**
 * Rate limit middleware
 * @param {string} identifier - Unique identifier (e.g., IP address, user ID)
 * @param {number} maxRequests - Maximum requests allowed
 * @param {number} windowMs - Time window in milliseconds (default: 60000 = 1 minute)
 * @returns {{allowed: boolean, remaining: number, resetAt: number}}
 */
export function rateLimitMiddleware(identifier, maxRequests = 5, windowMs = 60000) {
  const now = Date.now();
  const key = identifier;
  
  // Get or create entry
  let entry = rateLimitStore.get(key);
  
  if (!entry || now > entry.resetAt) {
    // Reset or create new entry
    entry = {
      count: 1,
      resetAt: now + windowMs,
    };
    rateLimitStore.set(key, entry);
    
    // Cleanup old entries periodically (every 5 minutes)
    if (Math.random() < 0.01) { // ~1% chance on each request
      cleanupExpiredEntries(now);
    }
    
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetAt: entry.resetAt,
    };
  }
  
  // Increment count
  entry.count += 1;
  
  if (entry.count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }
  
  return {
    allowed: true,
    remaining: maxRequests - entry.count,
    resetAt: entry.resetAt,
  };
}

/**
 * Get client identifier from request
 * @param {Request} req
 * @returns {string}
 */
export function getClientIdentifier(req) {
  // Try to get IP from headers (set by proxy/load balancer)
  const forwardedFor = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ip = forwardedFor?.split(',')[0]?.trim() || realIp || 'unknown';
  
  return ip;
}

/**
 * Cleanup expired entries
 * @param {number} now - Current timestamp
 */
function cleanupExpiredEntries(now) {
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetAt) {
      rateLimitStore.delete(key);
    }
  }
}

/**
 * Clear rate limit for an identifier (useful for testing)
 * @param {string} identifier
 */
export function clearRateLimit(identifier) {
  rateLimitStore.delete(identifier);
}

