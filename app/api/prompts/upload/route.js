/**
 * Server-side Prompt Media Upload API
 * 
 * Handles file uploads to GCS for prompt creation/updates.
 * Optimizes images at UPLOAD TIME using Sharp (not runtime).
 * Stores ONLY optimized WebP images in GCS.
 */

import { NextResponse } from 'next/server';
import { uploadOptimizedToGCS } from '@/lib/gcs-client';
import { getUserIdFromRequest } from '@/lib/authHelper';
import { rateLimit } from '@/lib/rateLimit';
import sharp from 'sharp';

// Max file size: 10MB (original)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed input image types
const ALLOWED_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
];

// Sharp optimization settings
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 75;

/**
 * Validate uploaded file
 */
function validateFile(file) {
    if (!file || !file.type) {
        return { valid: false, error: 'Invalid file' };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        return {
            valid: false,
            error: `Invalid file type: ${file.type}. Allowed: JPEG, PNG, WebP`
        };
    }

    if (file.size > MAX_FILE_SIZE) {
        return {
            valid: false,
            error: `File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Max: 10MB`
        };
    }

    return { valid: true };
}

/**
 * Optimize image using Sharp
 * - Resize to max 1200px width
 * - Convert to WebP
 * - Quality 75
 */
async function optimizeImage(buffer) {
    const optimized = await sharp(buffer)
        .resize({
            width: MAX_WIDTH,
            withoutEnlargement: true,
            fit: 'inside'
        })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer();

    return optimized;
}

export async function POST(request) {
    try {
        // 1. Authentication check FIRST (needed for rate limit key)
        const userId = await getUserIdFromRequest(request);
        if (!userId) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        // 2. Rate limiting (10 uploads per 15 minutes) - keyed by USER ID
        const { success: rateLimitOk } = await rateLimit(`upload:user:${userId}`, 10, 900);
        if (!rateLimitOk) {
            return NextResponse.json(
                { error: 'Too many upload requests. Please try again later.' },
                { status: 429 }
            );
        }

        // 2. Parse multipart form data
        const formData = await request.formData();
        const files = formData.getAll('files');

        if (!files || files.length === 0) {
            return NextResponse.json(
                { error: 'No files provided' },
                { status: 400 }
            );
        }

        // 3. Validate all files first
        const validationErrors = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const validation = validateFile(file);
            if (!validation.valid) {
                validationErrors.push({
                    index: i,
                    fileName: file.name || `file_${i}`,
                    error: validation.error,
                });
            }
        }

        if (validationErrors.length > 0) {
            return NextResponse.json(
                { error: 'File validation failed', details: validationErrors },
                { status: 400 }
            );
        }

        // 4. Optimize and upload all files to GCS
        const uploadResults = await Promise.allSettled(
            files.map(async (file) => {
                // Get original buffer
                const originalBuffer = Buffer.from(await file.arrayBuffer());

                // Optimize with Sharp (resize + WebP conversion)
                const optimizedBuffer = await optimizeImage(originalBuffer);

                // Upload optimized WebP to GCS
                return uploadOptimizedToGCS(optimizedBuffer);
            })
        );

        // 5. Process results
        const paths = [];
        const errors = [];

        uploadResults.forEach((result, index) => {
            if (result.status === 'fulfilled') {
                paths.push(result.value);
            } else {
                errors.push({
                    index,
                    fileName: files[index].name || `file_${index}`,
                    error: result.reason?.message || 'Upload failed',
                });
            }
        });

        // 6. Return results
        if (errors.length > 0 && paths.length === 0) {
            return NextResponse.json(
                { error: 'All uploads failed', details: errors },
                { status: 500 }
            );
        }

        if (errors.length > 0) {
            // Partial success
            return NextResponse.json(
                {
                    paths,
                    warning: 'Some uploads failed',
                    errors
                },
                { status: 207 }
            );
        }

        // All successful
        return NextResponse.json({ paths }, { status: 200 });

    } catch (error) {
        console.error('[Upload API] Error:', error);
        return NextResponse.json(
            { error: 'Upload failed', message: error.message },
            { status: 500 }
        );
    }
}
