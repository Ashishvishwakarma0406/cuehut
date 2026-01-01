// app/api/prompts/likes-batch/route.js
/**
 * Batch endpoint for fetching fresh like counts
 * 
 * Returns all public prompt like counts in a single request.
 * Used by /prompt page to get fresh like counts without re-fetching prompt data.
 * 
 * Response: { likes: { [promptId]: count } }
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = 'force-dynamic'; // Never cache this endpoint

export async function GET() {
    try {
        // Get like counts for all public prompts
        const prompts = await prisma.prompt.findMany({
            where: {
                visibility: "public",
                isDeleted: false,
            },
            select: {
                id: true,
                likesCount: true,
            },
        });

        // Convert to map for O(1) lookup
        const likes = {};
        for (const p of prompts) {
            likes[p.id] = p.likesCount ?? 0;
        }

        return NextResponse.json(
            { likes },
            {
                status: 200,
                headers: {
                    'Cache-Control': 'no-store, no-cache, must-revalidate',
                    'Pragma': 'no-cache',
                },
            }
        );
    } catch (err) {
        console.error("GET /api/prompts/likes-batch error:", err);
        return NextResponse.json(
            { error: "Failed to fetch like counts" },
            { status: 500 }
        );
    }
}
