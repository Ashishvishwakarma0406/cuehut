/**
 * Server-side Prompt Media Upload API
 * 
 * Handles file uploads to GCS for prompt creation/updates.
 * Replaces client-side Cloudinary uploads.
 */

import { NextResponse } from 'next/server';
import { uploadToGCS } from '@/lib/gcs-client';
import { getUserIdFromRequest } from '@/lib/authHelper';

// Max file size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed image types
const ALLOWED_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
];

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
            error: `Invalid file type: ${file.type}. Allowed: ${ALLOWED_TYPES.join(', ')}`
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

export async function POST(request) {
    try {
        // 1. Authentication check
        const userId = await getUserIdFromRequest(request);
        if (!userId) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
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

        // 4. Upload all files to GCS
        const uploadResults = await Promise.allSettled(
            files.map(async (file) => {
                const buffer = Buffer.from(await file.arrayBuffer());
                return uploadToGCS(buffer, file.name, file.type);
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
