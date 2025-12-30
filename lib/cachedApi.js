// lib/cachedApi.js
"use client";

import { cacheManager, CACHE_KEYS, CACHE_TTL } from './cache';

/**
 * Fetch user auth status with caching
 */
export async function fetchAuthStatus(forceRefresh = false) {
  const cacheKey = CACHE_KEYS.AUTH_STATUS;

  // Check cache first
  if (!forceRefresh) {
    const cached = cacheManager.getMemory(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  try {
    const res = await fetch("/api/user/me", {
      credentials: "include",
      cache: "no-store"
    });

    const isAuthenticated = res.status !== 401;

    // Cache the result
    cacheManager.setMemory(cacheKey, isAuthenticated, CACHE_TTL.AUTH_STATUS);

    return isAuthenticated;
  } catch (err) {
    console.error("Auth check failed:", err);
    // Don't cache errors
    return null;
  }
}

/**
 * Fetch categories with caching
 */
export async function fetchCategories(forceRefresh = false) {
  const cacheKey = CACHE_KEYS.CATEGORIES;

  // Check cache first
  if (!forceRefresh) {
    const cached = cacheManager.getMemory(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  try {
    const res = await fetch("/api/categories", { cache: "no-store" });
    const data = await res.json();
    const categories = data?.categories || [];

    // Cache the result (longer TTL for categories)
    cacheManager.setMemory(cacheKey, categories, CACHE_TTL.CATEGORIES);

    return categories;
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return [];
  }
}

/**
 * Fetch prompts with caching
 */
export async function fetchPrompts({
  query = '',
  category = '',
  sort = 'recent',
  limit = 20,
  cursor = 0,
  sample = false,
  forceRefresh = false
}) {
  // Generate cache key based on parameters
  const params = { query, category, sort, limit, cursor, sample };
  const cacheKey = cacheManager.generateKey(CACHE_KEYS.PROMPTS, params);

  // Check cache first (only for non-paginated or first page)
  if (!forceRefresh && cursor === 0) {
    const cached = cacheManager.getSession(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  try {
    let url;
    if (sample) {
      url = `/api/prompts/publicprompt?sample=1&limit=${limit}`;
    } else {
      const urlParams = new URLSearchParams();
      if (query.trim()) urlParams.set("q", query.trim());
      if (category) urlParams.set("category", category);
      urlParams.set("sort", sort);
      urlParams.set("limit", String(limit));
      urlParams.set("cursor", String(cursor));
      url = `/api/prompts/publicprompt?${urlParams.toString()}`;
    }

    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();

    const result = {
      prompts: data.prompts || [],
      hasMore: !!data.hasMore,
    };

    // Cache the result (only cache first page to avoid memory bloat)
    if (cursor === 0) {
      cacheManager.setSession(cacheKey, result, CACHE_TTL.PROMPTS);
    }

    return result;
  } catch (error) {
    console.error("Failed to fetch prompts:", error);
    return {
      prompts: [],
      hasMore: false,
    };
  }
}

/**
 * Invalidate prompt caches (call this when data changes)
 */
export function invalidatePromptCaches() {
  cacheManager.clearPrefix(CACHE_KEYS.PROMPTS, 'session');
}

/**
 * Invalidate all caches (call on logout or significant changes)
 */
export function invalidateAllCaches() {
  cacheManager.clearAll();
}

/**
 * Fetch user's own prompts with caching and pagination
 */
export async function fetchMyPrompts({
  view = 'all', // 'all', 'public', 'private', 'liked'
  userId = null,
  forceRefresh = false,
  cursor = null,
  limit = 20
}) {
  // Generate cache key based on view, userId, and cursor
  const cacheKey = cacheManager.generateKey(CACHE_KEYS.MY_PROMPTS, { view, userId, cursor, limit });

  // Check cache first (only for initial load without cursor)
  if (!forceRefresh && cursor === null) {
    const cached = cacheManager.getSession(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  try {
    // Build URL with pagination params
    let apiUrl = "/api/prompts/mine";
    if (view === "private") apiUrl = "/api/prompts/privateprompt";
    if (view === "liked") apiUrl = "/api/prompts/liked";

    // Add pagination params
    const params = new URLSearchParams();
    params.set("limit", String(limit));
    if (cursor !== null) params.set("cursor", String(cursor));

    const fullUrl = `${apiUrl}?${params.toString()}`;

    const res = await fetch(fullUrl, {
      credentials: "include",
      cache: "no-store",
    });

    // Handle authentication failure
    if (res.status === 401) {
      return { prompts: [], needsAuth: true, hasMore: false, nextCursor: null };
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch prompts: ${res.status}`);
    }

    const data = await res.json();
    let prompts = data.prompts || [];

    // Client-side filtering for specific views
    if (view === "public" && userId) {
      prompts = prompts.filter((p) => p.ownerId === userId && p.visibility === "public");
    }

    if (view === "liked" && userId) {
      prompts = prompts.filter((p) => p.ownerId !== userId);
    }

    // Use backend's hasMore and nextCursor directly
    const result = {
      prompts,
      needsAuth: false,
      hasMore: !!data.hasMore,
      nextCursor: data.nextCursor ?? null
    };

    // Cache the result (only cache initial load)
    if (cursor === null) {
      cacheManager.setSession(cacheKey, result, CACHE_TTL.MY_PROMPTS);
    }

    return result;
  } catch (error) {
    console.error("Failed to fetch my prompts:", error);
    throw error;
  }
}

/**
 * Delete a prompt and invalidate related caches
 */
export async function deletePrompt(promptId, hardDelete = true) {
  try {
    const res = await fetch(`/api/prompts/${promptId}?hard=${hardDelete ? 1 : 0}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Delete failed with status ${res.status}`);
    }

    // Invalidate all my prompts caches since the data changed
    cacheManager.clearPrefix(CACHE_KEYS.MY_PROMPTS, 'session');
    // Also invalidate public prompts cache
    invalidatePromptCaches();

    return { success: true };
  } catch (error) {
    console.error("Failed to delete prompt:", error);
    throw error;
  }
}

/**
 * Invalidate my prompts caches
 */
export function invalidateMyPromptsCaches() {
  cacheManager.clearPrefix(CACHE_KEYS.MY_PROMPTS, 'session');
}