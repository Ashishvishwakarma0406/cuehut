// app/api/prompts/privateprompt/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserIdFromRequest } from "@/lib/apiHelpers";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ownerIdParam = searchParams.get("owner");
    const authUserId = await getUserIdFromRequest(request);
    if (!authUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let userIdToQuery = authUserId;
    if (ownerIdParam) {
      if (ownerIdParam !== authUserId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      userIdToQuery = ownerIdParam;
    }

    const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "20", 10), 1), 50);
    const cursor = Math.max(parseInt(searchParams.get("cursor") || "0", 10), 0);

    const where = { ownerId: userIdToQuery, visibility: "private", isDeleted: false };

    const [prompts, total] = await Promise.all([
      prisma.prompt.findMany({
        where,
        include: { owner: { select: { id: true, name: true, username: true } } },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: cursor,
      }),
      prisma.prompt.count({ where })
    ]);

    return NextResponse.json({
      prompts,
      nextCursor: cursor + prompts.length,
      hasMore: cursor + prompts.length < total
    }, { status: 200 });
  } catch (err) {
    console.error("GET /api/prompts/privateprompt error:", err);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
