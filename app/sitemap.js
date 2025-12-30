// app/sitemap.js - Dynamic sitemap generation
/**
 * IMPORTANT: This sitemap is generated at RUNTIME, not build time.
 * This allows Docker builds without DATABASE_URL.
 */
import { prisma } from '@/lib/prisma';

// Force dynamic rendering (not static at build time)
export const dynamic = 'force-dynamic';

export default async function sitemap() {
    const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';

    // Static pages
    const staticPages = [
        {
            url: baseUrl,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1.0,
        },
        {
            url: `${baseUrl}/prompt`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/legal`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.5,
        },
    ];

    try {
        // Fetch all public, non-deleted prompts
        const prompts = await prisma.prompt.findMany({
            where: {
                visibility: 'public',
                isDeleted: false,
            },
            select: {
                shortId: true,
                title: true,
                updatedAt: true,
            },
            orderBy: {
                updatedAt: 'desc',
            },
            take: 10000, // Limit to prevent performance issues
        });

        // Generate prompt URLs
        const promptPages = prompts.map((prompt) => ({
            url: `${baseUrl}/prompt/${prompt.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${prompt.shortId}`,
            lastModified: prompt.updatedAt,
            changeFrequency: 'weekly',
            priority: 0.8,
        }));

        return [...staticPages, ...promptPages];
    } catch (error) {
        // If database is unavailable, return only static pages
        console.error('Sitemap: Database query failed, returning static pages only');
        return staticPages;
    }
}
