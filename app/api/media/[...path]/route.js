/**
 * Media Proxy API
 * 
 * Streams images from private GCS bucket to browser.
 * This is the ONLY way to serve images from a private bucket without signed URLs.
 * NO Sharp processing - images are already optimized at upload time.
 */

import { NextResponse } from 'next/server';

// Initialize GCS lazily to avoid build-time errors
let bucket = null;

async function getBucket() {
    if (bucket) return bucket;

    const { Storage } = await import('@google-cloud/storage');

    let storage;
    if (process.env.GCS_CREDENTIALS) {
        const credentials = JSON.parse(process.env.GCS_CREDENTIALS);
        storage = new Storage({
            projectId: process.env.GOOGLE_CLOUD_PROJECT,
            credentials,
        });
    } else {
        storage = new Storage({
            projectId: process.env.GOOGLE_CLOUD_PROJECT,
        });
    }

    bucket = storage.bucket(process.env.GCS_BUCKET_NAME);
    return bucket;
}

export async function GET(request, { params }) {
    try {
        const { path } = await params;

        // Reconstruct the object path from URL segments
        const objectPath = Array.isArray(path) ? path.join('/') : path;

        // Security: Only allow prompt-images paths
        if (!objectPath.startsWith('prompt-images/')) {
            return NextResponse.json(
                { error: 'Invalid path' },
                { status: 400 }
            );
        }

        const gcsBucket = await getBucket();
        const file = gcsBucket.file(objectPath);

        // Check if file exists
        const [exists] = await file.exists();
        if (!exists) {
            return NextResponse.json(
                { error: 'Image not found' },
                { status: 404 }
            );
        }

        // Get file metadata and content
        const [metadata] = await file.getMetadata();
        const [buffer] = await file.download();

        // Generate ETag from content hash for cache validation
        const etag = `"${metadata.etag || metadata.md5Hash || Buffer.from(objectPath).toString('base64')}"`;

        // Return image with aggressive cache headers for mobile bfcache compatibility
        return new NextResponse(buffer, {
            status: 200,
            headers: {
                'Content-Type': metadata.contentType || 'image/webp',
                'Cache-Control': 'public, max-age=31536000, immutable',
                'Content-Length': buffer.length.toString(),
                'ETag': etag,
                'Last-Modified': metadata.updated || new Date().toUTCString(),
                'Vary': 'Accept-Encoding',
            },
        });

    } catch (error) {
        console.error('[Media Proxy] Error:', error.message);
        return NextResponse.json(
            { error: 'Failed to load image' },
            { status: 500 }
        );
    }
}
