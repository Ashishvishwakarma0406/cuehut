// lib/slug.js
import { nanoid } from "nanoid";

/**
 * Slugify a text string for URL-safe usage
 * @param {string} text
 * @returns {string}
 */
export function slugify(text) {
  if (!text || typeof text !== "string") return "";

  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

/**
 * Generate a unique short ID for prompts
 * @returns {string}
 */
export function generateShortId() {
  return nanoid(6);
}

/**
 * Generate a safe, SEO-friendly prompt slug
 * Handles edge cases: empty title, whitespace-only title, special chars only
 * 
 * @param {string} title - Prompt title
 * @param {string} shortId - Unique short ID
 * @returns {string} - URL-safe slug
 */
export function generatePromptSlug(title, shortId) {
  const cleanTitle = slugify(title || "");

  // If title is empty/invalid, use fallback prefix
  if (!cleanTitle) {
    return `prompt-${shortId}`;
  }

  return `${cleanTitle}-${shortId}`;
}

/**
 * Extract shortId from a prompt slug
 * Handles malformed slugs with double dashes or empty segments
 * 
 * @param {string} slug
 * @returns {string|null}
 */
export function extractShortId(slug) {
  if (!slug || typeof slug !== "string") return null;

  // Filter out empty segments (handles double dashes)
  const parts = slug.split("-").filter(Boolean);

  return parts.length ? parts[parts.length - 1] : null;
}
