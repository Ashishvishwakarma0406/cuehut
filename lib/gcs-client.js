/**
 * Google Cloud Storage Client for Prompt Media
 * 
 * Server-side only - handles upload and deletion of prompt images.
 * Bucket remains PRIVATE - images served via /api/image/optimize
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

/**
 * Generate unique folder path for prompt images
 * @returns {string} Unique ID for folder
 */
function generateUniqueId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${timestamp}-${random}`;
}

/**
 * Get file extension from content type
 * @param {string} contentType 
 * @returns {string}
 */
function getExtensionFromContentType(contentType) {
    const map = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/gif': 'gif',
        'image/webp': 'webp',
        'image/avif': 'avif',
    };
    return map[contentType] || 'jpg';
}

/**
 * Upload image buffer to GCS
 * 
 * @param {Buffer} buffer - Image buffer
 * @param {string} filename - Original filename (for extension fallback)
 * @param {string} contentType - MIME type
 * @returns {Promise<string>} GCS object path (NOT URL)
 */
export async function uploadToGCS(buffer, filename, contentType) {
    const uniqueId = generateUniqueId();
    const ext = getExtensionFromContentType(contentType) ||
        filename.split('.').pop()?.toLowerCase() || 'jpg';

    const objectPath = `prompt-images/${uniqueId}/original.${ext}`;

    const file = bucket.file(objectPath);

    await file.save(buffer, {
        contentType,
        resumable: false,
        metadata: {
            cacheControl: 'private, max-age=31536000',
        },
    });

    console.log(`[GCS Upload] ✓ Uploaded: ${objectPath}`);

    return objectPath;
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
        console.warn('[GCS Delete] Invalid object path:', objectPath);
        return false;
    }

    // Skip if it's a Cloudinary URL (legacy data)
    if (objectPath.includes('cloudinary.com')) {
        console.warn('[GCS Delete] Skipping Cloudinary URL (legacy):', objectPath);
        return false;
    }

    try {
        const file = bucket.file(objectPath);
        await file.delete();
        console.log(`[GCS Delete] ✓ Deleted: ${objectPath}`);
        return true;
    } catch (err) {
        if (err.code === 404) {
            console.warn(`[GCS Delete] Object not found (already deleted?): ${objectPath}`);
            return false;
        }
        console.error(`[GCS Delete] Error deleting ${objectPath}:`, err.message);
        return false;
    }
}

/**
 * Get readable stream for a GCS object
 * Used by the image optimizer API
 * 
 * @param {string} objectPath - GCS object path
 * @returns {Promise<{stream: ReadableStream, contentType: string}>}
 */
export async function getGCSStream(objectPath) {
    if (!objectPath || typeof objectPath !== 'string') {
        throw new Error('Invalid object path');
    }

    const file = bucket.file(objectPath);

    // Check if file exists
    const [exists] = await file.exists();
    if (!exists) {
        throw new Error('Object not found');
    }

    // Get metadata for content type
    const [metadata] = await file.getMetadata();

    return {
        stream: file.createReadStream(),
        contentType: metadata.contentType || 'image/jpeg',
    };
}

/**
 * Download GCS object as buffer
 * Used by the image optimizer API
 * 
 * @param {string} objectPath - GCS object path
 * @returns {Promise<{buffer: Buffer, contentType: string}>}
 */
export async function downloadFromGCS(objectPath) {
    if (!objectPath || typeof objectPath !== 'string') {
        throw new Error('Invalid object path');
    }

    const file = bucket.file(objectPath);

    // Check if file exists
    const [exists] = await file.exists();
    if (!exists) {
        throw new Error('Object not found');
    }

    // Get metadata and content
    const [metadata] = await file.getMetadata();
    const [buffer] = await file.download();

    return {
        buffer,
        contentType: metadata.contentType || 'image/jpeg',
    };
}
