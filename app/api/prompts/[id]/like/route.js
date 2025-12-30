import { prisma } from "@/lib/prisma";
import { getUserIdFromRequest } from "@/lib/authHelper";
import { isValidUUID } from "@/lib/validation";
import { rateLimit } from "@/lib/rateLimit";
import { apiSuccess, apiError } from "@/lib/api-response";

export const runtime = "nodejs";

export async function POST(req, { params }) {
  try {
    // 1. Validate ID from params (Next.js 15: params is a Promise)
    const { id: promptId } = await params;

    if (!promptId || !isValidUUID(promptId)) {
      return apiError("Invalid prompt ID", "INVALID_ID");
    }

    // 2. Auth Check FIRST (needed for rate limit key)
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return apiError("Unauthorized", "UNAUTHORIZED", 401);
    }

    // 3. Rate Limit - keyed by USER ID (30 likes per 60 seconds)
    const { success } = await rateLimit(`like:user:${userId}`, 30, 60);
    if (!success) {
      return apiError("Too many like requests. Please slow down.", "RATE_LIMIT_EXCEEDED", 429);
    }

    // 4. Transactional Like/Unlike
    const result = await prisma.$transaction(async (tx) => {
      // Check if prompt exists and is valid
      const prompt = await tx.prompt.findUnique({
        where: { id: promptId },
        select: { visibility: true, isDeleted: true },
      });

      if (!prompt || prompt.isDeleted) {
        throw new Error("PROMPT_NOT_FOUND");
      }

      // Backend Safety Net: Reject likes on private prompts
      if (prompt.visibility !== "public") {
        return {
          error: {
            code: "PRIVATE_PROMPT",
            message: "Likes are disabled for private prompts"
          },
          status: 403
        };
      }

      const existingLike = await tx.like.findUnique({
        where: { user_prompt_unique: { userId, promptId } },
      });

      if (existingLike) {
        // Unlike
        await tx.like.delete({
          where: { user_prompt_unique: { userId, promptId } },
        });
        const updatedPrompt = await tx.prompt.update({
          where: { id: promptId },
          data: { likesCount: { decrement: 1 } },
          select: { likesCount: true },
        });

        // Safety clamp
        const safeCount = Math.max(0, updatedPrompt.likesCount);
        if (updatedPrompt.likesCount < 0) {
          await tx.prompt.update({ where: { id: promptId }, data: { likesCount: 0 } });
        }

        return { liked: false, likes: safeCount };
      } else {
        // Like
        await tx.like.create({
          data: { userId, promptId },
        });
        const updatedPrompt = await tx.prompt.update({
          where: { id: promptId },
          data: { likesCount: { increment: 1 } },
          select: { likesCount: true },
        });
        return { liked: true, likes: updatedPrompt.likesCount };
      }
    });

    // CRITICAL: Return the transaction result to the client
    // Backend safety net response
    if (result.error) {
      return apiError(result.error.message, result.error.code, result.status || 403);
    }

    // Success response with authoritative state
    return apiSuccess(result);

  } catch (err) {
    if (err.message === "PROMPT_NOT_FOUND") {
      return apiError("Prompt not found", "NOT_FOUND", 404);
    }
    // Handle Prisma unique constraint violation race condition
    if (err.code === 'P2002') {
      // Just fetch current state and return it to sync UI
      const { id: promptId } = await params;
      const userId = await getUserIdFromRequest(req);
      const validCount = await prisma.like.count({ where: { promptId } });
      const validLiked = await prisma.like.findUnique({
        where: { user_prompt_unique: { userId, promptId } }
      });
      return apiSuccess({ liked: !!validLiked, likes: validCount });
    }

    return apiError("Failed to toggle like", "INTERNAL_ERROR", 500, err);
  }
}

export async function GET(req, { params }) {
  try {
    const { id: promptId } = await params;

    if (!promptId || !isValidUUID(promptId)) {
      return apiError("Invalid prompt ID", "INVALID_ID");
    }

    const userId = await getUserIdFromRequest(req);

    const prompt = await prisma.prompt.findUnique({
      where: { id: promptId },
      select: { likesCount: true, visibility: true, isDeleted: true },
    });

    if (!prompt || prompt.visibility !== "public" || prompt.isDeleted) {
      return apiError("Prompt not found", "NOT_FOUND", 404);
    }

    let liked = false;
    if (userId) {
      const count = await prisma.like.count({
        where: { userId, promptId }
      });
      liked = count > 0;
    }

    return apiSuccess({ likes: Math.max(prompt.likesCount, 0), liked });

  } catch (err) {
    return apiError("Failed to fetch like status", "INTERNAL_ERROR", 500, err);
  }
}