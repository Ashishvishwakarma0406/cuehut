/**
 * Media URL Helper for GCS-stored prompt images
 * 
 * Generates URLs for the /api/image/optimize endpoint.
 * Drop-in replacement for cloudinary-url.js functions.
 */

/**
 * Width presets for different contexts
 */
export const WIDTH_PRESETS = {
    thumbnail: 400,
    card: 600,
    detail: 1200,
    modal: 800,
};

/**
 * Check if a path is a GCS object path
 * @param {string} path
 * @returns {boolean}
 */
function isGCSPath(path) {
    return path && typeof path === 'string' && path.startsWith('prompt-images/');
}

/**
 * Check if a URL is a legacy Cloudinary URL
 * @param {string} url
 * @returns {boolean}
 */
function isCloudinaryUrl(url) {
    return url && typeof url === 'string' && url.includes('cloudinary.com');
}

/**
 * Get optimized media URL for GCS images
 * 
 * @param {string} path - GCS object path or legacy Cloudinary URL
 * @param {Object} options - Transformation options
 * @param {number} options.width - Target width (default: 1200)
 * @param {number} options.quality - Quality 1-100 (default: 80)
 * @returns {string} - Optimizer API URL or original URL
 */
export function getOptimizedMediaUrl(path, options = {}) {
    if (!path) return '';

    // If it's a GCS path, generate optimizer URL
    if (isGCSPath(path)) {
        const width = options.width || WIDTH_PRESETS.detail;
        const quality = options.quality || 80;

        const params = new URLSearchParams({
            src: path,
            w: width.toString(),
            q: quality.toString(),
        });

        return `/api/image/optimize?${params.toString()}`;
    }

    // Legacy Cloudinary URLs - return as-is for backward compatibility
    // These will continue to work until all data is migrated
    if (isCloudinaryUrl(path)) {
        return path;
    }

    // Unknown format - return as-is
    return path;
}

/**
 * Get optimized image URL (alias for getOptimizedMediaUrl)
 */
export function getOptimizedImageUrl(path, options = {}) {
    return getOptimizedMediaUrl(path, options);
}

/**
 * Get thumbnail URL
 * @param {string} path
 * @param {number} width
 * @returns {string}
 */
export function getThumbnailUrl(path, width = WIDTH_PRESETS.thumbnail) {
    return getOptimizedMediaUrl(path, { width, quality: 70 });
}

/**
 * Get card-sized image URL
 * @param {string} path
 * @returns {string}
 */
export function getCardUrl(path) {
    return getOptimizedMediaUrl(path, {
        width: WIDTH_PRESETS.card,
        quality: 75
    });
}

/**
 * Get modal-sized image URL
 * @param {string} path
 * @returns {string}
 */
export function getModalUrl(path) {
    return getOptimizedMediaUrl(path, {
        width: WIDTH_PRESETS.modal,
        quality: 80
    });
}

/**
 * Get responsive srcSet for images
 * @param {string} path
 * @param {number[]} widths
 * @returns {string}
 */
export function getResponsiveSrcSet(path, widths = [400, 600, 800, 1200]) {
    if (!path || (!isGCSPath(path) && !isCloudinaryUrl(path))) return '';

    return widths
        .map(width => {
            const url = getOptimizedMediaUrl(path, { width });
            return `${url} ${width}w`;
        })
        .join(', ');
}

/**
 * Batch optimize multiple media URLs
 * @param {string[]} paths
 * @param {Object} options
 * @returns {string[]}
 */
export function optimizeMediaUrls(paths, options = {}) {
    if (!paths || !Array.isArray(paths)) return [];
    return paths.map(path => getOptimizedMediaUrl(path, options));
}
