// lib/cache.js

/**
 * Client-side cache utility with TTL (Time To Live) support
 */
class CacheManager {
    constructor() {
      this.memoryCache = new Map();
    }
  
    /**
     * Generate a cache key from parameters
     */
    generateKey(prefix, params = {}) {
      const sortedParams = Object.keys(params)
        .sort()
        .map(key => `${key}:${params[key]}`)
        .join('|');
      return `${prefix}${sortedParams ? `_${sortedParams}` : ''}`;
    }
  
    /**
     * Set item in sessionStorage with TTL
     */
    setSession(key, data, ttlMinutes = 5) {
      try {
        const item = {
          data,
          timestamp: Date.now(),
          ttl: ttlMinutes * 60 * 1000, // Convert to milliseconds
        };
        sessionStorage.setItem(key, JSON.stringify(item));
        return true;
      } catch (error) {
        console.warn('SessionStorage error:', error);
        return false;
      }
    }
  
    /**
     * Get item from sessionStorage, check if expired
     */
    getSession(key) {
      try {
        const itemStr = sessionStorage.getItem(key);
        if (!itemStr) return null;
  
        const item = JSON.parse(itemStr);
        const now = Date.now();
  
        // Check if expired
        if (now - item.timestamp > item.ttl) {
          sessionStorage.removeItem(key);
          return null;
        }
  
        return item.data;
      } catch (error) {
        console.warn('SessionStorage error:', error);
        return null;
      }
    }
  
    /**
     * Set item in memory cache
     */
    setMemory(key, data, ttlMinutes = 10) {
      const item = {
        data,
        timestamp: Date.now(),
        ttl: ttlMinutes * 60 * 1000,
      };
      this.memoryCache.set(key, item);
    }
  
    /**
     * Get item from memory cache
     */
    getMemory(key) {
      const item = this.memoryCache.get(key);
      if (!item) return null;
  
      const now = Date.now();
      if (now - item.timestamp > item.ttl) {
        this.memoryCache.delete(key);
        return null;
      }
  
      return item.data;
    }
  
    /**
     * Clear specific cache key
     */
    clear(key, type = 'both') {
      if (type === 'session' || type === 'both') {
        try {
          sessionStorage.removeItem(key);
        } catch (error) {
          console.warn('SessionStorage clear error:', error);
        }
      }
      if (type === 'memory' || type === 'both') {
        this.memoryCache.delete(key);
      }
    }
  
    /**
     * Clear all caches matching a prefix
     */
    clearPrefix(prefix, type = 'both') {
      // Clear memory cache
      if (type === 'memory' || type === 'both') {
        for (const key of this.memoryCache.keys()) {
          if (key.startsWith(prefix)) {
            this.memoryCache.delete(key);
          }
        }
      }
  
      // Clear session storage
      if (type === 'session' || type === 'both') {
        try {
          const keys = Object.keys(sessionStorage);
          keys.forEach(key => {
            if (key.startsWith(prefix)) {
              sessionStorage.removeItem(key);
            }
          });
        } catch (error) {
          console.warn('SessionStorage clear error:', error);
        }
      }
    }
  
    /**
     * Clear all caches
     */
    clearAll() {
      this.memoryCache.clear();
      try {
        sessionStorage.clear();
      } catch (error) {
        console.warn('SessionStorage clear error:', error);
      }
    }
  }
  
  // Export singleton instance
  export const cacheManager = new CacheManager();
  
  // Cache key prefixes
  export const CACHE_KEYS = {
    PROMPTS: 'prompts',
    CATEGORIES: 'categories',
    AUTH_STATUS: 'auth_status',
    PROMPT_DETAIL: 'prompt_detail',
  };
  
  // TTL configurations (in minutes)
  export const CACHE_TTL = {
    PROMPTS: 5,           // 5 minutes for prompt lists
    CATEGORIES: 30,       // 30 minutes for categories
    AUTH_STATUS: 2,       // 2 minutes for auth status
    PROMPT_DETAIL: 10,    // 10 minutes for individual prompt details
  };