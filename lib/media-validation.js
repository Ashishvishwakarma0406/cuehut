/**
 * Media Validation Utility
 * 
 * Enforces strict client-side validation for media uploads:
 * - Images ONLY (JPEG, PNG, WebP, AVIF)
 * - 10MB maximum file size per file
 * - Blocks videos completely
 * 
 * Used in Create Prompt and Update Prompt flows.
 */

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Allowed image MIME types
 */
const ALLOWED_IMAGE_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/avif',
];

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
 * Validate a single file
 * @param {File} file
 * @returns {Object} { valid: boolean, error?: string, fileName?: string }
 */
function validateSingleFile(file) {
    if (!file || !file.type) {
        return {
            valid: false,
            error: 'Invalid file',
            fileName: file?.name || 'Unknown file',
        };
    }

    // Check if it's a video (strict block)
    if (file.type.startsWith('video/')) {
        return {
            valid: false,
            error: `Videos are not allowed. Only images (JPG, PNG, WebP, AVIF) can be uploaded.`,
            fileName: file.name,
        };
    }

    // Check if it's an allowed image type
    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
        return {
            valid: false,
            error: `"${file.name}" is not a supported image format. Only JPG, PNG, WebP, and AVIF are allowed.`,
            fileName: file.name,
        };
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE_BYTES) {
        return {
            valid: false,
            error: `"${file.name}" is too large (${formatFileSize(file.size)}). Maximum file size is ${MAX_FILE_SIZE_MB}MB.`,
            fileName: file.name,
        };
    }

    return {
        valid: true,
        fileName: file.name,
    };
}

/**
 * Validate multiple media files
 * 
 * @param {File[]} files - Array of files to validate
 * @returns {Object} Validation result
 * @returns {boolean} result.valid - Whether all files are valid
 * @returns {string} result.error - Error message if invalid
 * @returns {Array} result.errors - Array of all errors (for detailed display)
 */
export function validateMediaFiles(files) {
    // Handle empty or null input
    if (!files || files.length === 0) {
        return {
            valid: true,
            errors: [],
        };
    }

    // Validate each file
    const validationResults = Array.from(files).map(file => validateSingleFile(file));

    // Find all invalid files
    const invalidFiles = validationResults.filter(result => !result.valid);

    if (invalidFiles.length > 0) {
        // Create user-friendly error message
        const firstError = invalidFiles[0].error;

        // If multiple errors, show count
        const errorMessage = invalidFiles.length === 1
            ? firstError
            : `${invalidFiles.length} file(s) have validation errors. ${firstError}`;

        return {
            valid: false,
            error: errorMessage,
            errors: invalidFiles.map(f => ({
                fileName: f.fileName,
                error: f.error,
            })),
        };
    }

    return {
        valid: true,
        errors: [],
    };
}

/**
 * Check if a file is a valid image
 * Quick check for single file
 * 
 * @param {File} file
 * @returns {boolean}
 */
export function isValidImage(file) {
    if (!file || !file.type) return false;
    return ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase()) && file.size <= MAX_FILE_SIZE_BYTES;
}

/**
 * Get validation constraints (for displaying to users)
 * @returns {Object}
 */
export function getValidationConstraints() {
    return {
        maxFileSizeMB: MAX_FILE_SIZE_MB,
        maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
        allowedTypes: ALLOWED_IMAGE_TYPES,
        allowedTypesDisplay: 'JPG, PNG, WebP, AVIF',
    };
}
