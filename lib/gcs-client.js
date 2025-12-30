/**
 * Google Cloud Storage Client for Prompt Media
 * 
 * Server-side only - handles upload and deletion of prompt images.
 * Images are optimized at upload time and stored as WebP.
 * Bucket is PUBLIC for direct image serving (no runtime optimizer).
 */

import { Storage } from '@google-cloud/storage';

// Fail fast if required env vars are missing
const REQUIRED_VARS = ['GCS_BUCKET_NAME', 'GOOGLE_CLOUD_PROJECT'];
for (const v of REQUIRED_VARS) {
    if (!process.env[v]) {
        throw new Error(`Missing required environment variable: ${v}`);
    }
}

/**
 * Initialize GCS client
 * - Local: Uses GOOGLE_APPLICATION_CREDENTIALS file path
 * - Production: Uses GCS_CREDENTIALS JSON string
 */
function getStorageClient() {
    if (process.env.GCS_CREDENTIALS) {
        // Production: Parse JSON credentials
        const credentials = JSON.parse(process.env.GCS_CREDENTIALS);
        return new Storage({
            projectId: process.env.GOOGLE_CLOUD_PROJECT,
            credentials,
        });
    }

    // Local: Uses GOOGLE_APPLICATION_CREDENTIALS env var automatically
    return new Storage({
        projectId: process.env.GOOGLE_CLOUD_PROJECT,
    });
}

const storage = getStorageClient();
const bucket = storage.bucket(process.env.GCS_BUCKET_NAME);
const BUCKET_NAME = process.env.GCS_BUCKET_NAME;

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
    return `https://storage.googleapis.com/${BUCKET_NAME}/${objectPath}`;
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

    const file = bucket.file(objectPath);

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
        const file = bucket.file(objectPath);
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
