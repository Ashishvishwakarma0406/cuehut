/**
 * Media URL Helper for GCS-stored prompt images
 * 
 * Images are pre-optimized at upload time and stored as WebP.
 * This helper generates URLs for the /api/media proxy (private bucket).
 */

/**
 * Check if a path is a GCS object path
 * @param {string} path
 * @returns {boolean}
 */
function isGCSPath(path) {
    return path && typeof path === 'string' && path.startsWith('prompt-images/');
}

/**
 * Check if a URL is already a full URL
 * @param {string} url
 * @returns {boolean}
 */
function isFullUrl(url) {
    return url && typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'));
}

/**
 * Get URL for an image
 * 
 * Routes GCS paths through /api/media proxy for private bucket access
 * 
 * @param {string} path - GCS object path or full URL
 * @returns {string} - Proxy URL or original URL
 */
export function getMediaUrl(path) {
    if (!path) return '';

    // Already a full URL (legacy Cloudinary or other) - return as-is
    if (isFullUrl(path)) {
        return path;
    }

    // GCS path - route through proxy API
    if (isGCSPath(path)) {
        return `/api/media/${path}`;
    }

    // Unknown format - return as-is
    return path;
}

/**
 * Alias for backward compatibility
 * @deprecated Use getMediaUrl instead
 */
export function getOptimizedMediaUrl(path) {
    return getMediaUrl(path);
}

/**
 * Alias for backward compatibility
 * @deprecated Use getMediaUrl instead
 */
export function getOptimizedImageUrl(path) {
    return getMediaUrl(path);
}

/**
 * Get thumbnail URL (same as getMediaUrl since images are pre-optimized)
 */
export function getThumbnailUrl(path) {
    return getMediaUrl(path);
}

/**
 * Get card URL (same as getMediaUrl since images are pre-optimized)
 */
export function getCardUrl(path) {
    return getMediaUrl(path);
}

/**
 * Batch convert multiple media paths to URLs
 * @param {string[]} paths
 * @returns {string[]}
 */
export function getMediaUrls(paths) {
    if (!paths || !Array.isArray(paths)) return [];
    return paths.map(path => getMediaUrl(path));
}
