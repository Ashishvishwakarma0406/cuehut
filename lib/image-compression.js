/**
 * Enhanced Client-Side Image Compression Utility
 * 
 * Aggressively compresses images to ≤800KB before upload using iterative
 * perceptual optimization while maintaining visual quality.
 * 
 * Features:
 * - Iterative multi-pass compression
 * - Target: ~800KB before upload → ≤500KB after server optimization
 * - Max dimensions: 1440px (perceptually optimal for web)
 * - Metadata stripping (EXIF removal)
 * - Perceptual quality floor (no visible artifacts)
 * - Web Workers for non-blocking compression
 */

import imageCompression from 'browser-image-compression';

/**
 * Target size before upload to GCS
 * Server optimizer will further optimize to ≤500KB with AVIF/WebP
 */
const TARGET_SIZE_KB = 800;
const TARGET_SIZE_BYTES = TARGET_SIZE_KB * 1024;

/**
 * Minimum file size threshold to skip compression (200KB)
 */
const MIN_COMPRESSION_SIZE = 200 * 1024;

/**
 * Maximum dimensions for optimal web delivery
 * 1440px provides excellent quality at reasonable size
 */
const MAX_DIMENSION = 1440;

/**
 * Quality settings for iterative compression passes
 */
const QUALITY_PRESETS = {
    initial: 0.85,    // Start with high quality
    iterative: 0.80,  // Reduce in subsequent passes
    minimum: 0.70,    // Never go below (perceptual floor)
};

/**
 * Format file size for display
 * @param {number} bytes
 * @returns {string}
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Determine if a file should be compressed
 * @param {File} file
 * @returns {boolean}
 */
function shouldCompress(file) {
    // Only compress images
    if (!file.type.startsWith('image/')) {
        return false;
    }

    // Skip SVGs (vector format, already optimal)
    if (file.type === 'image/svg+xml') {
        return false;
    }

    // Skip if already small
    if (file.size < MIN_COMPRESSION_SIZE) {
        return false;
    }

    return true;
}

/**
 * Perform iterative compression until target size is reached
 * Uses multiple passes with decreasing quality if needed
 * 
 * @param {File} file - Original file
 * @param {number} targetSize - Target size in bytes
 * @returns {Promise<File>} - Compressed file
 */
async function iterativeCompress(file, targetSize) {
    let currentFile = file;
    let currentQuality = QUALITY_PRESETS.initial;
    let attempt = 0;
    const maxAttempts = 4;

    while (currentFile.size > targetSize && attempt < maxAttempts) {
        attempt++;

        // Calculate quality for this pass
        const quality = Math.max(
            QUALITY_PRESETS.minimum,
            currentQuality - (attempt - 1) * 0.05
        );

        const options = {
            maxSizeMB: targetSize / (1024 * 1024),
            maxWidthOrHeight: MAX_DIMENSION,
            useWebWorker: true,
            initialQuality: quality,
            alwaysKeepResolution: false,
            exifOrientation: 1,           // Maintain orientation
            fileType: currentFile.type,   // Preserve original format
            preserveExif: false,          // Strip metadata for size reduction
        };

        try {
            const compressed = await imageCompression(currentFile, options);

            if (process.env.NODE_ENV === 'development') {
                console.log(
                    `[Compression] Pass ${attempt}: ${formatFileSize(currentFile.size)} → ${formatFileSize(compressed.size)} (quality: ${(quality * 100).toFixed(0)}%)`
                );
            }

            currentFile = compressed;

            // If we achieved target size or close enough, stop
            if (compressed.size <= targetSize || compressed.size <= targetSize * 1.1) {
                break;
            }
        } catch (error) {
            console.error(`[Compression] Pass ${attempt} failed:`, error);
            break; // Stop on error, use current result
        }
    }

    return currentFile;
}

/**
 * Compress a single image file with aggressive optimization
 * @param {File} file - Original file
 * @returns {Promise<File>} - Compressed file or original if compression fails/skipped
 */
export async function compressImage(file) {
    // Skip non-images or already optimized files
    if (!shouldCompress(file)) {
        if (process.env.NODE_ENV === 'development') {
            console.log(`[Compression] Skipping ${file.name} (${file.type}, ${formatFileSize(file.size)})`);
        }
        return file;
    }

    try {
        const originalSize = file.size;

        if (process.env.NODE_ENV === 'development') {
            console.log(`[Compression] Starting aggressive compression for ${file.name} (${formatFileSize(originalSize)})...`);
        }

        // Determine target size
        const targetSize = Math.min(TARGET_SIZE_BYTES, originalSize * 0.35); // Target 65% reduction minimum

        // Perform iterative compression
        const compressedFile = await iterativeCompress(file, targetSize);

        const compressionRatio = ((1 - compressedFile.size / originalSize) * 100).toFixed(1);

        if (process.env.NODE_ENV === 'development') {
            console.log(
                `[Compression] ✓ ${file.name}: ${formatFileSize(originalSize)} → ${formatFileSize(compressedFile.size)} (${compressionRatio}% reduction)`
            );
        }

        return compressedFile;
    } catch (error) {
        // Graceful fallback: use original file if compression fails
        console.error(`[Compression] Failed to compress ${file.name}, using original:`, error);
        return file;
    }
}

/**
 * Compress multiple media files (images and videos)
 * Videos are returned as-is, only images are compressed
 * 
 * @param {File[]} files - Array of files to process
 * @returns {Promise<File[]>} - Array of processed files
 */
export async function compressMediaFiles(files) {
    if (!files || files.length === 0) {
        return [];
    }

    if (process.env.NODE_ENV === 'development') {
        const imageCount = files.filter(f => f.type.startsWith('image/')).length;
        const videoCount = files.filter(f => f.type.startsWith('video/')).length;
        console.log(`[Compression] Processing ${files.length} file(s): ${imageCount} image(s), ${videoCount} video(s)`);
    }

    // Process all files in parallel
    const processedFiles = await Promise.all(
        files.map(file => compressImage(file))
    );

    if (process.env.NODE_ENV === 'development') {
        const totalOriginal = files.reduce((sum, f) => sum + f.size, 0);
        const totalCompressed = processedFiles.reduce((sum, f) => sum + f.size, 0);
        const totalSavings = ((1 - totalCompressed / totalOriginal) * 100).toFixed(1);
        console.log(
            `[Compression] Total: ${formatFileSize(totalOriginal)} → ${formatFileSize(totalCompressed)} (${totalSavings}% reduction)`
        );
    }

    return processedFiles;
}

/**
 * Get compression statistics for display
 * @param {File[]} originalFiles
 * @param {File[]} compressedFiles
 * @returns {Object} Statistics
 */
export function getCompressionStats(originalFiles, compressedFiles) {
    const originalSize = originalFiles.reduce((sum, file) => sum + file.size, 0);
    const compressedSize = compressedFiles.reduce((sum, file) => sum + file.size, 0);
    const savedBytes = originalSize - compressedSize;
    const savedPercentage = originalSize > 0 ? ((savedBytes / originalSize) * 100).toFixed(1) : 0;

    return {
        originalSize,
        compressedSize,
        savedBytes,
        savedPercentage,
        originalSizeFormatted: formatFileSize(originalSize),
        compressedSizeFormatted: formatFileSize(compressedSize),
        savedBytesFormatted: formatFileSize(savedBytes),
    };
}
