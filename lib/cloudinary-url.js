/**
 * Enhanced Cloudinary URL Transformation Utility
 * 
 * Enforces aggressive perceptual optimization with modern format conversion
 * to achieve ≤500KB delivery size without visible quality loss.
 * 
 * Features:
 * - Automatic AVIF/WebP conversion (f_auto)
 * - Perceptual quality optimization (q_auto:good)
 * - Contextual responsive widths
 * - Thumbnail generation
 * - Video optimization
 */

/**
 * Responsive width presets for different contexts
 */
export const WIDTH_PRESETS = {
    thumbnail: 400,    // Grid cards, lists
    card: 600,         // Medium cards
    detail: 1200,      // Full detail view
    modal: 800,        // Modal/overlay view
};

/**
 * Check if a URL is a Cloudinary URL
 * @param {string} url
 * @returns {boolean}
 */
function isCloudinaryUrl(url) {
    return url && typeof url === 'string' && url.includes('cloudinary.com');
}

/**
 * Insert transformations into a Cloudinary URL
 * Transformations are inserted before the '/upload/' segment
 * 
 * @param {string} url - Original Cloudinary URL
 * @param {string} transformations - Transformation string (e.g., "q_auto:good,f_auto,w_1200")
 * @returns {string} - Transformed URL
 */
function insertTransformations(url, transformations) {
    if (!isCloudinaryUrl(url)) {
        console.warn('[Cloudinary] Non-Cloudinary URL passed to transformation:', url);
        return url;
    }

    // Check if transformations already exist to avoid duplication
    if (url.includes('/upload/') && url.split('/upload/')[1].includes(',')) {
        // URL already has transformations, replace them
        return url.replace(/\/upload\/[^/]+\//, `/upload/${transformations}/`);
    }

    // Insert transformations before /upload/
    return url.replace('/upload/', `/upload/${transformations}/`);
}

/**
 * Get optimized image URL with aggressive Cloudinary transformations
 * 
 * Enforces:
 * - f_auto (AVIF/WebP automatic selection)
 * - q_auto:good (perceptual quality optimization)
 * - c_limit (never upscale)
 * - Responsive width
 * 
 * @param {string} url - Original Cloudinary URL
 * @param {Object} options - Transformation options
 * @param {number} options.width - Target width (default: 1200)
 * @param {string} options.quality - Quality setting (default: 'auto:good')
 * @param {string} options.format - Format setting (default: 'auto')
 * @param {string} options.crop - Crop mode (default: 'limit')
 * @returns {string} - Optimized URL
 */
export function getOptimizedImageUrl(url, options = {}) {
    if (!url) return '';
    if (!isCloudinaryUrl(url)) return url;

    const {
        width = WIDTH_PRESETS.detail,
        quality = 'auto:good',        // Perceptual optimization
        format = 'auto',              // AVIF/WebP automatic
        crop = 'limit',               // Never upscale
    } = options;

    // Build transformation string
    // Order matters: quality, format, width, crop
    const transformations = `q_${quality},f_${format},w_${width},c_${crop}`;

    return insertTransformations(url, transformations);
}

/**
 * Get optimized video URL with Cloudinary transformations
 * 
 * @param {string} url - Original Cloudinary URL
 * @param {Object} options - Transformation options
 * @param {string} options.quality - Quality setting (default: 'auto:good')
 * @param {string} options.format - Format setting (default: 'auto')
 * @returns {string} - Optimized URL
 */
export function getOptimizedVideoUrl(url, options = {}) {
    if (!url) return '';
    if (!isCloudinaryUrl(url)) return url;

    const {
        quality = 'auto:good',  // Good quality for videos
        format = 'auto',        // Auto format selection
    } = options;

    // Build transformation string
    const transformations = `q_${quality},f_${format}`;

    return insertTransformations(url, transformations);
}

/**
 * Get thumbnail URL for images (grid/list views)
 * Uses aggressive compression for small previews
 * 
 * @param {string} url - Original Cloudinary URL
 * @param {number} width - Thumbnail width (default: 400)
 * @returns {string} - Thumbnail URL
 */
export function getThumbnailUrl(url, width = WIDTH_PRESETS.thumbnail) {
    return getOptimizedImageUrl(url, {
        width,
        quality: 'auto:eco',  // More aggressive for thumbnails
        crop: 'limit',
    });
}

/**
 * Get card-sized image URL (medium-sized cards)
 * Balanced between quality and size
 * 
 * @param {string} url - Original Cloudinary URL
 * @returns {string} - Card URL
 */
export function getCardUrl(url) {
    return getOptimizedImageUrl(url, {
        width: WIDTH_PRESETS.card,
        quality: 'auto:good',
        crop: 'limit',
    });
}

/**
 * Get modal-sized image URL (overlays, modals)
 * Medium size for overlay contexts
 * 
 * @param {string} url - Original Cloudinary URL
 * @returns {string} - Modal URL
 */
export function getModalUrl(url) {
    return getOptimizedImageUrl(url, {
        width: WIDTH_PRESETS.modal,
        quality: 'auto:good',
        crop: 'limit',
    });
}

/**
 * Get optimized media URL (auto-detect image vs video)
 * 
 * @param {string} url - Original Cloudinary URL
 * @param {Object} options - Transformation options
 * @returns {string} - Optimized URL
 */
export function getOptimizedMediaUrl(url, options = {}) {
    if (!url) return '';
    if (!isCloudinaryUrl(url)) return url;

    // Detect if it's a video based on URL pattern
    // Cloudinary video URLs typically include '/video/' in the path
    const isVideo = url.includes('/video/upload/') || url.match(/\.(mp4|webm|mov|avi|m4v|ogv)$/i);

    if (isVideo) {
        return getOptimizedVideoUrl(url, options);
    }

    return getOptimizedImageUrl(url, options);
}

/**
 * Get responsive image URLs for srcSet
 * Generates multiple sizes for responsive images
 * 
 * @param {string} url - Original Cloudinary URL
 * @param {number[]} widths - Array of widths (default: [400, 600, 800, 1200])
 * @returns {string} - srcSet string
 */
export function getResponsiveSrcSet(url, widths = [400, 600, 800, 1200]) {
    if (!url || !isCloudinaryUrl(url)) return '';

    return widths
        .map(width => {
            const optimizedUrl = getOptimizedImageUrl(url, { width, quality: 'auto:good' });
            return `${optimizedUrl} ${width}w`;
        })
        .join(', ');
}

/**
 * Batch optimize multiple media URLs
 * 
 * @param {string[]} urls - Array of Cloudinary URLs
 * @param {Object} options - Transformation options
 * @returns {string[]} - Array of optimized URLs
 */
export function optimizeMediaUrls(urls, options = {}) {
    if (!urls || !Array.isArray(urls)) return [];

    return urls.map(url => getOptimizedMediaUrl(url, options));
}

/**
 * Get size estimate for optimized image
 * Rough estimate based on width and quality
 * 
 * @param {number} width - Image width
 * @param {string} quality - Quality setting
 * @returns {string} - Estimated size range
 */
export function getEstimatedSize(width, quality = 'auto:good') {
    // Rough estimates based on typical AVIF/WebP compression
    const estimates = {
        400: '50-100 KB',
        600: '100-200 KB',
        800: '150-300 KB',
        1200: '250-500 KB',
    };

    return estimates[width] || 'Variable';
}
