/**
 * Image Optimizer API
 * 
 * Fetches images from private GCS bucket and serves optimized versions.
 * Replaces Cloudinary transformations.
 */

import { NextResponse } from 'next/server';
import { downloadFromGCS } from '@/lib/gcs-client';
import sharp from 'sharp';

// Default optimization settings
const DEFAULTS = {
    width: 1200,
    quality: 80,
};

// Max dimensions
const MAX_WIDTH = 2400;
const MIN_WIDTH = 50;

/**
 * Parse and validate query parameters
 */
function parseParams(searchParams) {
    const src = searchParams.get('src');
    const w = parseInt(searchParams.get('w') || DEFAULTS.width, 10);
    const q = parseInt(searchParams.get('q') || DEFAULTS.quality, 10);

    return {
        src,
        width: Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, w)),
        quality: Math.min(100, Math.max(10, q)),
    };
}

/**
 * Determine best output format based on Accept header
 */
function getOutputFormat(acceptHeader) {
    if (acceptHeader?.includes('image/avif')) {
        return 'avif';
    }
    if (acceptHeader?.includes('image/webp')) {
        return 'webp';
    }
    return 'jpeg';
}

/**
 * Get content type for format
 */
function getContentType(format) {
    const types = {
        avif: 'image/avif',
        webp: 'image/webp',
        jpeg: 'image/jpeg',
        png: 'image/png',
    };
    return types[format] || 'image/jpeg';
}

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const { src, width, quality } = parseParams(searchParams);

        // Validate src parameter
        if (!src) {
            return NextResponse.json(
                { error: 'Missing src parameter' },
                { status: 400 }
            );
        }

        // Security: Only allow GCS paths, not arbitrary URLs
        if (src.includes('://') || src.startsWith('/') || src.includes('..')) {
            return NextResponse.json(
                { error: 'Invalid src parameter' },
                { status: 400 }
            );
        }

        // Must be a prompt-images path
        if (!src.startsWith('prompt-images/')) {
            return NextResponse.json(
                { error: 'Invalid image path' },
                { status: 400 }
            );
        }

        // Determine output format
        const acceptHeader = request.headers.get('accept') || '';
        const format = getOutputFormat(acceptHeader);

        // Download from GCS
        let imageData;
        try {
            imageData = await downloadFromGCS(src);
        } catch (err) {
            if (err.message === 'Object not found') {
                return NextResponse.json(
                    { error: 'Image not found' },
                    { status: 404 }
                );
            }
            throw err;
        }

        // Optimize with Sharp
        let sharpInstance = sharp(imageData.buffer);

        // Resize if needed (maintaining aspect ratio)
        sharpInstance = sharpInstance.resize(width, null, {
            withoutEnlargement: true,
            fit: 'inside',
        });

        // Apply format-specific optimization
        let outputBuffer;
        switch (format) {
            case 'avif':
                outputBuffer = await sharpInstance
                    .avif({ quality, effort: 4 })
                    .toBuffer();
                break;
            case 'webp':
                outputBuffer = await sharpInstance
                    .webp({ quality, effort: 4 })
                    .toBuffer();
                break;
            default:
                outputBuffer = await sharpInstance
                    .jpeg({ quality, progressive: true })
                    .toBuffer();
        }

        // Return optimized image with cache headers
        return new NextResponse(outputBuffer, {
            status: 200,
            headers: {
                'Content-Type': getContentType(format),
                'Cache-Control': 'public, max-age=31536000, immutable',
                'Vary': 'Accept',
            },
        });

    } catch (error) {
        console.error('[Image Optimizer] Error:', error);
        return NextResponse.json(
            { error: 'Image optimization failed', message: error.message },
            { status: 500 }
        );
    }
}
