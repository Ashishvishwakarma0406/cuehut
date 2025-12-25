// app/api/prompts/[id]/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import { getUserIdFromRequest } from "@/lib/apiHelpers";

/* utils */
const isVideoUrl = (url) =>
  /\.(mp4|webm|mov|m4v|ogv)$/i.test(url) || url.includes("/video/upload/");

function getPublicIdFromUrl(url) {
  try {
    const u = new URL(url);
    const path = u.pathname;

    const uploadIdx = path.indexOf("/upload/");
    if (uploadIdx === -1) return null;

    let after = path.slice(uploadIdx + "/upload/".length);
    const parts = after.split("/").filter(Boolean);

    const versionIdx = parts.findIndex((p) => /^v\d+$/.test(p));
    const start = versionIdx !== -1 ? versionIdx + 1 : 0;

    const list = parts.slice(start);
    if (!list.length) return null;

    const last = list[list.length - 1];
    const dot = last.lastIndexOf(".");
    list[list.length - 1] = dot !== -1 ? last.slice(0, dot) : last;

    return list.join("/");
  } catch {
    return null;
  }
}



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
        error: "FormData uploads not supported. Use client-side compression and send Cloudinary URLs."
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

    // ✅ MEDIA URL REPLACEMENT (Atomic with Cloudinary cleanup)
    if (body.media !== undefined) {
      if (!Array.isArray(body.media)) {
        return NextResponse.json({ error: "Media must be an array" }, { status: 400 });
      }

      const cloudinaryDomain = "res.cloudinary.com";
      const isValid = body.media.every(url =>
        typeof url === "string" && url.includes(cloudinaryDomain)
      );
      if (!isValid) {
        return NextResponse.json({ error: "Invalid media URLs" }, { status: 400 });
      }

      // Delete old media from Cloudinary BEFORE DB update
      const oldMedia = prompt.media || [];

      if (oldMedia.length > 0) {
        console.log(`[Media Replacement] Deleting ${oldMedia.length} old media files from Cloudinary...`);

        const deletionResults = await Promise.allSettled(
          oldMedia.map(async (url) => {
            const publicId = getPublicIdFromUrl(url);
            if (!publicId) {
              console.warn(`[Media Deletion] Could not extract public ID from: ${url}`);
              return { url, success: false, reason: 'Invalid public ID' };
            }

            const resource_type = isVideoUrl(url) ? "video" : "image";
            try {
              const result = await cloudinary.uploader.destroy(publicId, { resource_type });

              if (result.result === 'ok') {
                console.log(`[Media Deletion] ✓ Deleted ${resource_type}: ${publicId}`);
                return { url, publicId, success: true, result: result.result };
              } else if (result.result === 'not found') {
                console.warn(`[Media Deletion] Asset not found (already deleted?): ${publicId}`);
                return { url, publicId, success: true, result: 'not_found' };
              } else {
                console.error(`[Media Deletion] Failed to delete ${publicId}: ${result.result}`);
                return { url, publicId, success: false, result: result.result };
              }
            } catch (err) {
              console.error(`[Media Deletion] Error deleting ${publicId}:`, err?.message || err);
              return { url, publicId, success: false, error: err?.message };
            }
          })
        );

        // Log summary
        const successful = deletionResults.filter(r => r.status === 'fulfilled' && r.value.success).length;
        const failed = deletionResults.length - successful;
        console.log(`[Media Deletion] Summary: ${successful} deleted, ${failed} failed out of ${oldMedia.length}`);

        // Log failures in detail
        deletionResults.forEach((result, idx) => {
          if (result.status === 'fulfilled' && !result.value.success) {
            console.error(`[Media Deletion] Failed item ${idx + 1}:`, result.value);
          }
        });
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
       1️⃣ DELETE CLOUDINARY MEDIA
       ================================ */
    const media = prompt.media || [];

    await Promise.allSettled(
      media.map(async (url) => {
        const publicId = getPublicIdFromUrl(url);
        if (!publicId) return;

        const resource_type = isVideoUrl(url) ? "video" : "image";

        try {
          await cloudinary.uploader.destroy(publicId, { resource_type });
        } catch (err) {
          console.error("Cloudinary delete failed:", publicId, err?.message);
        }
      })
    );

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
