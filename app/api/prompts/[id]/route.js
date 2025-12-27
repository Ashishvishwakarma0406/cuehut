// app/api/prompts/[id]/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { deleteFromGCS } from "@/lib/gcs-client";
import { getUserIdFromRequest } from "@/lib/apiHelpers";



export async function GET(req, { params }) {
  let id;
  try {
    const resolvedParams = await params;
    id = resolvedParams.id;
    const { isValidUUID } = await import("@/lib/validation");
    if (!isValidUUID(id)) {
      return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
    }

    // ✅ REDIS CACHE
    const { default: redis } = await import("@/lib/redis");
    const CACHE_KEY = `prompt:${id}`;

    // Try cache with explicit logging
    const cached = await redis.get(CACHE_KEY);
    if (cached) {
      console.log(`[Cache HIT] ${CACHE_KEY}`);
      return NextResponse.json(cached, { status: 200 });
    }
    console.log(`[Cache MISS] ${CACHE_KEY}`);

    const userId = await getUserIdFromRequest(req);

    const prompt = await prisma.prompt.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, username: true } }
      }
    });

    if (!prompt)
      return NextResponse.json({ error: "Prompt Not Found" }, { status: 404 });

    if (prompt.visibility === "private") {
      if (!userId || prompt.ownerId !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else {
      // Cache public prompts (TTL 60s)
      console.log(`[Cache SET] ${CACHE_KEY} TTL=60s`);
      await redis.setex(CACHE_KEY, 60, JSON.stringify(prompt));
    }

    return NextResponse.json(prompt, { status: 200 });
  } catch (err) {
    console.error(`GET prompt ${id || 'unknown'} error:`, err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  let id;
  try {
    const resolvedParams = await params;
    id = resolvedParams.id;
    const { isValidUUID, sanitizeString, isValidFileType, isValidFileSize } = await import("@/lib/validation");

    if (!isValidUUID(id)) {
      return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
    }

    const userId = await getUserIdFromRequest(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Only accept JSON (no FormData uploads)
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      return NextResponse.json({
        error: "FormData uploads not supported. Use client-side compression and upload via /api/prompts/upload."
      }, { status: 400 });
    }

    const prompt = await prisma.prompt.findUnique({ where: { id } });
    if (!prompt) return NextResponse.json({ error: "Prompt Not Found" }, { status: 404 });

    if (prompt.ownerId !== userId)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const updateData = {};

    // Handle JSON-only updates
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

    if (body.title !== undefined) {
      const sanitized = sanitizeString(body.title, 200);
      if (!sanitized || sanitized.length < 1) {
        return NextResponse.json({ error: "Invalid title" }, { status: 400 });
      }
      updateData.title = sanitized.trim();
    }

    if (body.category !== undefined) {
      const sanitized = sanitizeString(body.category, 50);
      if (!sanitized) {
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
      }
      updateData.category = sanitized.trim();
    }

    if (body.visibility !== undefined) {
      if (body.visibility !== "public" && body.visibility !== "private") {
        return NextResponse.json({ error: "Invalid visibility" }, { status: 400 });
      }
      updateData.visibility = body.visibility;
    }

    if (body.prompt !== undefined) {
      const sanitized = sanitizeString(body.prompt, 10000);
      if (!sanitized || sanitized.length < 1) {
        return NextResponse.json({ error: "Invalid prompt content" }, { status: 400 });
      }
      updateData.promptContent = sanitized.trim();
    }

    // ✅ MEDIA PATH REPLACEMENT (Atomic with GCS cleanup)
    if (body.media !== undefined) {
      if (!Array.isArray(body.media)) {
        return NextResponse.json({ error: "Media must be an array" }, { status: 400 });
      }

      // Validate: must be GCS paths (prompt-images/...) or legacy Cloudinary URLs
      const isValid = body.media.every(path =>
        typeof path === "string" &&
        (path.startsWith("prompt-images/") || path.includes("cloudinary.com"))
      );
      if (!isValid) {
        return NextResponse.json({ error: "Invalid media paths" }, { status: 400 });
      }

      // Delete old media from GCS BEFORE DB update
      const oldMedia = prompt.media || [];

      if (oldMedia.length > 0) {
        console.log(`[Media Replacement] Deleting ${oldMedia.length} old media files from GCS...`);

        const deletionResults = await Promise.allSettled(
          oldMedia.map(async (path) => {
            const success = await deleteFromGCS(path);
            return { path, success };
          })
        );

        // Log summary
        const successful = deletionResults.filter(r => r.status === 'fulfilled' && r.value.success).length;
        const failed = deletionResults.length - successful;
        console.log(`[Media Deletion] Summary: ${successful} deleted, ${failed} skipped out of ${oldMedia.length}`);
      } else {
        console.log(`[Media Replacement] No old media to delete`);
      }

      updateData.media = body.media;
    }

    const updated = await prisma.prompt.update({
      where: { id },
      data: updateData,
      include: {
        owner: { select: { id: true, name: true, username: true } }
      }
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    console.error(`PATCH prompt ${id || 'unknown'} error:`, err);
    return NextResponse.json({ error: "Error Updating Prompt" }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  let id;
  try {
    const resolvedParams = await params;
    id = resolvedParams.id;


    const { isValidUUID } = await import("@/lib/validation");
    if (!isValidUUID(id)) {
      return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
    }

    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch prompt (NO soft delete logic anymore)
    const prompt = await prisma.prompt.findUnique({
      where: { id },
      select: {
        id: true,
        ownerId: true,
        media: true,
      },
    });

    if (!prompt) {
      return NextResponse.json({ error: "Prompt Not Found" }, { status: 404 });
    }

    if (prompt.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    /* ================================
       1️⃣ DELETE GCS MEDIA
       ================================ */
    const media = prompt.media || [];

    if (media.length > 0) {
      console.log(`[Prompt Delete] Cleaning up ${media.length} media files from GCS...`);

      await Promise.allSettled(
        media.map(async (path) => {
          await deleteFromGCS(path);
        })
      );

      console.log(`[Prompt Delete] Media cleanup completed`);
    }

    /* ================================
       2️⃣ DELETE DATABASE ROW
       ================================ */
    await prisma.prompt.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Prompt permanently deleted" },
      { status: 200 }
    );

  } catch (err) {
    console.error("DELETE prompt error:", err);
    return NextResponse.json(
      { error: "Failed to delete prompt" },
      { status: 500 }
    );
  }
}
