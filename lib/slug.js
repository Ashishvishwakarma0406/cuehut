// lib/slug.js
import { nanoid } from "nanoid";

export function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function generateShortId() {
  return nanoid(6);
}
