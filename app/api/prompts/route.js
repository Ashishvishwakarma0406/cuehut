// api/prompts/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import { getUserIdFromRequest } from "@/lib/apiHelpers";
import { sanitizeString, isValidFileType, isValidFileSize } from "@/lib/validation";
import { generateShortId } from "@/lib/slug";


export const runtime = "nodejs";

// ✅ FINAL: Optimized Cloudinary upload helper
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
    // ✅ Near-lossless video compression (~40–70%)
    uploadOptions.quality = "auto:eco";
    uploadOptions.video_codec = "auto";
    uploadOptions.bit_rate = "auto";
  } else {
    // ✅ Near-lossless image compression (~30–50%)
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

// ======================= GET PUBLIC PROMPTS =======================
export async function GET() {
  try {
    const prompts = await prisma.prompt.findMany({
      where: {
        visibility: "public",
        isDeleted: false,
      },
      include: {
        owner: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(prompts, { status: 200 });
  } catch (err) {
    console.error("GET /api/prompts error:", err);
    return NextResponse.json(
      { error: "Failed to fetch prompts" },
      { status: 500 }
    );
  }
}

// ======================= CREATE PROMPT =======================
export async function POST(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();

    const title = sanitizeString(String(formData.get("title") || ""), 200);
    const category = sanitizeString(String(formData.get("category") || ""), 50);
    const visibilityRaw = String(formData.get("visibility") || "private");
    const promptText = sanitizeString(String(formData.get("prompt") || ""), 10000);

    const visibility = visibilityRaw === "public" ? "public" : "private";

    if (!title || !category || !promptText) {
      return NextResponse.json(
        { error: "title, category, and prompt are required" },
        { status: 400 }
      );
    }

    const files = formData
      .getAll("files")
      .filter((f) => f && typeof f.arrayBuffer === "function");

    if (files.length > 10) {
      return NextResponse.json(
        { error: "Maximum 10 files allowed" },
        { status: 400 }
      );
    }

    const mediaUrls = [];

    for (const file of files) {
      try {
        const fileName = file.name || "";

        // Security checks
        if (fileName.includes("..") || fileName.includes("/") || fileName.includes("\\")) {
          continue;
        }

        if (!isValidFileType(file, ["image", "video"])) continue;

        const maxMB = file.type?.startsWith("video/") ? 50 : 10;
        if (!isValidFileSize(file, maxMB)) continue;

        const uploaded = await uploadFileToCloudinary(file);
        if (uploaded?.secure_url) {
          mediaUrls.push(uploaded.secure_url);
        }
      } catch (e) {
        console.error("Upload failed:", file.name, e);
      }
    }

    const created = await prisma.prompt.create({
      data: {
        ownerId: userId,
        shortId: generateShortId(),
        title: title.trim(),
        category: category.trim(),
        visibility,
        promptContent: promptText.trim(),
        media: mediaUrls,
      },
      include: {
        owner: { select: { id: true, name: true, username: true } },
      },
    });


    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/prompts error:", err);
    return NextResponse.json(
      { error: "Failed to create prompt" },
      { status: 500 }
    );
  }
}
