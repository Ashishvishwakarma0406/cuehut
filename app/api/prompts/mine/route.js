// app/api/prompts/mine/route.js
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserIdFromRequest } from "@/lib/apiHelpers";

export async function GET(req) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "20", 10), 1), 50);
    const cursor = Math.max(parseInt(searchParams.get("cursor") || "0", 10), 0);

    const where = { ownerId: userId, isDeleted: false };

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

    return NextResponse.json({ prompts }, { status: 200 });
  } catch (err) {
    console.error("GET /api/prompts/mine error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
