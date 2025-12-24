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

// ✅ CLOUDINARY UPLOAD HELPER (same as in POST route)
async function uploadFileToCloudinary(file) {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const isVideo = file.type?.startsWith("video/");

  const uploadOptions = {
    folder: "promteplat/prompts",
    resource_type: isVideo ? "video" : "image",
    fetch_format: "auto",
    use_filename: false,
    unique_filename: true,
    overwrite: false,
  };

  if (isVideo) {
    uploadOptions.quality = "auto:eco";
    uploadOptions.video_codec = "auto";
    uploadOptions.bit_rate = "auto";
  } else {
    uploadOptions.quality = "auto:good";
    uploadOptions.flags = "progressive";
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(buffer);
  });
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

    // ✅ CHECK IF IT'S FORMDATA OR JSON
    const contentType = req.headers.get("content-type") || "";
    const isFormData = contentType.includes("multipart/form-data");

    const prompt = await prisma.prompt.findUnique({ where: { id } });
    if (!prompt) return NextResponse.json({ error: "Prompt Not Found" }, { status: 404 });

    if (prompt.ownerId !== userId)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const updateData = {};

    if (isFormData) {
      // ✅ HANDLE FORMDATA (with file uploads)
      const formData = await req.formData();

      const title = formData.get("title");
      const category = formData.get("category");
      const visibility = formData.get("visibility");
      const promptText = formData.get("prompt");
      const replaceMedia = formData.get("replaceMedia");

      // Validate and sanitize
      if (title !== null) {
        const sanitized = sanitizeString(String(title), 200);
        if (!sanitized || sanitized.length < 1) {
          return NextResponse.json({ error: "Invalid title" }, { status: 400 });
        }
        updateData.title = sanitized.trim();
      }

      if (category !== null) {
        const sanitized = sanitizeString(String(category), 50);
        if (!sanitized) {
          return NextResponse.json({ error: "Invalid category" }, { status: 400 });
        }
        updateData.category = sanitized.trim();
      }

      if (visibility !== null) {
        const vis = String(visibility);
        if (vis !== "public" && vis !== "private") {
          return NextResponse.json({ error: "Invalid visibility" }, { status: 400 });
        }
        updateData.visibility = vis;
      }

      if (promptText !== null) {
        const sanitized = sanitizeString(String(promptText), 10000);
        if (!sanitized || sanitized.length < 1) {
          return NextResponse.json({ error: "Invalid prompt content" }, { status: 400 });
        }
        updateData.promptContent = sanitized.trim();
      }

      // ✅ HANDLE MEDIA REPLACEMENT
      if (replaceMedia === "1") {
        const files = formData.getAll("files").filter(f => f && typeof f.arrayBuffer === "function");

        if (files.length > 10) {
          return NextResponse.json({ error: "Maximum 10 files allowed" }, { status: 400 });
        }

        // ✅ DELETE OLD MEDIA FROM CLOUDINARY
        const oldMedia = prompt.media || [];
        await Promise.allSettled(
          oldMedia.map(async (url) => {
            const publicId = getPublicIdFromUrl(url);
            if (!publicId) return;

            const resource_type = isVideoUrl(url) ? "video" : "image";
            try {
              await cloudinary.uploader.destroy(publicId, { resource_type });
              console.log(`Deleted old media: ${publicId}`);
            } catch (err) {
              console.error("Cloudinary delete error:", err?.message);
            }
          })
        );

        // ✅ UPLOAD NEW MEDIA
        const newMediaUrls = [];
        for (const file of files) {
          try {
            const fileName = file.name || "";
            if (fileName.includes("..") || fileName.includes("/") || fileName.includes("\\")) {
              console.warn("Skipping suspicious file:", fileName);
              continue;
            }

            if (!isValidFileType(file, ["image", "video"])) {
              console.warn("Skipping invalid file type:", fileName);
              continue;
            }

            const maxMB = file.type?.startsWith("video/") ? 50 : 10;
            if (!isValidFileSize(file, maxMB)) {
              console.warn("Skipping oversized file:", fileName);
              continue;
            }

            const uploaded = await uploadFileToCloudinary(file);
            if (uploaded?.secure_url) {
              newMediaUrls.push(uploaded.secure_url);
            }
          } catch (uploadErr) {
            console.error("File upload error:", uploadErr);
          }
        }

        updateData.media = newMediaUrls;
      }

    } else {
      // ✅ HANDLE JSON (no file uploads)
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

      // ✅ MEDIA URL REPLACEMENT (without upload)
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

        // Delete old media
        const oldMedia = prompt.media || [];
        await Promise.allSettled(
          oldMedia.map(async (url) => {
            const publicId = getPublicIdFromUrl(url);
            if (!publicId) return;

            const resource_type = isVideoUrl(url) ? "video" : "image";
            try {
              await cloudinary.uploader.destroy(publicId, { resource_type });
            } catch (err) {
              console.error("Cloudinary delete error:", err?.message);
            }
          })
        );

        updateData.media = body.media;
      }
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
