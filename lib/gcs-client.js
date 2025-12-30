/**
 * Google Cloud Storage Client for Prompt Media
 * 
 * Server-side only - handles upload and deletion of prompt images.
 * Images are optimized at upload time and stored as WebP.
 * 
 * IMPORTANT: Validation is deferred to RUNTIME, not build time.
 * This allows Docker builds to succeed without env vars being present.
 */

import { Storage } from '@google-cloud/storage';

// Lazy-initialized clients (deferred to runtime)
let storage = null;
let bucket = null;
let BUCKET_NAME = null;

/**
 * Validate required environment variables at runtime
 */
function validateEnv() {
    const REQUIRED_VARS = ['GCS_BUCKET_NAME', 'GOOGLE_CLOUD_PROJECT'];
    for (const v of REQUIRED_VARS) {
        if (!process.env[v]) {
            throw new Error(`Missing required environment variable: ${v}. Set this in your Cloud Run service configuration.`);
        }
    }
}

/**
 * Initialize GCS client (lazy - only on first use)
 * - Local: Uses GOOGLE_APPLICATION_CREDENTIALS file path
 * - Production: Uses GCS_CREDENTIALS JSON string
 */
function getStorageClient() {
    if (storage) return storage;

    // Validate env vars on first use (runtime, not build time)
    validateEnv();

    if (process.env.GCS_CREDENTIALS) {
        // Production: Parse JSON credentials
        const credentials = JSON.parse(process.env.GCS_CREDENTIALS);
        storage = new Storage({
            projectId: process.env.GOOGLE_CLOUD_PROJECT,
            credentials,
        });
    } else {
        // Local: Uses GOOGLE_APPLICATION_CREDENTIALS env var automatically
        storage = new Storage({
            projectId: process.env.GOOGLE_CLOUD_PROJECT,
        });
    }

    BUCKET_NAME = process.env.GCS_BUCKET_NAME;
    bucket = storage.bucket(BUCKET_NAME);

    return storage;
}

/**
 * Get bucket (lazy initialization)
 */
function getBucket() {
    if (!bucket) {
        getStorageClient();
    }
    return bucket;
}

/**
 * Get bucket name (lazy initialization)
 */
function getBucketName() {
    if (!BUCKET_NAME) {
        getStorageClient();
    }
    return BUCKET_NAME;
}

/**
 * Generate unique filename for prompt images
 * Uses timestamp + random string for uniqueness
 * @returns {string} Unique filename (without extension)
 */
function generateUniqueFilename() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 10);
    return `${timestamp}_${random}`;
}

/**
 * Get public URL for a GCS object
 * @param {string} objectPath - GCS object path
 * @returns {string} Public URL
 */
export function getPublicUrl(objectPath) {
    return `https://storage.googleapis.com/${getBucketName()}/${objectPath}`;
}

/**
 * Upload pre-optimized WebP image buffer to GCS
 * Returns object path (flat naming: prompt-images/<unique>.webp)
 * 
 * @param {Buffer} buffer - Optimized WebP image buffer
 * @returns {Promise<string>} GCS object path
 */
export async function uploadOptimizedToGCS(buffer) {
    // FLAT NAMING: prompt-images/<unique>.webp (no subfolders)
    const filename = generateUniqueFilename();
    const objectPath = `prompt-images/${filename}.webp`;

    const file = getBucket().file(objectPath);

    await file.save(buffer, {
        contentType: 'image/webp',
        resumable: false,
        metadata: {
            cacheControl: 'public, max-age=31536000, immutable',
        },
        public: true, // Make file publicly readable
    });

    return objectPath;
}

/**
 * Legacy upload function (for backwards compatibility if needed)
 * @deprecated Use uploadOptimizedToGCS instead
 */
export async function uploadToGCS(buffer, filename, contentType) {
    // Redirect to optimized upload (WebP only)
    return uploadOptimizedToGCS(buffer);
}

/**
 * Delete image object from GCS
 * Ignores 404 errors (already deleted)
 * 
 * @param {string} objectPath - GCS object path
 * @returns {Promise<boolean>} true if deleted, false if not found
 */
export async function deleteFromGCS(objectPath) {
    if (!objectPath || typeof objectPath !== 'string') {
        return false;
    }

    // Skip if it's a legacy URL (Cloudinary or old format)
    if (objectPath.includes('cloudinary.com') || objectPath.startsWith('http')) {
        return false;
    }

    try {
        const file = getBucket().file(objectPath);
        await file.delete();
        return true;
    } catch (err) {
        if (err.code === 404) {
            return false;
        }
        console.error(`[GCS Delete] Error: ${err.message}`);
        return false;
    }
}
