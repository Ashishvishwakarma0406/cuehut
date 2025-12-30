// api/prompts/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserIdFromRequest } from "@/lib/authHelper";
import { generateShortId } from "@/lib/slug";
import { PromptCreateSchema } from "@/schemas/prompt";
import { apiSuccess, apiError } from "@/lib/api-response";
import logger from "@/lib/logger";

export const runtime = "nodejs";

// ======================= GET PUBLIC PROMPTS (PAGINATED) =======================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const cursor = searchParams.get("cursor");

    // Enforce max limit
    const take = Math.min(Math.max(limit, 1), 100);

    const queryOptions = {
      take: take + 1, // Fetch one extra to determine next cursor
      where: {
        visibility: "public",
        isDeleted: false,
      },
      include: {
        owner: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: "desc" },
    };

    if (cursor) {
      queryOptions.cursor = { id: cursor };
      queryOptions.skip = 1; // Skip the cursor itself
    }

    // ✅ REDIS CACHE (First Page Only)
    const { default: redis } = await import("@/lib/redis");
    const CACHE_KEY = "prompts:public:first_page";

    // Only cache if no cursor/limit modifications (standard feed)
    const isFirstPage = !cursor;

    if (isFirstPage) {
      const cached = await redis.get(CACHE_KEY);
      if (cached) {
        return apiSuccess(cached);
      }
    }

    const prompts = await prisma.prompt.findMany(queryOptions);

    let nextCursor = null;
    let hasMore = false;

    if (prompts.length > take) {
      hasMore = true;
      nextCursor = prompts[take - 1].id;
      prompts.pop(); // Remove the extra item
    }

    const responsePayload = {
      data: prompts,
      nextCursor,
      hasMore,
    };

    if (isFirstPage && prompts.length > 0) {
      await redis.setex(CACHE_KEY, 60, JSON.stringify(responsePayload));
    }

    return apiSuccess(responsePayload);

  } catch (err) {
    logger.error({ err }, "GET /api/prompts error");
    return apiError("Failed to fetch prompts", "FETCH_ERROR", 500);
  }
}

// ======================= CREATE PROMPT (JSON BODY) =======================
export async function POST(request) {
  try {
    // 1. Auth check FIRST (needed for rate limit key)
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      return apiError("Unauthorized", "UNAUTHORIZED", 401);
    }

    // 2. Rate limiting (5 prompts per 10 minutes) - keyed by USER ID
    const { rateLimit } = await import("@/lib/rateLimit");
    const { success: rateLimitOk } = await rateLimit(`create-prompt:user:${userId}`, 5, 600);
    if (!rateLimitOk) {
      return apiError("Too many prompts created. Please try again after 10 minutes.", "RATE_LIMIT_EXCEEDED", 429);
    }

    const body = await request.json().catch(() => null);
    if (!body) return apiError("Invalid request body", "INVALID_BODY");

    const validation = PromptCreateSchema.safeParse(body);
    if (!validation.success) {
      return apiError(validation.error.issues?.[0]?.message || "Validation failed", "VALIDATION_ERROR");
    }

    const { title, category, prompt, visibility, media } = validation.data;

    const created = await prisma.prompt.create({
      data: {
        ownerId: userId,
        shortId: generateShortId(),
        title: title.trim(),
        category: category.trim(),
        visibility,
        promptContent: prompt.trim(),
        media: media || [], // Store URLs directly
      },
      include: {
        owner: { select: { id: true, name: true, username: true } },
      },
    });

    return apiSuccess(created, 201);

  } catch (err) {
    logger.error({ err }, "POST /api/prompts error");
    return apiError("Failed to create prompt", "CREATE_ERROR", 500, err);
  }
}
